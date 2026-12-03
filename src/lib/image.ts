import { supabase } from './supabase'

export interface R2MediaItem {
  key: string
  name: string
  url: string
  size: number
  contentType: string
  createdAt: string
}

export interface UploadImageResult {
  url: string
  key: string
  originalSize: number
  compressedSize: number
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function decodeImageSource(
  file: File,
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file)
      return {
        width: bmp.width,
        height: bmp.height,
        draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
        close: () => bmp.close(),
      }
    } catch {
      // Lanjut ke fallback HTMLImageElement bila createImageBitmap gagal pada profil warna tertentu
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image()
    const objUrl = URL.createObjectURL(file)
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        close: () => URL.revokeObjectURL(objUrl),
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      reject(new Error('Format gambar tidak dapat dibaca oleh browser.'))
    }
    img.src = objUrl
  })
}

function canvasToBlobAsync(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengompresi gambar'))),
      mime,
      quality,
    )
  })
}

async function encodeCanvasSmart(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const webp = await canvasToBlobAsync(canvas, 'image/webp', quality)
  // Beberapa browser lama mengembalikan image/png saat WebP encode tidak didukung
  if (webp.type === 'image/webp') return webp
  return canvasToBlobAsync(canvas, 'image/jpeg', quality)
}

/**
 * Kompresi otomatis agresif namun tetap tajam untuk menghemat storage secara maksimal:
 * - Mode standar: maks 1200px, target ukuran <= 180 KB (WebP / fallback JPEG)
 * - Mode HD (Platinum): maks 1600px, target ukuran <= 300 KB
 */
export async function compressImage(
  file: File,
  maxSide = 1200,
  initialQuality = 0.76,
  targetMaxBytes = 180 * 1024,
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih bukan gambar yang valid.')
  }

  const decoded = await decodeImageSource(file)
  try {
    const baseScale = Math.min(1, maxSide / Math.max(decoded.width, decoded.height))
    let width = Math.max(1, Math.round(decoded.width * baseScale))
    let height = Math.max(1, Math.round(decoded.height * baseScale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas context tidak tersedia')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    decoded.draw(ctx, width, height)

    const qualitySteps = [
      initialQuality,
      Math.max(0.45, initialQuality - 0.1),
      Math.max(0.45, initialQuality - 0.2),
      0.46,
    ]

    let bestBlob = await encodeCanvasSmart(canvas, qualitySteps[0])

    for (let i = 1; i < qualitySteps.length && bestBlob.size > targetMaxBytes; i++) {
      const candidate = await encodeCanvasSmart(canvas, qualitySteps[i])
      if (candidate.size < bestBlob.size) bestBlob = candidate
    }

    // Jika gambar sangat detail dan masih di atas target, perkecil dimensi 20% sekali lagi
    if (bestBlob.size > targetMaxBytes && Math.max(width, height) > 720) {
      width = Math.max(1, Math.round(width * 0.8))
      height = Math.max(1, Math.round(height * 0.8))
      canvas.width = width
      canvas.height = height
      const ctx2 = canvas.getContext('2d')
      if (ctx2) {
        ctx2.imageSmoothingEnabled = true
        ctx2.imageSmoothingQuality = 'high'
        decoded.draw(ctx2, width, height)
        const smaller = await encodeCanvasSmart(ctx2.canvas, 0.65)
        if (smaller.size < bestBlob.size) bestBlob = smaller
      }
    }

    // Jangan pernah memperbesar ukuran file jika gambar asli sudah jauh lebih kecil & aman
    const safeOrig = ['image/webp', 'image/jpeg', 'image/png'].includes(file.type.toLowerCase())
    if (safeOrig && file.size <= bestBlob.size && file.size <= targetMaxBytes) {
      return file
    }

    return bestBlob
  } finally {
    decoded.close()
  }
}

async function getAccessTokenOrThrow(): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login ulang.')
  }
  return session.access_token
}

/**
 * Mengunggah foto ke folder akun pribadi di Cloudflare R2 setelah otomatis dikompresi kecil.
 */
export async function uploadImageWithMeta(file: File, hd = false): Promise<UploadImageResult> {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Ukuran file foto mentah maksimal 20 MB.')
  }

  const token = await getAccessTokenOrThrow()
  const blob = await compressImage(
    file,
    hd ? 1600 : 1200,
    hd ? 0.82 : 0.76,
    hd ? 300 * 1024 : 180 * 1024,
  )

  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
  const packedFile = new File([blob], `${baseName}.${ext}`, { type: blob.type || 'image/webp' })

  const form = new FormData()
  form.append('kind', 'image')
  form.append('originalName', `${baseName}.${ext}`)
  form.append('file', packedFile)

  const res = await fetch('/api/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  const payload: { ok?: boolean; url?: string; key?: string; size?: number; error?: string } = await res
    .json()
    .catch(() => ({ error: 'Respons server penyimpanan tidak valid.' }))

  if (!res.ok || !payload.url || !payload.key) {
    throw new Error(payload.error || 'Gagal mengunggah gambar ke Cloudflare R2.')
  }

  return {
    url: payload.url,
    key: payload.key,
    originalSize: file.size,
    compressedSize: blob.size,
  }
}

export async function uploadImage(
  _ownerId: string,
  _invitationId: string,
  file: File,
  hd = false,
): Promise<string> {
  const res = await uploadImageWithMeta(file, hd)
  return res.url
}

/**
 * Mengunggah musik latar (MP3 / M4A / OGG / WAV, maks 12 MB) ke folder akun pribadi di Cloudflare R2.
 */
export async function uploadAudio(
  _ownerId: string,
  _invitationId: string,
  file: File,
): Promise<string> {
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran file musik melebihi batas 12 MB.')
  }

  const token = await getAccessTokenOrThrow()
  const form = new FormData()
  form.append('kind', 'audio')
  form.append('originalName', file.name)
  form.append('file', file)

  const res = await fetch('/api/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  const payload: { ok?: boolean; url?: string; error?: string } = await res
    .json()
    .catch(() => ({ error: 'Respons server penyimpanan tidak valid.' }))

  if (!res.ok || !payload.url) {
    throw new Error(payload.error || 'Gagal mengunggah musik ke Cloudflare R2.')
  }

  return payload.url
}

/**
 * Mengambil daftar foto atau musik khusus milik akun yang sedang login dari Cloudflare R2.
 */
export async function listMyMedia(kind: 'image' | 'audio' = 'image'): Promise<R2MediaItem[]> {
  const token = await getAccessTokenOrThrow()
  const res = await fetch(`/api/media?kind=${kind}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const payload: { ok?: boolean; items?: R2MediaItem[]; error?: string } = await res
    .json()
    .catch(() => ({ error: 'Gagal memuat pustaka media dari Cloudflare R2.' }))

  if (!res.ok) {
    throw new Error(payload.error || 'Gagal memuat pustaka media.')
  }

  return Array.isArray(payload.items) ? payload.items : []
}

/**
 * Menghapus foto atau musik milik akun sendiri dari Cloudflare R2.
 */
export async function deleteMyMedia(key: string): Promise<void> {
  const token = await getAccessTokenOrThrow()
  const res = await fetch('/api/media', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ key }),
  })

  if (!res.ok) {
    const payload: { error?: string } = await res.json().catch(() => ({}))
    throw new Error(payload.error || 'Gagal menghapus file dari Cloudflare R2.')
  }
}
