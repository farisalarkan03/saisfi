interface Env {
  MEDIA_BUCKET?: R2Bucket
}

const SAFE_CONTENT_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
])

function inferContentTypeFromKey(key: string): string {
  const lower = key.toLowerCase()
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.mp3')) return 'audio/mpeg'
  if (lower.endsWith('.m4a')) return 'audio/mp4'
  if (lower.endsWith('.ogg')) return 'audio/ogg'
  if (lower.endsWith('.wav')) return 'audio/wav'
  if (lower.endsWith('.webm')) return 'audio/webm'
  if (lower.endsWith('.pdf')) return 'application/pdf'
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  }
  if (lower.endsWith('.txt')) return 'text/plain; charset=utf-8'
  return 'application/octet-stream'
}

/**
 * GET / HEAD /media/users/<ownerId>/<images|audio>/<filename> atau /media/presets/audio/<filename> (musik preset)
 * Menyajikan gambar & streaming audio (HTTP Range 206 untuk Safari/iOS) langsung dari Cloudflare R2
 * dengan caching agresif CDN Cloudflare (max-age=31536000, immutable) dan bebas biaya egress.
 */
export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!env.MEDIA_BUCKET) {
    return new Response('R2 bucket not bound', { status: 501 })
  }

  const rawParts = ([] as string[]).concat((params.key as string | string[] | undefined) ?? [])
  if (rawParts.length < 3 || rawParts.some((p) => !p || p === '.' || p === '..' || p.includes('\\'))) {
    return new Response('Not Found', { status: 404 })
  }

  const key = rawParts.join('/')
  if (!key.startsWith('users/') && !key.startsWith('presets/audio/')) {
    return new Response('Not Found', { status: 404 })
  }

  const rangeHeader = request.headers.get('Range')
  const object = await env.MEDIA_BUCKET.get(key, {
    range: request.headers,
    onlyIf: request.headers,
  })

  if (!object) {
    return new Response('Not Found', { status: 404 })
  }

  const headers = new Headers()
  object.writeHttpMetadata(headers)

  const rawType = (headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase()
  const safeType = SAFE_CONTENT_TYPES.has(rawType) ? rawType : inferContentTypeFromKey(key)
  headers.set('Content-Type', safeType)
  headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  headers.set('ETag', object.httpEtag)
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Access-Control-Allow-Origin', '*')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox")

  // Jika kondisi If-None-Match terpenuhi (tidak ada body), balas 304
  if (!('body' in object) || !object.body) {
    return new Response(null, { status: 304, headers })
  }

  // Jika request mengirimkan header Range (mis. pemutar musik MP3 di Safari/iOS), balas 206 Partial Content
  if (rangeHeader && object.range && 'offset' in object.range) {
    const start = object.range.offset ?? 0
    const length = object.range.length ?? object.size - start
    const end = start + length - 1
    headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`)
    headers.set('Content-Length', String(length))
    return new Response(object.body, { status: 206, headers })
  }

  headers.set('Content-Length', String(object.size))
  return new Response(request.method === 'HEAD' ? null : object.body, { status: 200, headers })
}

export const onRequestHead = onRequestGet
