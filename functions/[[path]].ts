interface Env {
  ASSETS: Fetcher
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
}

interface PublicInvitationOgResponse {
  title: string
  meta?: {
    ogTitle?: string
    ogDescription?: string
    ogImage?: string
  }
  guest_name?: string | null
  sections?: Array<{ type?: string; visible?: boolean; props?: { photoUrl?: string } }>
}

interface PublicBuilderPageOgResponse {
  title: string
  seo?: {
    metaTitle?: string
    metaDescription?: string
    ogImage?: string
    noindex?: boolean
  }
}

const RESERVED = new Set([
  'admin',
  'superadmin',
  'share',
  'assets',
  'audio',
  'images',
  'api',
  'login',
  'u',
  'static',
  'favicon',
  'robots',
  'functions',
  'contoh',
  'invitation',
  'page',
  'harga',
  'syarat-ketentuan',
  'kebijakan-privasi',
  'p',
  'pages',
  'media',
  'invite',
  'terms',
  'privacy',
])
const SLUG_RE = /^[a-z0-9-]+$/i

function rewriteOgHtml(
  shell: Response,
  opts: { title: string; description: string; image?: string; pageUrl: string; noindex?: boolean },
): Response {
  const setContent = (v: string) => ({
    element(el: Element) {
      el.setAttribute('content', v)
    },
  })

  let rw = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(opts.title)
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', opts.pageUrl)
      },
    })
    .on('meta[name="description"]', setContent(opts.description))
    .on('meta[property="og:title"]', setContent(opts.title))
    .on('meta[property="og:description"]', setContent(opts.description))
    .on('meta[property="og:url"]', setContent(opts.pageUrl))
    .on('meta[name="twitter:title"]', setContent(opts.title))
    .on('meta[name="twitter:description"]', setContent(opts.description))

  if (opts.image) {
    const isAutoCover = opts.image.includes('og-cover-auto.')
    rw = rw
      .on('meta[property="og:image"]', {
        element(el) {
          el.setAttribute('content', opts.image!)
          if (isAutoCover) {
            el.after(
              '<meta property="og:image:type" content="image/jpeg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />',
              { html: true },
            )
          }
        },
      })
      .on('meta[name="twitter:image"]', setContent(opts.image))
  }

  if (opts.noindex) {
    rw = rw.on('meta[name="robots"]', setContent('noindex, nofollow'))
  }

  const out = new Response(rw.transform(shell).body, shell)
  out.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  out.headers.set('X-Og-Rewritten', '1')
  if (opts.noindex) {
    out.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return out
}

const LANDING_SEMANTIC_SHELL = `
<header>
  <nav aria-label="Navigasi Utama">
    <a href="/">SAISFI</a>
    <a href="/invitation">SAISFI Invitation</a>
    <a href="/page">SAISFI Page</a>
    <a href="/contoh">Contoh Tema</a>
    <a href="https://app.saisfi.my.id/login">Masuk</a>
  </nav>
</header>
<main>
  <section>
    <h1>Satu Platform untuk Undangan Digital &amp; Landing Page Bisnis</h1>
    <p>SAISFI membantu pasangan, kreator, fotografer, dan pelaku UMKM membuat undangan digital modern serta landing page profesional tanpa coding dalam hitungan menit.</p>
    <ul>
      <li><strong>SAISFI Invitation</strong>: Undangan pernikahan, aqiqah, dan acara spesial lengkap dengan RSVP real-time, nama tamu personal, QR Check-in, dan amplop digital.</li>
      <li><strong>SAISFI Page</strong>: Visual page builder drag-and-drop untuk landing page bisnis, portofolio kreatif, katalog produk, dan link-in-bio yang responsif di desktop maupun HP.</li>
      <li><strong>Desain Siap Pakai</strong>: Beragam pilihan tema elegan, galeri foto, musik latar, serta aktivasi cepat melalui QRIS dan transfer bank.</li>
    </ul>
  </section>
  <section>
    <h2>Mulai dalam Hitungan Menit</h2>
    <p>Pilih template favorit Anda di <a href="/contoh">galeri contoh tema</a>, sesuaikan teks serta foto melalui editor visual, lalu publikasikan tautan rapi Anda secara instan.</p>
  </section>
</main>
<footer>
  <nav aria-label="Navigasi Footer">
    <a href="/invitation">Undangan Digital</a>
    <a href="/page">Page Builder</a>
    <a href="/contoh">Contoh Tema</a>
    <a href="/syarat-ketentuan">Syarat &amp; Ketentuan</a>
    <a href="/kebijakan-privasi">Kebijakan Privasi</a>
  </nav>
  <p>&copy; 2026 SAISFI. All rights reserved.</p>
</footer>
`

const EDGE_TTL_SECONDS = 60

/** Cache HTML OG hasil rewrite di edge agar kunjungan berulang tidak menghantam database. */
export const onRequestGet: PagesFunction<Env> = async (ctx) => {
  const { request } = ctx
  const reqUrl = new URL(request.url)

  // Redirect kanonikal www.saisfi.my.id -> saisfi.my.id
  if (reqUrl.hostname.toLowerCase() === 'www.saisfi.my.id') {
    reqUrl.hostname = 'saisfi.my.id'
    return Response.redirect(reqUrl.toString(), 301)
  }

  const cache = (caches as unknown as { default: Cache }).default
  const cacheKey = new Request(reqUrl.toString(), { method: 'GET' })

  const hit = await cache.match(cacheKey).catch(() => undefined)
  if (hit) return hit

  const res = await handleOg(ctx)
  // Hanya respons hasil rewrite OG (header-nya mutable) yang di-cache; respons aset statis diteruskan apa adanya.
  if (res.status === 200 && res.headers.get('X-Og-Rewritten') === '1') {
    const out = new Response(res.body, res)
    out.headers.delete('X-Og-Rewritten')
    out.headers.set('Cache-Control', `public, max-age=0, s-maxage=${EDGE_TTL_SECONDS}, must-revalidate`)
    try {
      ctx.waitUntil(cache.put(cacheKey, out.clone()))
    } catch {
      // cache gagal tidak boleh menjatuhkan request
    }
    return out
  }
  return res
}

const handleOg: PagesFunction<Env> = async ({ request, env, params }) => {
  const reqUrl = new URL(request.url)
  const host = reqUrl.hostname.toLowerCase()
  const segs = ([] as string[]).concat((params.path as string | string[] | undefined) ?? [])

  // Subdomain dashboard (app.saisfi.my.id & admin.saisfi.my.id) selalu noindex
  if (host === 'app.saisfi.my.id' || host === 'admin.saisfi.my.id') {
    const res = await env.ASSETS.fetch(request)
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('text/html')) return res
    const rw = new HTMLRewriter().on('meta[name="robots"]', {
      element(el) {
        el.setAttribute('content', 'noindex, nofollow')
      },
    })
    const out = new Response(rw.transform(res).body, res)
    out.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return out
  }

  // Injeksi konten semantik awal untuk homepage publik (/) agar crawler non-JS & AI membaca struktur lengkap
  if (segs.length === 0) {
    const shell = await env.ASSETS.fetch(request)
    const rw = new HTMLRewriter().on('#root', {
      element(el) {
        el.setInnerContent(LANDING_SEMANTIC_SHELL, { html: true })
      },
    })
    const out = new Response(rw.transform(shell).body, shell)
    out.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
    out.headers.set('X-Og-Rewritten', '1')
    return out
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return env.ASSETS.fetch(request)
  }

  // /invite/{inv}[/{guest}] = undangan kanonis; selain itu pola lama /{inv}[/{guest}] tetap dilayani untuk OG link lama
  const invSegs = segs[0]?.toLowerCase() === 'invite' ? segs.slice(1) : segs
  const isInvitePath = invSegs !== segs

  // 1. Halaman Visual Page Builder di root: /{pageSlug} (dan URL lama /p/{pageSlug})
  const pageSeg = isInvitePath
    ? null
    : segs.length === 2 && segs[0].toLowerCase() === 'p'
      ? segs[1]
      : segs.length === 1
        ? segs[0]
        : null
  if (pageSeg && SLUG_RE.test(pageSeg) && !RESERVED.has(pageSeg.toLowerCase())) {
    const rpc = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_published_builder_page`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_slug: pageSeg.toLowerCase() }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => null)

    const pb = rpc?.ok ? await rpc.json<PublicBuilderPageOgResponse | null>().catch(() => null) : null
    if (pb) {
      const shell = await env.ASSETS.fetch(new Request(new URL('/', request.url).toString()))
      return rewriteOgHtml(shell, {
        title: pb.seo?.metaTitle || `${pb.title} — SAISFI`,
        description: pb.seo?.metaDescription || `Halaman resmi ${pb.title} di SAISFI.`,
        image: pb.seo?.ogImage || '',
        pageUrl: new URL(request.url).toString(),
        noindex: Boolean(pb.seo?.noindex),
      })
    }
    // /p/{slug} yang tidak ada → serahkan ke SPA
    if (segs.length === 2) return env.ASSETS.fetch(request)
    // /{slug} bukan halaman → lanjut cek sebagai undangan
  }

  // 2. Bukan pola /invite/{inv}[/{guest}] atau /{inv}[/{guest}] lama → serahkan ke aset statis / SPA
  if (
    invSegs.length < 1 ||
    invSegs.length > 2 ||
    (!isInvitePath && RESERVED.has(invSegs[0].toLowerCase())) ||
    !invSegs.every((s) => SLUG_RE.test(s))
  ) {
    return env.ASSETS.fetch(request)
  }

  const [invSlug, guestSlug] = invSegs

  const rpc = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_public_invitation`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_slug: invSlug, p_guest_slug: guestSlug ?? null }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null)

  const inv = rpc?.ok ? await rpc.json<PublicInvitationOgResponse | null>().catch(() => null) : null
  if (!inv) return env.ASSETS.fetch(request) // slug tidak dikenal → SPA menampilkan 404

  const title: string = inv.meta?.ogTitle || `Undangan Pernikahan ${inv.title}`
  const baseDesc: string =
    inv.meta?.ogDescription ||
    `Dengan penuh suka cita, kami mengundang Anda ke acara pernikahan ${inv.title}.`
  const description = inv.guest_name ? `Kepada Yth. ${inv.guest_name}. ${baseDesc}` : baseDesc
  // OG Image otomatis: foto halaman pertama (section cover) bila belum diisi manual
  const coverPhoto = inv.sections?.find((s) => s.type === 'cover' && s.visible !== false)?.props?.photoUrl || ''
  const rawImage: string = inv.meta?.ogImage || coverPhoto
  const image = rawImage ? new URL(rawImage, request.url).toString() : ''
  const pageUrl = new URL(request.url).toString()

  const shell = await env.ASSETS.fetch(new Request(new URL('/', request.url).toString()))
  return rewriteOgHtml(shell, { title, description, image, pageUrl })
}
