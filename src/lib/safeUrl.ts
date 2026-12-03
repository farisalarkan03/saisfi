const ALLOWED_YOUTUBE_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'm.youtube.com',
  'www.youtube-nocookie.com',
])

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/

/**
 * Validasi URL aman untuk tautan/aset:
 * hanya mengizinkan skema http:, https:, atau path relatif lokal ('/...' bukan '//...').
 * Menolak skema berbahaya seperti javascript:, data:, vbscript:, dll.
 */
export function isSafeHttpOrRelativeUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return true
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  try {
    const u = new URL(trimmed)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Mengembalikan URL yang aman untuk <a href>, atau null jika tidak aman/kosong.
 */
export function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const u = new URL(trimmed)
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString()
    }
  } catch {
    return null
  }
  return null
}

/**
 * Mengonversi tautan YouTube menjadi URL embed yang ketat dan aman.
 * Memverifikasi hostname eksak, protokol https, serta format video ID 11 karakter.
 */
export function safeYouTubeEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null
  try {
    const u = new URL(raw.trim())
    if (u.protocol !== 'https:') return null

    let videoId: string | null = null
    const host = u.hostname.toLowerCase()

    if (ALLOWED_YOUTUBE_HOSTS.has(host)) {
      if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.slice('/embed/'.length).split('/')[0] || null
      } else if (u.pathname.startsWith('/live/')) {
        videoId = u.pathname.slice('/live/'.length).split('/')[0] || null
      } else if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.slice('/shorts/'.length).split('/')[0] || null
      } else {
        videoId = u.searchParams.get('v')
      }
    } else if (host === 'youtu.be') {
      videoId = u.pathname.replace(/^\/+/, '').split('/')[0] || null
    }

    if (videoId && YOUTUBE_ID_RE.test(videoId)) {
      return `https://www.youtube.com/embed/${videoId}`
    }
  } catch {
    return null
  }
  return null
}

/**
 * Menetralkan potensi CSV/Excel Formula Injection (=, +, -, @, tab, CR di awal sel).
 */
export function neutralizeSpreadsheetCell(value: string): string {
  if (!value) return ''
  if (/^[\t\r]*[=+\-@]/.test(value)) {
    return `'${value}`
  }
  return value
}
