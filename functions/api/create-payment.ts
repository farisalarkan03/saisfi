interface Env {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  PAYMENT_GATEWAY_SERVER_KEY?: string
}

/**
 * Endpoint siap pakai untuk integrasi Payment Gateway (Midtrans / Xendit / Tripay)
 * saat merchant key sudah dikonfigurasi di Cloudflare Pages Variables & Secrets.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.PAYMENT_GATEWAY_SERVER_KEY) {
    return Response.json(
      {
        configured: false,
        message: 'Payment gateway otomatis belum diaktifkan. Gunakan konfirmasi WhatsApp admin.',
      },
      { status: 501 },
    )
  }

  const body = await request.json<{ orderId?: string }>().catch(() => ({ orderId: undefined }))
  if (!body.orderId) {
    return Response.json({ error: 'orderId wajib diisi' }, { status: 400 })
  }

  // Tempatkan panggilan API gateway (Snap Midtrans / Invoice Xendit / Closed Payment Tripay) di sini
  return Response.json({ ok: true, orderId: body.orderId })
}
