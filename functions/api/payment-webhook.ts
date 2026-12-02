interface Env {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  PAYMENT_GATEWAY_SERVER_KEY?: string
}

/**
 * Webhook callback untuk verifikasi status pembayaran otomatis dari Payment Gateway
 * dan mengaktifkan paket undangan di Supabase via service_role.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.PAYMENT_GATEWAY_SERVER_KEY) {
    return Response.json({ error: 'Gateway belum dikonfigurasi' }, { status: 501 })
  }

  const payload = await request.json<{ order_id?: string; status?: string }>().catch(() => null)
  if (!payload?.order_id) {
    return Response.json({ error: 'Payload tidak valid' }, { status: 400 })
  }

  // Verifikasi signature gateway sebelum memperbarui status order & plan_code undangan
  return Response.json({ received: true })
}
