import { looksLikeJwt, rateLimit } from '../_lib/ratelimit'

interface Env {
  MEDIA_BUCKET?: R2Bucket
  SUPABASE_URL?: string
  VITE_SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  VITE_SUPABASE_ANON_KEY?: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

const ALLOWED_AUDIO_TYPES: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/webm': 'webm',
}

const AUDIO_CONTENT_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // 2 MB batas keras setelah kompresi client (umumnya ~60-180 KB)
const MAX_AUDIO_BYTES = 12 * 1024 * 1024 // 12 MB batas musik latar
const MAX_ACCOUNT_FILES = 200 // Maksimal 200 file tersimpan per akun
const MAX_ACCOUNT_BYTES = 100 * 1024 * 1024 // Maksimal 100 MB total penyimpanan R2 per akun

function cleanEnv(val?: string): string {
  return (val ?? '').replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '').trim()
}

function matchesBytes(bytes: Uint8Array, offset: number, sig: readonly number[]): boolean {
  if (bytes.length < offset + sig.length) return false
  for (let i = 0; i < sig.length; i++) {
    if (bytes[offset + i] !== sig[i]) return false
  }
  return true
}

export function detectImageFormat(bytes: Uint8Array): 'webp' | 'jpg' | 'png' | null {
  if (matchesBytes(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'png'
  }
  if (matchesBytes(bytes, 0, [0xff, 0xd8, 0xff])) {
    return 'jpg'
  }
  if (matchesBytes(bytes, 0, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(bytes, 8, [0x57, 0x45, 0x42, 0x50])) {
    return 'webp'
  }
  return null
}

export function detectAudioFormat(bytes: Uint8Array): 'mp3' | 'm4a' | 'ogg' | 'wav' | null {
  if (matchesBytes(bytes, 0, [0x4f, 0x67, 0x67, 0x53])) {
    return 'ogg'
  }
  if (matchesBytes(bytes, 0, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(bytes, 8, [0x57, 0x41, 0x56, 0x45])) {
    return 'wav'
  }
  if (matchesBytes(bytes, 4, [0x66, 0x74, 0x79, 0x70])) {
    return 'm4a'
  }
  if (
    matchesBytes(bytes, 0, [0x49, 0x44, 0x33]) ||
    (bytes.length >= 2 &&
      bytes[0] === 0xff &&
      (bytes[1] === 0xfb || bytes[1] === 0xf3 || bytes[1] === 0xf2 || bytes[1] === 0xe3))
  ) {
    return 'mp3'
  }
  return null
}

function getMediaPublicOrigin(requestUrl: string): string {
  const url = new URL(requestUrl)
  const host = url.hostname.toLowerCase()
  if (host === 'app.saisfi.my.id' || host === 'admin.saisfi.my.id' || host === 'www.saisfi.my.id') {
    return 'https://saisfi.my.id'
  }
  return url.origin
}

function randomHex(bytes = 6): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function sanitizeBaseName(raw: string): string {
  return (
    raw
      .replace(/\.[^.]+$/, '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'file'
  )
}

async function verifySupabaseUser(
  request: Request,
  env: Env,
): Promise<{ userId: string } | { errorResponse: Response }> {
  if (!env.MEDIA_BUCKET) {
    return {
      errorResponse: Response.json(
        { error: 'Penyimpanan Cloudflare R2 (MEDIA_BUCKET) belum terhubung di environment ini.' },
        { status: 501 },
      ),
    }
  }

  const supabaseUrl = cleanEnv(env.SUPABASE_URL || env.VITE_SUPABASE_URL).replace(/\/+$/, '')
  const supabaseAnonKey = cleanEnv(env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY)

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      errorResponse: Response.json(
        { error: 'Konfigurasi autentikasi server (SUPABASE_URL / SUPABASE_ANON_KEY) belum diatur.' },
        { status: 501 },
      ),
    }
  }

  const limited = rateLimit(request, `media-${request.method}`, request.method === 'POST' ? 20 : 60, 60_000)
  if (limited) return { errorResponse: limited }

  const authHeader = request.headers.get('Authorization')
  if (!looksLikeJwt(authHeader)) {
    return {
      errorResponse: Response.json({ error: 'Token login tidak ditemukan. Silakan login ulang.' }, { status: 401 }),
    }
  }

  let userRes: Response
  try {
    userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: authHeader,
      },
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return {
      errorResponse: Response.json(
        { error: 'Server autentikasi sedang sibuk. Silakan coba lagi sesaat.' },
        { status: 503 },
      ),
    }
  }

  if (!userRes.ok) {
    return {
      errorResponse: Response.json({ error: 'Sesi login berakhir atau tidak valid. Silakan login ulang.' }, { status: 401 }),
    }
  }

  const user = await userRes.json<{ id?: string }>()
  if (!user?.id || !UUID_RE.test(user.id)) {
    return {
      errorResponse: Response.json({ error: 'Identitas akun tidak valid.' }, { status: 401 }),
    }
  }

  return { userId: user.id.toLowerCase() }
}

/**
 * GET /api/media?kind=image|audio
 * Mengembalikan daftar file milik akun yang sedang login saja (terisolasi penuh per user ID).
 */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await verifySupabaseUser(request, env)
  if ('errorResponse' in auth) return auth.errorResponse

  const url = new URL(request.url)
  const kind = url.searchParams.get('kind') === 'audio' ? 'audio' : 'images'
  const prefix = `users/${auth.userId}/${kind}/`

  const listed = await env.MEDIA_BUCKET!.list({
    prefix,
    limit: 200,
  })

  const origin = getMediaPublicOrigin(request.url)
  const items = listed.objects
    .filter((obj) => obj.key.startsWith(prefix) && obj.size > 0)
    .sort((a, b) => b.uploaded.getTime() - a.uploaded.getTime())
    .map((obj) => {
      const filePart = obj.key.slice(prefix.length)
      const displayName = filePart.replace(/^\d+-[0-9a-f]+-/, '')
      return {
        key: obj.key,
        name: displayName,
        url: `${origin}/media/${obj.key}`,
        size: obj.size,
        contentType: obj.httpMetadata?.contentType || '',
        createdAt: obj.uploaded.toISOString(),
      }
    })

  return Response.json(
    { ok: true, items },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}

/**
 * POST /api/media
 * Mengunggah foto (yang sudah dikompresi ke WebP/JPEG di client) atau musik ke folder pribadi akun di Cloudflare R2.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await verifySupabaseUser(request, env)
  if ('errorResponse' in auth) return auth.errorResponse

  // Tolak lebih awal sebelum body dibaca ke memori (maks audio 12 MB + overhead multipart)
  const declaredLength = Number(request.headers.get('content-length') || '0')
  if (!declaredLength || declaredLength > MAX_AUDIO_BYTES + 512 * 1024) {
    return Response.json({ error: 'Ukuran upload tidak valid atau melebihi batas.' }, { status: 413 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return Response.json({ error: 'Format form upload tidak valid.' }, { status: 400 })
  }

  const entry = formData.get('file') as unknown as
    | {
        name?: string
        size?: number
        type?: string
        stream?: () => ReadableStream
        arrayBuffer?: () => Promise<ArrayBuffer>
      }
    | string
    | null

  if (!entry || typeof entry === 'string' || typeof entry.stream !== 'function') {
    return Response.json({ error: 'File tidak ditemukan dalam permintaan upload.' }, { status: 400 })
  }

  const rawFile = {
    name: String(entry.name || 'file'),
    size: Number(entry.size ?? 0),
    type: String(entry.type || ''),
    stream: () => entry.stream!(),
    arrayBuffer: () =>
      typeof entry.arrayBuffer === 'function'
        ? entry.arrayBuffer()
        : new Response(entry.stream!()).arrayBuffer(),
  }

  const kindParam = String(formData.get('kind') || 'image').toLowerCase()
  const isAudio = kindParam === 'audio'

  // SAISFI-04: Penegakan kuota penyimpanan Cloudflare R2 per akun (mencegah Denial-of-Wallet)
  const existingAccountObjects = await env.MEDIA_BUCKET!.list({
    prefix: `users/${auth.userId}/`,
    limit: MAX_ACCOUNT_FILES + 5,
  })
  const activeFiles = existingAccountObjects.objects.filter((obj) => obj.size > 0)
  const totalBytesUsed = activeFiles.reduce((acc, obj) => acc + obj.size, 0)

  if (activeFiles.length >= MAX_ACCOUNT_FILES) {
    return Response.json(
      {
        error: `Kuota jumlah file akun penuh (maksimal ${MAX_ACCOUNT_FILES} file). Hapus beberapa foto/musik lama terlebih dahulu.`,
      },
      { status: 413 },
    )
  }

  if (totalBytesUsed + rawFile.size > MAX_ACCOUNT_BYTES) {
    return Response.json(
      {
        error: 'Kuota penyimpanan akun penuh (maksimal 100 MB per akun). Hapus file lama terlebih dahulu.',
      },
      { status: 413 },
    )
  }

  if (isAudio) {
    if (rawFile.size <= 0 || rawFile.size > MAX_AUDIO_BYTES) {
      return Response.json({ error: 'Ukuran file musik maksimal 12 MB.' }, { status: 413 })
    }
    const lowerMime = rawFile.type.toLowerCase()
    const extFromName = rawFile.name.toLowerCase().endsWith('.m4a')
      ? 'm4a'
      : rawFile.name.toLowerCase().endsWith('.ogg')
        ? 'ogg'
        : rawFile.name.toLowerCase().endsWith('.wav')
          ? 'wav'
          : rawFile.name.toLowerCase().endsWith('.mp3')
            ? 'mp3'
            : ''
    const ext = ALLOWED_AUDIO_TYPES[lowerMime] || extFromName
    if (!ext) {
      return Response.json({ error: 'Format musik harus MP3, M4A, OGG, atau WAV.' }, { status: 400 })
    }

    const bytes = new Uint8Array(await rawFile.arrayBuffer())
    if (detectAudioFormat(bytes) !== ext) {
      return Response.json(
        { error: 'Isi file musik tidak sesuai dengan format yang diizinkan (MP3, M4A, OGG, atau WAV).' },
        { status: 400 },
      )
    }

    const contentType = ALLOWED_AUDIO_TYPES[lowerMime]
      ? lowerMime
      : AUDIO_CONTENT_TYPES[ext] || 'audio/mpeg'
    const baseName = sanitizeBaseName(String(formData.get('originalName') || rawFile.name))
    const key = `users/${auth.userId}/audio/${Date.now()}-${randomHex(6)}-${baseName}.${ext}`

    const putAudio = await env.MEDIA_BUCKET!.put(key, bytes, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
      customMetadata: {
        ownerId: auth.userId,
        originalName: String(formData.get('originalName') || rawFile.name).slice(0, 120),
      },
    })

    if (putAudio.size > MAX_AUDIO_BYTES) {
      await env.MEDIA_BUCKET!.delete(key)
      return Response.json({ error: 'Ukuran file musik maksimal 12 MB.' }, { status: 413 })
    }
    const origin = getMediaPublicOrigin(request.url)
    return Response.json({
      ok: true,
      key,
      url: `${origin}/media/${key}`,
      size: putAudio.size,
    })
  }

  // Image upload
  if (rawFile.size <= 0 || rawFile.size > MAX_IMAGE_BYTES) {
    return Response.json(
      { error: 'Ukuran foto setelah kompresi masih melebihi 2 MB. Pilih gambar dengan resolusi wajar.' },
      { status: 413 },
    )
  }

  const lowerMime = rawFile.type.toLowerCase()
  const ext = ALLOWED_IMAGE_TYPES[lowerMime]
  if (!ext) {
    return Response.json({ error: 'Format gambar harus WebP, JPG, atau PNG.' }, { status: 400 })
  }

  const bytes = new Uint8Array(await rawFile.arrayBuffer())
  if (detectImageFormat(bytes) !== ext) {
    return Response.json(
      { error: 'Isi file gambar tidak sesuai dengan format yang diizinkan (WebP, JPG, atau PNG).' },
      { status: 400 },
    )
  }

  const baseName = sanitizeBaseName(String(formData.get('originalName') || rawFile.name))
  const key = `users/${auth.userId}/images/${Date.now()}-${randomHex(6)}-${baseName}.${ext}`

  const putImage = await env.MEDIA_BUCKET!.put(key, bytes, {
    httpMetadata: {
      contentType: lowerMime,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    customMetadata: {
      ownerId: auth.userId,
      originalName: String(formData.get('originalName') || rawFile.name).slice(0, 120),
    },
  })

  if (putImage.size > MAX_IMAGE_BYTES) {
    await env.MEDIA_BUCKET!.delete(key)
    return Response.json({ error: 'Ukuran foto melebihi 2 MB.' }, { status: 413 })
  }
  const origin = getMediaPublicOrigin(request.url)
  return Response.json({
    ok: true,
    key,
    url: `${origin}/media/${key}`,
    size: putImage.size,
  })
}

/**
 * DELETE /api/media
 * Menghapus file di R2 dengan memverifikasi bahwa prefix key milik user yang sedang login.
 */
export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await verifySupabaseUser(request, env)
  if ('errorResponse' in auth) return auth.errorResponse

  const body = await request.json<{ key?: string }>().catch(() => ({ key: undefined }))
  const key = String(body.key ?? '').trim()
  const allowedPrefix = `users/${auth.userId}/`

  if (!key || !key.startsWith(allowedPrefix) || key.includes('..') || key.includes('\\')) {
    return Response.json({ error: 'Akses ditolak: Anda hanya dapat menghapus file milik akun Anda sendiri.' }, { status: 403 })
  }

  await env.MEDIA_BUCKET!.delete(key)
  return Response.json({ ok: true })
}
