import { looksLikeJwt, rateLimit } from '../_lib/ratelimit'

interface Env {
  SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  FINTAR_API_KEY?: string
}

interface OrderRecord {
  id: string
  user_id: string
  invitation_id: string | null
  plan_code: 'silver' | 'gold' | 'platinum'
  service_mode: 'self_service' | 'done_for_you'
  amount_idr: number
  base_amount_idr: number
  discount_idr: number
  referral_code: string | null
  payment_status: string
  checkout_url: string | null
  gateway_ref: string | null
}

interface FintarTransactionPayload {
  id?: string
  livemode?: boolean
  status?: string
  checkout_url?: string
  payment_url?: string
  url?: string
  qr_string?: string
  qris_string?: string
  qr_code?: string
  message?: string
  error?: string | { message?: string }
  data?: {
    id?: string
    livemode?: boolean
    status?: string
    checkout_url?: string
    payment_url?: string
    url?: string
    qr_string?: string
    qris_string?: string
    qr_code?: string
  }
}

const PLAN_NAMES: Record<OrderRecord['plan_code'], string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

const PLAN_PRICES: Record<OrderRecord['plan_code'], number> = {
  silver: 50000,
  gold: 100000,
  platinum: 150000,
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MIN_CHARGE_IDR = 1000

function cleanEnv(val?: string): string {
  return (val ?? '').replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '').trim()
}

interface ReferralCodeRow {
  code: string
  is_active: boolean
  max_uses: number | null
  used_count: number
  expires_at: string | null
}

function isAllowedFintarUrl(rawUrl: string | null): boolean {
  if (!rawUrl) return false
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    return parsed.protocol === 'https:' && (host === 'fintar.id' || host.endsWith('.fintar.id'))
  } catch {
    return false
  }
}

function findInvalidHeaderVar(vars: Record<string, string>): string | null {
  for (const [name, val] of Object.entries(vars)) {
    // HTTP header value hanya boleh karakter ASCII yang valid (tanpa karakter non-ASCII seperti ••• atau …)
    if (/[^\x20-\x7E]/.test(val)) {
      return name
    }
  }
  return null
}

/**
 * Membuat sesi pembayaran Fintar Checkout (QRIS) untuk order SAISFI.
 * Memverifikasi JWT Supabase milik user agar hanya pemilik order yang dapat membuat pembayaran.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const limited = rateLimit(request, 'create-payment', 10, 60_000)
    if (limited) return limited

    const supabaseUrl = cleanEnv(env.SUPABASE_URL).replace(/\/+$/, '')
    const supabaseAnonKey = cleanEnv(env.SUPABASE_ANON_KEY)
    const supabaseServiceKey = cleanEnv(env.SUPABASE_SERVICE_ROLE_KEY)
    const fintarApiKey = cleanEnv(env.FINTAR_API_KEY).replace(/^Bearer\s+/i, '')

    const missing: string[] = []
    if (!fintarApiKey) missing.push('FINTAR_API_KEY')
    if (!supabaseUrl) missing.push('SUPABASE_URL')
    if (!supabaseAnonKey) missing.push('SUPABASE_ANON_KEY')
    if (!supabaseServiceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY')

    if (missing.length > 0) {
      console.error('[create-payment] Missing env vars:', missing.join(', '))
      return Response.json(
        {
          configured: false,
          message: 'Pembayaran otomatis QRIS belum aktif. Silakan konfirmasi via WhatsApp Admin.',
        },
        { status: 501 },
      )
    }

    const badVar = findInvalidHeaderVar({
      SUPABASE_ANON_KEY: supabaseAnonKey,
      SUPABASE_SERVICE_ROLE_KEY: supabaseServiceKey,
      FINTAR_API_KEY: fintarApiKey,
    })
    if (badVar) {
      console.error('[create-payment] Invalid non-ASCII header character in env var:', badVar)
      return Response.json(
        { error: 'Konfigurasi server pembayaran tidak valid. Hubungi admin.' },
        { status: 500 },
      )
    }

    const authHeader = request.headers.get('Authorization')
    if (!looksLikeJwt(authHeader)) {
      return Response.json({ error: 'Token login tidak ditemukan' }, { status: 401 })
    }

    // 1. Verifikasi user via Supabase Auth
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: authHeader,
      },
      signal: AbortSignal.timeout(10000),
    })
    if (!userRes.ok) {
      return Response.json(
        { error: 'Sesi login tidak valid, silakan login ulang.' },
        { status: 401 },
      )
    }
    const authUser = await userRes.json<{
      id: string
      email?: string
      user_metadata?: { full_name?: string; name?: string }
    }>()

    const body = await request
      .json<{ orderId?: string; paymentMethod?: 'qris' | 'all' }>()
      .catch(() => ({ orderId: undefined, paymentMethod: undefined }))

    if (!body.orderId || !UUID_RE.test(body.orderId)) {
      return Response.json({ error: 'Format orderId tidak valid' }, { status: 400 })
    }

    const serviceHeaders: Record<string, string> = {
      apikey: supabaseServiceKey,
      'Content-Type': 'application/json',
    }
    if (supabaseServiceKey.startsWith('eyJ')) {
      serviceHeaders.Authorization = `Bearer ${supabaseServiceKey}`
    }

    // 2. Ambil order dari Supabase & validasi kepemilikan
    const ordRes = await fetch(
      `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(body.orderId)}&select=*`,
      { headers: serviceHeaders, signal: AbortSignal.timeout(10000) },
    )
    if (!ordRes.ok) {
      const ordErr = await ordRes.text().catch(() => '')
      console.error('[create-payment] Supabase order fetch failed:', ordRes.status, ordErr.slice(0, 200))
      return Response.json(
        { error: 'Gagal memuat data pesanan. Silakan coba lagi.' },
        { status: 500 },
      )
    }

    const orders = await ordRes.json<OrderRecord[]>()
    const order = orders[0]
    if (!order) {
      return Response.json({ error: 'Pesanan tidak ditemukan di database' }, { status: 404 })
    }
    if (order.user_id !== authUser.id) {
      return Response.json({ error: 'Akses ditolak untuk pesanan ini' }, { status: 403 })
    }
    const basePrice = PLAN_PRICES[order.plan_code]
    const discount = Number(order.discount_idr ?? 0)
    const expectedAmount = basePrice ? Math.max(basePrice - discount, MIN_CHARGE_IDR) : 0
    if (
      !basePrice ||
      order.base_amount_idr !== basePrice ||
      !Number.isInteger(discount) ||
      discount < 0 ||
      order.amount_idr !== expectedAmount
    ) {
      console.error('[create-payment] Order amount mismatch:', {
        orderId: order.id,
        plan: order.plan_code,
        amount: order.amount_idr,
        base: order.base_amount_idr,
        discount,
        expectedAmount,
      })
      return Response.json({ error: 'Nominal pesanan tidak sesuai tarif paket resmi.' }, { status: 400 })
    }
    if (order.payment_status === 'paid') {
      return Response.json({ ok: true, alreadyPaid: true })
    }
    if (order.payment_status !== 'pending') {
      return Response.json(
        { error: 'Status pesanan tidak lagi aktif. Silakan buat pesanan baru.' },
        { status: 409 },
      )
    }
    if (order.checkout_url && order.payment_status === 'pending' && isAllowedFintarUrl(order.checkout_url)) {
      return Response.json({
        ok: true,
        checkoutUrl: order.checkout_url,
        gatewayRef: order.gateway_ref,
      })
    }

    // SAISFI-02: Validasi ulang ketersediaan kuota kode referral tepat sebelum membuka sesi pembayaran Fintar
    if (order.referral_code) {
      const refRes = await fetch(
        `${supabaseUrl}/rest/v1/referral_codes?code=eq.${encodeURIComponent(order.referral_code)}&select=code,is_active,max_uses,used_count,expires_at`,
        { headers: serviceHeaders, signal: AbortSignal.timeout(8000) },
      )
      if (!refRes.ok) {
        return Response.json({ error: 'Gagal memverifikasi kuota kode referral. Silakan coba lagi.' }, { status: 500 })
      }
      const refs = await refRes.json<ReferralCodeRow[]>()
      const refRow = refs[0]
      const isExpired = Boolean(refRow?.expires_at && new Date(refRow.expires_at).getTime() < Date.now())
      const isQuotaFull = Boolean(refRow && refRow.max_uses !== null && refRow.used_count >= refRow.max_uses)
      if (!refRow || !refRow.is_active || isExpired || isQuotaFull) {
        return Response.json(
          { error: 'Kuota promo kode referral pada pesanan ini sudah habis atau tidak berlaku lagi. Silakan buat pesanan baru.' },
          { status: 409 },
        )
      }
    }

    // Ambil judul undangan untuk deskripsi item Fintar
    let invTitle = 'Undangan Digital'
    if (order.invitation_id) {
      const invRes = await fetch(
        `${supabaseUrl}/rest/v1/invitations?id=eq.${encodeURIComponent(order.invitation_id)}&select=title`,
        { headers: serviceHeaders, signal: AbortSignal.timeout(8000) },
      )
      if (invRes.ok) {
        const invs = await invRes.json<{ title: string }[]>()
        if (invs[0]?.title) invTitle = invs[0].title
      }
    }

    const parsedOrigin = new URL(request.url)
    const origin = parsedOrigin.origin
    const isSubdomainDashboard =
      parsedOrigin.hostname.toLowerCase() === 'app.saisfi.my.id' ||
      parsedOrigin.hostname.toLowerCase() === 'admin.saisfi.my.id'
    const baseInvPath = isSubdomainDashboard ? '/invitation' : '/admin/invitation'
    const returnUrl = order.invitation_id
      ? `${origin}${baseInvPath}/${order.invitation_id}/builder?payment=return&order=${order.id}`
      : `${origin}${baseInvPath}?payment=return&order=${order.id}`

    const customerName =
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      'Customer SAISFI'

    // 3. Buat transaksi ke Fintar API
    const fintarPayload: Record<string, unknown> = {
      order_items: [
        {
          name: `Paket ${PLAN_NAMES[order.plan_code]} SAISFI — ${invTitle}${order.referral_code ? ` (Referral ${order.referral_code})` : ''}`,
          price: expectedAmount,
          quantity: 1,
        },
      ],
      external_id: order.id,
      payment_methods: ['qris'],
      return_url: returnUrl,
      customer: {
        name: customerName,
        email: authUser.email || 'customer@saisfi.my.id',
      },
    }

    const fintarRes = await fetch('https://api.fintar.id/v1/transactions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${fintarApiKey}`,
        'Idempotency-Key': `saisfi-order-${order.id}-${order.plan_code}-${expectedAmount}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fintarPayload),
      signal: AbortSignal.timeout(12000),
    })

    const rawText = await fintarRes.text()
    let fintarData: FintarTransactionPayload = {}
    try {
      fintarData = JSON.parse(rawText) as FintarTransactionPayload
    } catch {
      fintarData = { message: rawText.slice(0, 200) }
    }

    const inner = fintarData.data ?? fintarData
    const rawCheckoutUrl =
      inner.checkout_url || inner.payment_url || inner.url || fintarData.checkout_url || null
    const checkoutUrl = isAllowedFintarUrl(rawCheckoutUrl) ? rawCheckoutUrl : null
    const qrString = inner.qr_string || inner.qris_string || inner.qr_code || null
    const gatewayId = inner.id || fintarData.id || null

    if (!fintarRes.ok || (!checkoutUrl && !qrString)) {
      console.error('[create-payment] Fintar error:', fintarRes.status, rawText.slice(0, 300))
      return Response.json(
        { error: 'Gagal membuat sesi pembayaran QRIS. Silakan coba lagi atau hubungi admin.' },
        { status: 502 },
      )
    }

    // 4. Simpan gateway_ref & checkout_url ke tabel orders
    const saveRes = await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`, {
      method: 'PATCH',
      headers: serviceHeaders,
      body: JSON.stringify({
        payment_method: 'fintar_qris',
        gateway_ref: gatewayId,
        checkout_url: checkoutUrl,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!saveRes.ok) {
      console.error('[create-payment] Gagal menyimpan gateway_ref:', saveRes.status)
      return Response.json(
        { error: 'Transaksi berhasil dibuat di gateway, tetapi gagal menyimpan referensi pesanan. Silakan coba lagi.' },
        { status: 502 },
      )
    }

    return Response.json({
      ok: true,
      checkoutUrl,
      qrString,
      gatewayRef: gatewayId,
      livemode: Boolean(inner.livemode ?? fintarData.livemode),
    })
  } catch (err) {
    console.error('[create-payment] Unexpected error:', err)
    return Response.json(
      { error: 'Terjadi kesalahan saat memproses pembayaran. Silakan coba lagi.' },
      { status: 500 },
    )
  }
}
