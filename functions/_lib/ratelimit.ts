/**
 * Rate limiter best-effort per isolate Cloudflare (in-memory, sliding window).
 * Pelapis pertama sebelum memanggil Supabase Auth. Untuk batas global yang ketat,
 * tambahkan juga aturan WAF Rate Limiting di dashboard Cloudflare.
 */
const buckets = new Map<string, { count: number; reset: number }>()
const MAX_BUCKETS = 5000

export function rateLimit(request: Request, action: string, max: number, windowMs: number): Response | null {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  const key = `${action}:${ip}`
  const now = Date.now()

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k)
    if (buckets.size > MAX_BUCKETS) buckets.clear()
  }

  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs })
    return null
  }
  b.count += 1
  if (b.count > max) {
    return Response.json(
      { error: 'Terlalu banyak permintaan. Silakan coba lagi sesaat lagi.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((b.reset - now) / 1000)) } },
    )
  }
  return null
}

/** Cek bentuk JWT secara lokal agar token sampah tidak membebani Supabase Auth. */
export function looksLikeJwt(authHeader: string | null): authHeader is string {
  if (!authHeader?.startsWith('Bearer ')) return false
  const token = authHeader.slice(7)
  return token.length < 4096 && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)
}
