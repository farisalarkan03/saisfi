import { createRoot } from 'react-dom/client'
import { toPng } from 'html-to-image'
import InvitationRenderer from '@/components/InvitationRenderer'
import { deleteMyMedia } from '@/lib/image'
import { supabase } from '@/lib/supabase'
import type { Section, Theme } from '@/types/sections'

const PHONE_W = 480
const PHONE_H = 840
const OG_W = 1200
const OG_H = 630
const TARGET_MAX_BYTES = 260 * 1024

export const AUTO_COVER_OG_MARKER = 'og-cover-auto'

/** True bila OG Image masih kosong atau merupakan tangkapan otomatis halaman cover. */
export function isAutoCoverOgUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true
  return url.includes(AUTO_COVER_OG_MARKER)
}

export function extractR2KeyFromMediaUrl(url?: string | null): string | null {
  if (!url) return null
  try {
    const u = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://saisfi.my.id')
    const prefix = '/media/'
    if (u.pathname.startsWith(prefix)) {
      const key = decodeURIComponent(u.pathname.slice(prefix.length))
      return key.startsWith('users/') ? key : null
    }
  } catch {
    // abaikan URL tidak valid
  }
  return null
}

/**
 * Ubah URL media `https://saisfi.my.id/media/...` menjadi path relatif `/media/...`
 * saat menangkap di `app.saisfi.my.id` supaya pemuatan foto 100% same-origin.
 */
function toSameOriginMediaUrl(rawUrl?: string): string {
  if (!rawUrl || typeof window === 'undefined') return rawUrl ?? ''
  try {
    const u = new URL(rawUrl, window.location.origin)
    if (
      u.pathname.startsWith('/media/') &&
      (u.hostname === 'saisfi.my.id' ||
        u.hostname === 'www.saisfi.my.id' ||
        u.hostname === 'app.saisfi.my.id' ||
        u.hostname === 'admin.saisfi.my.id')
    ) {
      return `${u.pathname}${u.search}`
    }
  } catch {
    // abaikan URL tidak valid
  }
  return rawUrl
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function waitForImages(root: HTMLElement, timeoutMs = 6000) {
  const imgs = Array.from(root.querySelectorAll('img'))
  await Promise.race([
    Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((res) => {
              img.addEventListener('load', () => res(), { once: true })
              img.addEventListener('error', () => res(), { once: true })
            }),
      ),
    ),
    sleep(timeoutMs),
  ])
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal memuat tangkapan cover'))
    img.src = src
  })
}

function encodeCanvasJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar OG'))),
      'image/jpeg',
      quality,
    ),
  )
}

/**
 * Membuat gambar OG (1200×630 JPEG < 260 KB) dari tampilan halaman pertama undangan
 * (gerbang cover "The Wedding of … Kepada Yth. … Buka Undangan"), lengkap dengan tema,
 * bingkai, ornamen bunga, amplop, foto pasangan, dan tanggal.
 */
export async function renderCoverOgImage(opts: {
  templateId: string
  theme: Theme
  sections: Section[]
  title: string
}): Promise<Blob> {
  const rawCover = opts.sections.find((s) => s.type === 'cover')
  if (!rawCover || rawCover.type !== 'cover') {
    throw new Error('Undangan belum memiliki bagian cover')
  }

  const cover: Section = {
    ...rawCover,
    visible: true,
    props: {
      ...rawCover.props,
      photoUrl: toSameOriginMediaUrl(rawCover.props.photoUrl),
    },
  }

  // Ancestor ber-transform menjadi containing block untuk elemen `fixed` (gerbang cover),
  // sehingga gerbang mengisi kotak 480×840 ini, bukan viewport layar pengguna.
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.setAttribute('data-og-capture', '1')
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PHONE_W}px;height:${PHONE_H}px;overflow:hidden;transform:translateZ(0);pointer-events:none;z-index:-1;`

  const styleEl = document.createElement('style')
  styleEl.textContent = `
    [data-og-capture="1"] *, [data-og-capture="1"] *::before, [data-og-capture="1"] *::after {
      animation: none !important;
      transition: none !important;
    }
    [data-og-capture="1"] .inv-root,
    [data-og-capture="1"] .inv-cover-curtain {
      position: absolute !important;
      inset: 0 !important;
      width: ${PHONE_W}px !important;
      height: ${PHONE_H}px !important;
      min-height: ${PHONE_H}px !important;
      max-height: ${PHONE_H}px !important;
    }
  `
  document.head.appendChild(styleEl)
  document.body.appendChild(host)

  const root = createRoot(host)
  try {
    root.render(
      <InvitationRenderer
        templateId={opts.templateId}
        theme={opts.theme}
        sections={[cover]}
        coupleTitle={opts.title}
        guestName="Tamu Undangan"
        planCode="platinum"
      />,
    )

    await sleep(180)
    await waitForImages(host)
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, sleep(2500)])
    }
    await sleep(120)

    const captureOpts = {
      width: PHONE_W,
      height: PHONE_H,
      pixelRatio: 2,
      cacheBust: true,
      style: {
        left: '0',
        top: '0',
        position: 'relative',
      },
    }

    let dataUrl: string
    try {
      dataUrl = await toPng(host, captureOpts)
    } catch {
      // Fallback aman bila pemuatan stylesheet font eksternal diblokir jaringan/ekstensi browser
      dataUrl = await toPng(host, { ...captureOpts, skipFonts: true })
    }

    const shot = await loadImage(dataUrl)

    const canvas = document.createElement('canvas')
    canvas.width = OG_W
    canvas.height = OG_H
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak didukung browser')

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    // Latar: warna tema + tangkapan cover diperbesar & diburamkan agar selaras penuh dengan tema
    ctx.fillStyle = opts.theme.background || '#F4EFE4'
    ctx.fillRect(0, 0, OG_W, OG_H)
    ctx.save()
    ctx.filter = 'blur(30px)'
    const bgScale = OG_W / shot.width
    ctx.drawImage(shot, 0, (OG_H - shot.height * bgScale) / 2, OG_W, shot.height * bgScale)
    ctx.restore()
    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    ctx.fillRect(0, 0, OG_W, OG_H)

    // Halaman cover utuh di tengah dengan bayangan lembut & sudut membulat tipis
    const padY = 18
    const h = OG_H - padY * 2
    const w = (shot.width / shot.height) * h
    const x = (OG_W - w) / 2

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.28)'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 8
    ctx.beginPath()
    ctx.roundRect(x, padY, w, h, 14)
    ctx.fillStyle = opts.theme.background || '#F4EFE4'
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, padY, w, h, 14)
    ctx.clip()
    ctx.drawImage(shot, x, padY, w, h)
    ctx.restore()

    let blob = await encodeCanvasJpeg(canvas, 0.86)
    for (const q of [0.76, 0.66, 0.56]) {
      if (blob.size <= TARGET_MAX_BYTES) break
      blob = await encodeCanvasJpeg(canvas, q)
    }
    return blob
  } finally {
    root.unmount()
    host.remove()
    styleEl.remove()
  }
}

/**
 * Render halaman cover undangan menjadi JPEG 1200×630, unggah ke Cloudflare R2,
 * dan hapus file tangkapan otomatis sebelumnya (jika ada) agar penyimpanan tetap hemat.
 */
export async function generateAndUploadCoverOgImage(opts: {
  templateId: string
  theme: Theme
  sections: Section[]
  title: string
  previousOgImage?: string | null
}): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi login tidak ditemukan.')
  }

  const blob = await renderCoverOgImage(opts)
  const fileName = `${AUTO_COVER_OG_MARKER}.jpg`
  const file = new File([blob], fileName, { type: 'image/jpeg' })

  const form = new FormData()
  form.append('kind', 'image')
  form.append('originalName', fileName)
  form.append('file', file)

  const res = await fetch('/api/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: form,
  })

  const payload: { ok?: boolean; url?: string; error?: string } = await res
    .json()
    .catch(() => ({ error: 'Respons server penyimpanan tidak valid.' }))

  if (!res.ok || !payload.url) {
    throw new Error(payload.error || 'Gagal mengunggah gambar OG halaman cover.')
  }

  // Bersihkan file OG cover otomatis lama supaya tidak memenuhi kuota file akun
  if (opts.previousOgImage && isAutoCoverOgUrl(opts.previousOgImage)) {
    const oldKey = extractR2KeyFromMediaUrl(opts.previousOgImage)
    if (oldKey) {
      void deleteMyMedia(oldKey).catch(() => {})
    }
  }

  return payload.url
}
