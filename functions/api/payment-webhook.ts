interface Env {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  FINTAR_WEBHOOK_SECRET?: string
}

interface OrderRecord {
  id: string
  invitation_id: string | null
  plan_code: 'silver' | 'gold' | 'platinum'
  amount_idr: number
  base_amount_idr: number
  discount_idr: number
  payment_status: string
}

const PLAN_PRICES: Record<OrderRecord['plan_code'], number> = {
  silver: 50000,
  gold: 100000,
  platinum: 150000,
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MIN_CHARGE_IDR = 1000

interface FintarWebhookPayload {
  id?: string
  type?: string
  event?: string
  status?: string
  external_id?: string
  amount?: number
  payment_method?: string
  data?: {
    id?: string
    external_id?: string
    status?: string
    amount?: number
    payment_method?: string
  }
}

const MAX_TOLERANCE_SECONDS = 300 // 5 menit proteksi replay
const MAX_WEBHOOK_BYTES = 65536 // 64 KB batas ukuran payload webhook

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length)
  let diff = a.length ^ b.length
  for (let i = 0; i < maxLen; i++) {
    diff |= (a.charCodeAt(i % Math.max(a.length, 1)) || 0) ^ (b.charCodeAt(i % Math.max(b.length, 1)) || 0)
  }
  return diff === 0
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return toHex(sig)
}

/**
 * Verifikasi header Fintar-Signature-V1 ("t=<unix>,v1=<hex>[,v1=<hex2>]")
 * dengan proteksi replay maksimal 5 menit.
 */
async function verifyFintarSignature(
  request: Request,
  rawBody: string,
  secret: string,
): Promise<boolean> {
  const sigV1 = request.headers.get('Fintar-Signature-V1')
  if (!sigV1) return false

  let timestamp = ''
  const signatures: string[] = []
  for (const part of sigV1.split(',')) {
    const [k, v] = part.trim().split('=')
    if (k === 't' && v) timestamp = v
    if (k === 'v1' && v) signatures.push(v.toLowerCase())
  }
  if (!timestamp || signatures.length === 0) return false

  const tsNum = Number(timestamp)
  const nowSec = Math.floor(Date.now() / 1000)
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > MAX_TOLERANCE_SECONDS) {
    return false
  }

  const expected = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`)
  return signatures.some((sig) => timingSafeEqual(sig, expected))
}

/**
 * Webhook Fintar.id: menerima notifikasi payment.paid / payment.expired / payment.failed
 * dan otomatis mengaktifkan paket undangan di Supabase secara idempoten.
 */
function cleanEnv(val?: string): string {
  return (val ?? '').trim().replace(/^["']|["']$/g, '').trim()
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const supabaseUrl = cleanEnv(env.SUPABASE_URL).replace(/\/+$/, '')
  const supabaseServiceKey = cleanEnv(env.SUPABASE_SERVICE_ROLE_KEY)
  const webhookSecret = cleanEnv(env.FINTAR_WEBHOOK_SECRET)

  if (!supabaseUrl || !supabaseServiceKey || !webhookSecret) {
    return Response.json(
      { error: 'FINTAR_WEBHOOK_SECRET atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi' },
      { status: 501 },
    )
  }

  const contentLength = Number(request.headers.get('content-length') || '0')
  if (contentLength > MAX_WEBHOOK_BYTES) {
    return Response.json({ error: 'Payload terlalu besar' }, { status: 413 })
  }

  const rawBody = await request.text()
  if (rawBody.length > MAX_WEBHOOK_BYTES) {
    return Response.json({ error: 'Payload terlalu besar' }, { status: 413 })
  }

  const valid = await verifyFintarSignature(request, rawBody, webhookSecret)
  if (!valid) {
    return Response.json({ error: 'Signature webhook Fintar tidak valid' }, { status: 401 })
  }

  let payload: FintarWebhookPayload
  try {
    payload = JSON.parse(rawBody) as FintarWebhookPayload
  } catch {
    return Response.json({ error: 'Body JSON tidak valid' }, { status: 400 })
  }

  const eventType = (payload.type || payload.event || '').toLowerCase()
  const tx = payload.data ?? payload
  const externalId = tx.external_id || payload.external_id
  const gatewayId = tx.id
  const txStatus = (tx.status || payload.status || '').toLowerCase()

  if (!externalId && !gatewayId) {
    return Response.json({ received: true, ignored: 'no external_id' })
  }

  const serviceHeaders: Record<string, string> = {
    apikey: supabaseServiceKey,
    'Content-Type': 'application/json',
  }
  if (supabaseServiceKey.startsWith('eyJ')) {
    serviceHeaders.Authorization = `Bearer ${supabaseServiceKey}`
  }

  // Cari order berdasarkan external_id (UUID order) atau gateway_ref
  if (externalId && !UUID_RE.test(externalId)) {
    return Response.json({ received: true, ignored: 'invalid_external_id' })
  }

  const query = externalId
    ? `id=eq.${encodeURIComponent(externalId)}`
    : `gateway_ref=eq.${encodeURIComponent(gatewayId!)}`

  const ordRes = await fetch(
    `${supabaseUrl}/rest/v1/orders?${query}&select=id,invitation_id,plan_code,amount_idr,base_amount_idr,discount_idr,payment_status`,
    { headers: serviceHeaders, signal: AbortSignal.timeout(8000) },
  )
  if (!ordRes.ok) {
    return Response.json({ error: 'Gagal membaca order dari Supabase' }, { status: 500 })
  }
  const rows = await ordRes.json<OrderRecord[]>()
  const order = rows[0]
  if (!order) {
    return Response.json({ received: true, ignored: 'order_not_found' })
  }

  // Idempoten: jika sudah paid, langsung 200 OK tanpa proses ulang
  if (order.payment_status === 'paid') {
    return Response.json({ received: true, alreadyPaid: true, orderId: order.id })
  }

  const isPaid =
    eventType === 'payment.paid' ||
    eventType === 'transaction.paid' ||
    txStatus === 'paid' ||
    txStatus === 'settled'

  const isExpired = eventType === 'payment.expired' || txStatus === 'expired'
  const isFailed = eventType === 'payment.failed' || txStatus === 'failed'

  if (isPaid) {
    // Verifikasi nominal pembayaran dari Fintar sesuai harga resmi paket (setelah potongan referral) di database
    const basePrice = PLAN_PRICES[order.plan_code]
    const discount = Number(order.discount_idr ?? 0)
    const expectedAmount = basePrice ? Math.max(basePrice - discount, MIN_CHARGE_IDR) : 0
    const rawAmount = tx.amount ?? payload.amount
    const paidAmount = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount)
    if (
      !basePrice ||
      order.base_amount_idr !== basePrice ||
      discount < 0 ||
      order.amount_idr !== expectedAmount ||
      !Number.isFinite(paidAmount) ||
      paidAmount < expectedAmount
    ) {
      console.error('[payment-webhook] Amount mismatch detected, refusing activation:', {
        orderId: order.id,
        plan: order.plan_code,
        orderAmount: order.amount_idr,
        base: order.base_amount_idr,
        discount,
        expectedAmount,
        paidAmount: rawAmount,
      })
      return Response.json(
        { error: 'Nominal pembayaran tidak sesuai dengan harga paket pesanan' },
        { status: 422 },
      )
    }

    // 1. Tandai order lunas
    await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`, {
      method: 'PATCH',
      headers: serviceHeaders,
      body: JSON.stringify({
        payment_status: 'paid',
        payment_method: tx.payment_method ? `fintar_${tx.payment_method}` : 'fintar',
        gateway_ref: gatewayId ?? undefined,
        paid_at: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(8000),
    })

    // 2. Aktifkan paket undangan terkait secara otomatis & bersihkan order pending duplikat
    if (order.invitation_id) {
      const revisionLimit = order.plan_code === 'silver' ? 3 : null
      await fetch(
        `${supabaseUrl}/rest/v1/invitations?id=eq.${encodeURIComponent(order.invitation_id)}`,
        {
          method: 'PATCH',
          headers: serviceHeaders,
          body: JSON.stringify({
            plan_code: order.plan_code,
            revision_limit: revisionLimit,
          }),
          signal: AbortSignal.timeout(8000),
        },
      )
      await fetch(
        `${supabaseUrl}/rest/v1/orders?invitation_id=eq.${encodeURIComponent(order.invitation_id)}&payment_status=eq.pending&id=neq.${encodeURIComponent(order.id)}`,
        {
          method: 'DELETE',
          headers: serviceHeaders,
          signal: AbortSignal.timeout(8000),
        },
      )
    }

    return Response.json({ received: true, activated: true, orderId: order.id, plan: order.plan_code })
  }

  if (isExpired || isFailed) {
    await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`, {
      method: 'PATCH',
      headers: serviceHeaders,
      body: JSON.stringify({
        payment_status: isExpired ? 'expired' : 'failed',
      }),
      signal: AbortSignal.timeout(8000),
    })
    return Response.json({ received: true, status: isExpired ? 'expired' : 'failed', orderId: order.id })
  }

  return Response.json({ received: true, ignored: eventType || txStatus || 'unknown' })
}
