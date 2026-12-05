interface Env {
  MEDIA_BUCKET?: R2Bucket
  SUPABASE_URL?: string
  VITE_SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  VITE_SUPABASE_ANON_KEY?: string
}

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB maksimal per file upload responden

const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const FILE_EXT: Record<string, string> = {
  ...IMAGE_EXT,
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
}

function cleanEnv(val?: string): string {
  return (val ?? '').replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '').trim()
}

function getMediaPublicOrigin(requestUrl: string): string {
  const url = new URL(requestUrl)
  const host = url.hostname.toLowerCase()
  if (host === 'app.saisfi.my.id' || host === 'admin.saisfi.my.id' || host === 'www.saisfi.my.id') {
    return 'https://saisfi.my.id'
  }
  return url.origin
}

function randomHex(bytes = 4): string {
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
      .slice(0, 32) || 'lampiran'
  )
}

function matchesMagicBytes(buf: Uint8Array, mime: string): boolean {
  if (mime === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  }
  if (mime === 'image/png') {
    return (
      buf.length >= 4 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    )
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    )
  }
  if (mime === 'application/pdf') {
    return (
      buf.length >= 5 &&
      buf[0] === 0x25 &&
      buf[1] === 0x50 &&
      buf[2] === 0x44 &&
      buf[3] === 0x46 &&
      buf[4] === 0x2d
    )
  }
  if (mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04
  }
  if (mime === 'text/plain') {
    return buf.length > 0
  }
  return false
}

/**
 * POST /api/form-upload
 * Upload lampiran gambar / dokumen dari responden formulir publik langsung ke Cloudflare R2.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.MEDIA_BUCKET) {
    return Response.json(
      { error: 'Penyimpanan Cloudflare R2 (MEDIA_BUCKET) belum terhubung.' },
      { status: 501 },
    )
  }

  const supabaseUrl = cleanEnv(env.SUPABASE_URL || env.VITE_SUPABASE_URL).replace(/\/+$/, '')
  const supabaseAnonKey = cleanEnv(env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY)
  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json(
      { error: 'Konfigurasi Supabase belum diatur di server.' },
      { status: 501 },
    )
  }

  const contentLength = Number(request.headers.get('Content-Length') || '0')
  if (contentLength > MAX_FILE_BYTES + 256 * 1024) {
    return Response.json({ error: 'Ukuran file maksimal 5 MB.' }, { status: 413 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return Response.json({ error: 'Payload upload tidak valid.' }, { status: 400 })
  }

  const file = formData.get('file') as unknown as File | null
  const formSlug = String(formData.get('formSlug') || '').trim().toLowerCase()
  const fieldId = String(formData.get('fieldId') || '').trim()

  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return Response.json({ error: 'File tidak ditemukan.' }, { status: 400 })
  }
  if (!formSlug || !fieldId) {
    return Response.json({ error: 'Parameter formSlug dan fieldId wajib diisi.' }, { status: 400 })
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return Response.json({ error: 'Ukuran file harus antara 1 byte hingga 5 MB.' }, { status: 413 })
  }

  // Verifikasi bahwa form berstatus published & fieldId memang bertipe image/file
  let formRes: Response
  try {
    formRes = await fetch(`${supabaseUrl}/rest/v1/rpc/get_public_custom_form`, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_slug: formSlug }),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return Response.json({ error: 'Gagal memverifikasi formulir.' }, { status: 503 })
  }

  if (!formRes.ok) {
    return Response.json({ error: 'Formulir tidak ditemukan.' }, { status: 404 })
  }

  const formRow = await formRes.json<{
    id?: string
    status?: string
    fields?: Array<{ id?: string; type?: string }>
  } | null>()

  if (!formRow?.id || formRow.status !== 'published') {
    return Response.json({ error: 'Formulir tidak aktif atau belum dipublikasikan.' }, { status: 403 })
  }

  const targetField = (formRow.fields ?? []).find((f) => f.id === fieldId)
  if (!targetField || (targetField.type !== 'image' && targetField.type !== 'file')) {
    return Response.json({ error: 'Kolom upload pada formulir tidak valid.' }, { status: 400 })
  }

  const mime = (file.type || '').split(';')[0].trim().toLowerCase()
  const allowedMap = targetField.type === 'image' ? IMAGE_EXT : FILE_EXT
  const ext = allowedMap[mime]
  if (!ext) {
    return Response.json(
      {
        error:
          targetField.type === 'image'
            ? 'Format gambar harus JPG, PNG, atau WebP.'
            : 'Format file harus JPG, PNG, WebP, PDF, DOCX, atau TXT.',
      },
      { status: 415 },
    )
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!matchesMagicBytes(bytes, mime)) {
    return Response.json({ error: 'Isi file tidak cocok dengan tipe yang diizinkan.' }, { status: 415 })
  }

  const safeName = sanitizeBaseName(file.name || 'lampiran')
  const key = `form-uploads/${formRow.id}/${Date.now()}-${randomHex(4)}-${safeName}.${ext}`

  await env.MEDIA_BUCKET.put(key, bytes, {
    httpMetadata: {
      contentType: mime,
    },
    customMetadata: {
      formId: formRow.id,
      fieldId,
      originalName: safeName,
    },
  })

  const origin = getMediaPublicOrigin(request.url)
  return Response.json({
    ok: true,
    key,
    url: `${origin}/media/${key}`,
    name: file.name,
    size: file.size,
  })
}
