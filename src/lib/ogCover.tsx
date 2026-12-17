import { parseCoupleTitle } from '@/lib/coupleNames'
import { deleteMyMedia } from '@/lib/image'
import { supabase } from '@/lib/supabase'
import { styleOf } from '@/templates'
import type { InvitationRow } from '@/types/db'
import type { Section, Theme } from '@/types/sections'

const OG_W = 1200
const OG_H = 630
const CARD_W = 366
const CARD_H = 594
const TARGET_MAX_BYTES = 260 * 1024

export const AUTO_COVER_OG_MARKER = 'og-cover-v2'

/** True bila OG Image masih kosong atau merupakan tangkapan otomatis halaman cover. */
export function isAutoCoverOgUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true
  return url.includes('og-cover-')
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
 * agar pemuatan foto di subdomain dashboard (`app.saisfi.my.id`) 100% same-origin dan tidak men-taint canvas.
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

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  const resolved = toSameOriginMediaUrl(src)
  return new Promise((resolve) => {
    const img = new Image()
    if (!resolved.startsWith('/') && !resolved.startsWith('data:') && !resolved.startsWith('blob:')) {
      img.crossOrigin = 'anonymous'
    }
    const timer = setTimeout(() => resolve(null), 5000)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img.naturalWidth > 0 ? img : null)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = resolved
  })
}

function formatFullDateUpper(dateStr: string): string {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr.toUpperCase()
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
    .format(d)
    .toUpperCase()
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r},${g},${b},${alpha})`
    }
  }
  return `rgba(90,18,26,${alpha})`
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignY = 0.15,
) {
  const ir = img.naturalWidth / img.naturalHeight
  const dr = dw / dh
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight
  if (ir > dr) {
    sw = img.naturalHeight * dr
    sx = (img.naturalWidth - sw) / 2
  } else {
    sh = img.naturalWidth / dr
    sy = (img.naturalHeight - sh) * alignY
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontFamily: string,
  startSize: number,
  minSize: number,
  maxWidth: number,
  weight = '600',
): number {
  let size = startSize
  while (size > minSize) {
    ctx.font = `${weight} ${size}px "${fontFamily}", Georgia, serif`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 2
  }
  return size
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number,
) {
  const chars = Array.from(text)
  if (chars.length === 0) return
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1)
  let x = cx - total / 2
  const prevAlign = ctx.textAlign
  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y)
    x += widths[i] + spacing
  }
  ctx.textAlign = prevAlign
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
 * Menggambar tampilan halaman pertama undangan (gerbang cover pembuka lengkap dengan tema,
 * bingkai, ornamen bunga, foto pasangan, nama mempelai, tanggal, kartu "Kepada Yth.", dan tombol
 * "Buka Undangan") langsung ke Canvas 1200×630 JPEG (< 260 KB).
 */
export async function renderCoverOgImage(opts: {
  templateId: string
  theme: Theme
  sections: Section[]
  title: string
}): Promise<Blob> {
  const cover = opts.sections.find((s) => s.type === 'cover')
  if (!cover || cover.type !== 'cover') {
    throw new Error('Undangan belum memiliki bagian cover')
  }

  const tpl = styleOf(opts.templateId)
  const primary = opts.theme.primary || tpl.defaultTheme.primary
  const secondary = opts.theme.secondary || tpl.defaultTheme.secondary
  const bg = opts.theme.background || tpl.defaultTheme.background
  const surface = opts.theme.surface || tpl.defaultTheme.surface
  const textCol = opts.theme.text || tpl.defaultTheme.text
  const fontHeading = opts.theme.fontHeading || tpl.defaultTheme.fontHeading || 'Playfair Display'
  const fontBody = opts.theme.fontBody || tpl.defaultTheme.fontBody || 'Lora'
  const showOrnament = (opts.theme.ornament ?? tpl.defaultTheme.ornament) !== 'none'
  const isSaasMinimal = tpl.motif === 'saas-minimal'
  const variant = cover.props.variant ?? tpl.variants.cover ?? 'center'
  const coupleTitle = cover.props.title?.trim() || opts.title.trim() || 'Fulanah & Fulan'

  if (typeof document !== 'undefined' && document.fonts?.load) {
    await Promise.race([
      Promise.all([
        document.fonts.load(`600 34px "${fontHeading}"`).catch(() => {}),
        document.fonts.load(`600 12px "${fontBody}"`).catch(() => {}),
      ]),
      new Promise((r) => setTimeout(r, 1800)),
    ])
  }

  const [photoImg, floralImg, envelopeImg] = await Promise.all([
    loadImageSafe(cover.props.photoUrl),
    showOrnament && !isSaasMinimal ? loadImageSafe(tpl.floralPng) : Promise.resolve(null),
    showOrnament && tpl.envelopePng ? loadImageSafe(tpl.envelopePng) : Promise.resolve(null),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = OG_W
  canvas.height = OG_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas tidak didukung browser')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  // 1. Latar luar 1200×630 selaras dengan warna tema
  const outerBg = isSaasMinimal ? '#0B0D1D' : bg
  ctx.fillStyle = outerBg
  ctx.fillRect(0, 0, OG_W, OG_H)

  if (photoImg) {
    ctx.save()
    ctx.globalAlpha = isSaasMinimal ? 0.22 : 0.26
    ctx.filter = 'blur(34px)'
    drawImageCover(ctx, photoImg, -40, -40, OG_W + 80, OG_H + 80, 0.2)
    ctx.restore()
  }

  const grad = ctx.createRadialGradient(OG_W / 2, OG_H / 2, 120, OG_W / 2, OG_H / 2, 680)
  grad.addColorStop(0, isSaasMinimal ? 'rgba(109,40,217,0.22)' : hexToRgba(primary, 0.06))
  grad.addColorStop(1, isSaasMinimal ? 'rgba(5,6,14,0.65)' : hexToRgba(primary, 0.24))
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, OG_W, OG_H)

  // 2. Kartu halaman pertama undangan di tengah
  const cx = OG_W / 2
  const cardX = (OG_W - CARD_W) / 2
  const cardY = (OG_H - CARD_H) / 2

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.30)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 10
  ctx.beginPath()
  ctx.roundRect(cardX, cardY, CARD_W, CARD_H, 16)
  ctx.fillStyle = isSaasMinimal ? '#0B0D1D' : bg
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(cardX, cardY, CARD_W, CARD_H, 16)
  ctx.clip()

  const isFullbleed = Boolean(photoImg && !isSaasMinimal && variant === 'fullbleed')
  if (isFullbleed && photoImg) {
    drawImageCover(ctx, photoImg, cardX, cardY, CARD_W, CARD_H, 0.2)
    const overlay = ctx.createLinearGradient(0, cardY, 0, cardY + CARD_H)
    overlay.addColorStop(0, 'rgba(12,10,12,0.22)')
    overlay.addColorStop(0.45, 'rgba(12,10,12,0.42)')
    overlay.addColorStop(1, 'rgba(12,10,12,0.92)')
    ctx.fillStyle = overlay
    ctx.fillRect(cardX, cardY, CARD_W, CARD_H)
  } else if (isSaasMinimal) {
    const glow = ctx.createRadialGradient(cardX + CARD_W, cardY, 10, cardX + CARD_W, cardY, 220)
    glow.addColorStop(0, hexToRgba(primary, 0.35))
    glow.addColorStop(1, 'rgba(11,13,29,0)')
    ctx.fillStyle = glow
    ctx.fillRect(cardX, cardY, CARD_W, CARD_H)
  }

  // Bingkai tipis di dalam kartu
  ctx.strokeStyle = isSaasMinimal
    ? 'rgba(255,255,255,0.16)'
    : isFullbleed
      ? 'rgba(248,239,226,0.35)'
      : hexToRgba(primary, 0.26)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(cardX + 12, cardY + 12, CARD_W - 24, CARD_H - 24, 12)
  ctx.stroke()

  // Ornamen bunga atas & bawah
  if (floralImg && !isFullbleed) {
    const maxW = 190
    const maxH = 66
    const scale = Math.min(maxW / floralImg.naturalWidth, maxH / floralImg.naturalHeight)
    const fw = floralImg.naturalWidth * scale
    const fh = floralImg.naturalHeight * scale
    ctx.save()
    ctx.globalAlpha = 0.92
    ctx.drawImage(floralImg, cx - fw / 2, cardY + 2, fw, fh)
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = 0.85
    ctx.translate(cx, cardY + CARD_H - 2 - fh / 2)
    ctx.rotate(Math.PI)
    ctx.drawImage(floralImg, -fw / 2, -fh / 2, fw, fh)
    ctx.restore()
  }

  // Amplop wax seal sudut kanan bawah
  if (envelopeImg && !isFullbleed) {
    const ew = 48
    const eh = (envelopeImg.naturalHeight / envelopeImg.naturalWidth) * ew
    ctx.save()
    ctx.globalAlpha = 0.72
    ctx.translate(cardX + CARD_W - 38, cardY + CARD_H - 36)
    ctx.rotate(-0.12)
    ctx.drawImage(envelopeImg, -ew / 2, -eh / 2, ew, eh)
    ctx.restore()
  }

  // Foto Arch / Rounded (jika ada dan bukan fullbleed) atau Monogram
  let cursorY = isFullbleed ? cardY + 250 : cardY + (floralImg ? 84 : 68)
  if (photoImg && !isFullbleed) {
    const pw = isSaasMinimal ? 132 : 106
    const ph = isSaasMinimal ? 132 : 134
    const px = cx - pw / 2
    const py = cursorY

    ctx.save()
    ctx.beginPath()
    if (isSaasMinimal) {
      ctx.roundRect(px, py, pw, ph, 18)
    } else {
      const r = pw / 2
      ctx.moveTo(px, py + ph)
      ctx.lineTo(px, py + r)
      ctx.arc(px + r, py + r, r, Math.PI, 0, false)
      ctx.lineTo(px + pw, py + ph)
      ctx.closePath()
    }
    ctx.fillStyle = isSaasMinimal ? 'rgba(255,255,255,0.08)' : surface
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = isSaasMinimal ? 'rgba(255,255,255,0.22)' : hexToRgba(primary, 0.3)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    const pad = 4
    ctx.beginPath()
    if (isSaasMinimal) {
      ctx.roundRect(px + pad, py + pad, pw - pad * 2, ph - pad * 2, 14)
    } else {
      const r = (pw - pad * 2) / 2
      ctx.moveTo(px + pad, py + ph - pad)
      ctx.lineTo(px + pad, py + pad + r)
      ctx.arc(px + pad + r, py + pad + r, r, Math.PI, 0, false)
      ctx.lineTo(px + pw - pad, py + ph - pad)
      ctx.closePath()
    }
    ctx.clip()
    drawImageCover(ctx, photoImg, px + pad, py + pad, pw - pad * 2, ph - pad * 2, 0.15)
    ctx.restore()

    cursorY += ph + 22
  } else if (!isFullbleed) {
    // Monogram crest sederhana bila belum ada foto
    const { first, second } = parseCoupleTitle(coupleTitle)
    const initials = `${(first || 'F')[0].toUpperCase()} & ${(second || 'F')[0].toUpperCase()}`
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cursorY + 32, 32, 0, Math.PI * 2)
    ctx.strokeStyle = hexToRgba(primary, 0.45)
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = primary
    ctx.font = `italic 600 20px "${fontHeading}", Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(initials, cx, cursorY + 33)
    ctx.restore()
    cursorY += 86
  }

  // Subjudul "THE WEDDING OF"
  const subtitleText = (cover.props.subtitle || 'The Wedding of').toUpperCase()
  ctx.save()
  ctx.font = `600 9px "${fontBody}", sans-serif`
  ctx.fillStyle = isSaasMinimal
    ? '#C4B5FD'
    : isFullbleed
      ? 'rgba(255,255,255,0.88)'
      : hexToRgba(textCol, 0.78)
  ctx.textBaseline = 'middle'
  drawTrackedText(ctx, subtitleText, cx, cursorY, 2.2)
  ctx.restore()
  cursorY += 28

  // Nama Pasangan
  const { first, second } = parseCoupleTitle(coupleTitle)
  const headingColor = isSaasMinimal || isFullbleed ? '#FFFFFF' : primary
  const lineColor = isSaasMinimal || isFullbleed ? 'rgba(255,255,255,0.45)' : hexToRgba(primary, 0.4)

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (second) {
    const f1 = fitFontSize(ctx, first, fontHeading, 34, 20, CARD_W - 72)
    const f2 = fitFontSize(ctx, second, fontHeading, 34, 20, CARD_W - 72)
    const nameFontSize = Math.min(f1, f2)

    ctx.fillStyle = headingColor
    ctx.font = `600 ${nameFontSize}px "${fontHeading}", Georgia, serif`
    ctx.fillText(first, cx, cursorY + 6)
    cursorY += 32

    ctx.strokeStyle = lineColor
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx - 64, cursorY)
    ctx.lineTo(cx - 22, cursorY)
    ctx.moveTo(cx + 22, cursorY)
    ctx.lineTo(cx + 64, cursorY)
    ctx.stroke()

    ctx.fillStyle = isSaasMinimal ? '#A78BFA' : hexToRgba(secondary, 0.85)
    ctx.font = `italic 400 12px "${fontBody}", Georgia, serif`
    ctx.fillText('dan', cx, cursorY)
    cursorY += 30

    ctx.fillStyle = headingColor
    ctx.font = `600 ${nameFontSize}px "${fontHeading}", Georgia, serif`
    ctx.fillText(second, cx, cursorY)
    cursorY += 34
  } else {
    const nameFontSize = fitFontSize(ctx, coupleTitle, fontHeading, 34, 20, CARD_W - 64)
    ctx.fillStyle = headingColor
    ctx.font = `600 ${nameFontSize}px "${fontHeading}", Georgia, serif`
    ctx.fillText(coupleTitle, cx, cursorY + 12)
    cursorY += 46
  }
  ctx.restore()

  // Tanggal Acara
  const dateLabel = formatFullDateUpper(cover.props.date)
  ctx.save()
  ctx.font = `500 9.5px "${fontBody}", sans-serif`
  ctx.fillStyle = isSaasMinimal
    ? '#CBD5E1'
    : isFullbleed
      ? 'rgba(255,255,255,0.88)'
      : hexToRgba(textCol, 0.8)
  ctx.textBaseline = 'middle'
  drawTrackedText(ctx, dateLabel, cx, cursorY, 1.4)
  ctx.restore()
  cursorY += 22

  // Kartu "Kepada Yth. Tamu Undangan"
  const boxW = 240
  const boxH = 54
  const boxX = cx - boxW / 2
  const boxY = Math.min(cursorY, cardY + CARD_H - 134)

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(boxX, boxY, boxW, boxH, 10)
  ctx.fillStyle = isSaasMinimal
    ? 'rgba(255,255,255,0.09)'
    : isFullbleed
      ? 'rgba(15,12,14,0.58)'
      : surface
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = isSaasMinimal || isFullbleed ? 'rgba(255,255,255,0.24)' : hexToRgba(primary, 0.24)
  ctx.stroke()

  ctx.textBaseline = 'middle'
  ctx.fillStyle = isSaasMinimal
    ? '#DDD6FE'
    : isFullbleed
      ? 'rgba(255,255,255,0.78)'
      : hexToRgba(textCol, 0.65)
  ctx.font = `600 8.5px "${fontBody}", sans-serif`
  drawTrackedText(ctx, 'KEPADA YTH.', cx, boxY + 17, 1.6)

  ctx.textAlign = 'center'
  ctx.fillStyle = isSaasMinimal || isFullbleed ? '#FFFFFF' : textCol
  ctx.font = `600 13.5px "${fontBody}", sans-serif`
  ctx.fillText('Tamu Undangan', cx, boxY + 37)
  ctx.restore()

  // Tombol "BUKA UNDANGAN"
  const btnW = 176
  const btnH = 34
  const btnX = cx - btnW / 2
  const btnY = boxY + boxH + 14

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(btnX, btnY, btnW, btnH, 8)
  ctx.fillStyle = primary
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `600 9.5px "${fontBody}", sans-serif`
  ctx.textBaseline = 'middle'
  drawTrackedText(ctx, 'BUKA UNDANGAN', cx, btnY + btnH / 2 + 0.5, 1.5)
  ctx.restore()

  ctx.restore() // akhir clip kartu

  let blob = await encodeCanvasJpeg(canvas, 0.88)
  for (const q of [0.78, 0.68, 0.58]) {
    if (blob.size <= TARGET_MAX_BYTES) break
    blob = await encodeCanvasJpeg(canvas, q)
  }
  return blob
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

/**
 * Pastikan OG Image yang dipakai link undangan (termasuk versi tayang / published_snapshot)
 * adalah tangkapan halaman cover "Buka Undangan", bukan foto mentah yang diunggah pengantin.
 * Bila undangan sudah tayang, gambar dirender dari data tayang agar sesuai dengan yang dilihat tamu.
 * Mengembalikan URL baru, atau null bila tidak perlu diperbarui.
 */
export async function ensureCoverOgImage(row: InvitationRow): Promise<string | null> {
  const snap = row.is_published ? row.published_snapshot ?? null : null
  const liveOg = row.meta?.ogImage ?? ''
  const snapOg = snap?.meta?.ogImage ?? ''
  const liveOk = liveOg.includes(AUTO_COVER_OG_MARKER)
  const snapOk = !snap || snapOg.includes(AUTO_COVER_OG_MARKER)
  if (liveOk && snapOk) return null

  const src = snap && Array.isArray(snap.sections) ? snap : null
  const url = await generateAndUploadCoverOgImage({
    templateId: src?.template_id || row.template_id,
    theme: (src?.theme ?? row.theme) as Theme,
    sections: (src?.sections ?? row.sections) as Section[],
    title: src?.title ?? row.title,
    // Jangan hapus file lama yang masih dipakai versi tayang
    previousOgImage: liveOg && liveOg !== snapOg ? liveOg : null,
  })

  const { error } = await supabase.rpc('set_invitation_og_image', {
    p_invitation_id: row.id,
    p_url: url,
  })
  if (error) throw new Error(error.message)
  return url
}
