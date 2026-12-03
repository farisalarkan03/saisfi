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
  payment_status: string
  checkout_url: string | null
  gateway_ref: string | null
}

interface FintarTransactionResponse {
  id?: string
  livemode?: boolean
  status?: string
  checkout_url?: string
  message?: string
  error?: string
}

const PLAN_NAMES: Record<OrderRecord['plan_code'], string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

/**
 * Membuat sesi pembayaran Fintar Checkout (QRIS / VA) untuk order SAISFI.
 * Memverifikasi JWT Supabase milik user agar hanya pemilik order yang dapat membuat pembayaran.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const missing: string[] = []
  if (!env.FINTAR_API_KEY) missing.push('FINTAR_API_KEY')
  if (!env.SUPABASE_URL) missing.push('SUPABASE_URL')
  if (!env.SUPABASE_ANON_KEY) missing.push('SUPABASE_ANON_KEY')
  if (!env.SUPABASE_SERVICE_ROLE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY')

  if (missing.length > 0) {
    return Response.json(
      {
        configured: false,
        message: `Variabel berikut belum terbaca di Cloudflare Production: ${missing.join(', ')}. Pastikan sudah disimpan di Production lalu deploy ulang.`,
      },
      { status: 501 },
    )
  }

  const supabaseUrl = env.SUPABASE_URL!
  const supabaseAnonKey = env.SUPABASE_ANON_KEY!
  const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY!
  const fintarApiKey = env.FINTAR_API_KEY!

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'Token login tidak ditemukan' }, { status: 401 })
  }

  // 1. Verifikasi user via Supabase Auth
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: supabaseAnonKey,
      Authorization: authHeader,
    },
  })
  if (!userRes.ok) {
    return Response.json({ error: 'Sesi login tidak valid, silakan login ulang' }, { status: 401 })
  }
  const authUser = await userRes.json<{
    id: string
    email?: string
    user_metadata?: { full_name?: string; name?: string }
  }>()

  const body = await request
    .json<{ orderId?: string; paymentMethod?: 'qris' | 'all' }>()
    .catch(() => ({ orderId: undefined, paymentMethod: undefined }))

  if (!body.orderId) {
    return Response.json({ error: 'orderId wajib diisi' }, { status: 400 })
  }

  const serviceHeaders = {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    'Content-Type': 'application/json',
  }

  // 2. Ambil order dari Supabase & validasi kepemilikan
  const ordRes = await fetch(
    `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(body.orderId)}&select=*`,
    { headers: serviceHeaders },
  )
  if (!ordRes.ok) {
    return Response.json({ error: 'Gagal membaca data pesanan' }, { status: 500 })
  }
  const orders = await ordRes.json<OrderRecord[]>()
  const order = orders[0]
  if (!order) {
    return Response.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 })
  }
  if (order.user_id !== authUser.id) {
    return Response.json({ error: 'Akses ditolak untuk pesanan ini' }, { status: 403 })
  }
  if (order.payment_status === 'paid') {
    return Response.json({ ok: true, alreadyPaid: true })
  }
  if (order.checkout_url && order.payment_status === 'pending') {
    return Response.json({
      ok: true,
      checkoutUrl: order.checkout_url,
      gatewayRef: order.gateway_ref,
    })
  }

  // Ambil judul undangan untuk deskripsi item Fintar
  let invTitle = 'Undangan Digital'
  if (order.invitation_id) {
    const invRes = await fetch(
      `${supabaseUrl}/rest/v1/invitations?id=eq.${encodeURIComponent(order.invitation_id)}&select=title`,
      { headers: serviceHeaders },
    )
    if (invRes.ok) {
      const invs = await invRes.json<{ title: string }[]>()
      if (invs[0]?.title) invTitle = invs[0].title
    }
  }

  const origin = new URL(request.url).origin
  const returnUrl = order.invitation_id
    ? `${origin}/admin/invitations/${order.invitation_id}/builder?payment=return&order=${order.id}`
    : `${origin}/admin/invitations?payment=return&order=${order.id}`

  const customerName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Customer SAISFI'

  // 3. Buat transaksi ke Fintar API
  const fintarPayload: Record<string, unknown> = {
    order_items: [
      {
        name: `Paket ${PLAN_NAMES[order.plan_code]} SAISFI — ${invTitle}`,
        price: order.amount_idr,
        quantity: 1,
      },
    ],
    external_id: order.id,
    return_url: returnUrl,
    customer: {
      name: customerName,
      email: authUser.email || 'customer@saisfi.my.id',
    },
  }

  if (body.paymentMethod === 'qris') {
    fintarPayload.payment_methods = ['qris']
  }

  const fintarRes = await fetch('https://api.fintar.id/v1/transactions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${fintarApiKey}`,
      'Idempotency-Key': `saisfi-order-${order.id}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(fintarPayload),
  })

  const fintarData = await fintarRes.json<FintarTransactionResponse>().catch(() => ({}) as FintarTransactionResponse)

  if (!fintarRes.ok || !fintarData.checkout_url) {
    return Response.json(
      {
        error: fintarData.message || fintarData.error || 'Gagal membuat sesi pembayaran di Fintar',
        details: fintarData,
      },
      { status: 502 },
    )
  }

  // 4. Simpan gateway_ref & checkout_url ke tabel orders
  await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`, {
    method: 'PATCH',
    headers: serviceHeaders,
    body: JSON.stringify({
      payment_method: 'fintar',
      gateway_ref: fintarData.id ?? null,
      checkout_url: fintarData.checkout_url,
    }),
  })

  return Response.json({
    ok: true,
    checkoutUrl: fintarData.checkout_url,
    gatewayRef: fintarData.id ?? null,
    livemode: Boolean(fintarData.livemode),
  })
}
