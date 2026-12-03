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
  'harga',
  'syarat-ketentuan',
  'kebijakan-privasi',
])
const SLUG_RE = /^[a-z0-9-]+$/i

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const segs = ([] as string[]).concat((params.path as string | string[] | undefined) ?? [])

  // Bukan pola /{inv} atau /{inv}/{guest} → serahkan ke aset statis / SPA
  if (
    segs.length < 1 ||
    segs.length > 2 ||
    RESERVED.has(segs[0].toLowerCase()) ||
    !segs.every((s) => SLUG_RE.test(s))
  ) {
    return env.ASSETS.fetch(request)
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return env.ASSETS.fetch(request)
  }

  const [invSlug, guestSlug] = segs

  const rpc = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_public_invitation`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_slug: invSlug, p_guest_slug: guestSlug ?? null }),
  })

  const inv = rpc.ok ? await rpc.json<PublicInvitationOgResponse | null>() : null
  if (!inv) return env.ASSETS.fetch(request) // slug tidak dikenal → SPA menampilkan 404

  const title: string = inv.meta?.ogTitle || `Undangan Pernikahan ${inv.title}`
  const baseDesc: string = inv.meta?.ogDescription || 'Anda diundang ke acara pernikahan kami.'
  const description = inv.guest_name ? `Kepada Yth. ${inv.guest_name}. ${baseDesc}` : baseDesc
  const image: string = inv.meta?.ogImage || ''
  const pageUrl = new URL(request.url).toString()

  // Ambil index.html (SPA shell)
  const shell = await env.ASSETS.fetch(new Request(new URL('/', request.url).toString()))

  const setContent = (v: string) => ({
    element(el: Element) {
      el.setAttribute('content', v)
    },
  })

  let rw = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(title)
      },
    })
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))

  if (image) {
    rw = rw
      .on('meta[property="og:image"]', setContent(image))
      .on('meta[name="twitter:image"]', setContent(image))
  }

  const out = new Response(rw.transform(shell).body, shell)
  out.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  return out
}
