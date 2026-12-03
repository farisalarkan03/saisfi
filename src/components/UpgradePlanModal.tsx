import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Check, CreditCard, Crown, ExternalLink, Loader2, MessageCircle, QrCode, Sparkles, X } from 'lucide-react'
import { PAID_PLAN_LIST, formatRupiah, type PaidPlanCode, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

// Nomor WA admin SAISFI untuk opsi konfirmasi manual / Terima Beres
const ADMIN_WA_NUMBER = '6281234567890'

export default function UpgradePlanModal({
  invitationId,
  invitationTitle,
  invitationSlug,
  currentPlan,
  onClose,
}: {
  invitationId: string
  invitationTitle: string
  invitationSlug: string
  currentPlan: PlanCode
  onClose: () => void
}) {
  const [selected, setSelected] = useState<PaidPlanCode>(
    currentPlan === 'silver' ? 'gold' : currentPlan === 'gold' ? 'platinum' : 'gold',
  )
  const [serviceMode, setServiceMode] = useState<'self_service' | 'done_for_you'>('self_service')
  const [note, setNote] = useState('')
  const [submittingMode, setSubmittingMode] = useState<'fintar' | 'manual' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null)
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)
  const [qrString, setQrString] = useState<string | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null)

  const planObj = PAID_PLAN_LIST.find((p) => p.code === selected)!

  useEffect(() => {
    if (!qrString) {
      setQrDataUrl(null)
      return
    }
    QRCode.toDataURL(qrString, { width: 260, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null))
  }, [qrString])

  async function createOrderRow(): Promise<string> {
    if (createdOrderId) return createdOrderId
    const { data, error: err } = await supabase.rpc('create_plan_order', {
      p_invitation_id: invitationId,
      p_plan_code: selected,
      p_service_mode: serviceMode,
      p_customer_note: note.trim() || null,
    })
    if (err) throw new Error(err.message)
    const id = (data as { id: string }).id
    setCreatedOrderId(id)
    return id
  }

  async function handleFintarPayment() {
    setSubmittingMode('fintar')
    setError(null)
    setFallbackNotice(null)
    try {
      const orderId = await createOrderRow()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('Sesi login berakhir, silakan login ulang.')
      }

      const res = await fetch('/api/create-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId, paymentMethod: 'qris' }),
      })

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        configured?: boolean
        checkoutUrl?: string | null
        qrString?: string | null
        message?: string
        error?: string
      }

      if (res.status === 501 || json.configured === false) {
        setFallbackNotice(
          json.message ||
            'Pembayaran otomatis Fintar belum aktif di Cloudflare. Silakan konfirmasi via WhatsApp Admin di bawah.',
        )
        setSubmittingMode(null)
        return
      }

      if (!res.ok || (!json.checkoutUrl && !json.qrString)) {
        throw new Error(json.error || json.message || `Gagal membuka halaman pembayaran Fintar (HTTP ${res.status})`)
      }

      if (json.qrString) setQrString(json.qrString)
      if (json.checkoutUrl) {
        setCheckoutUrl(json.checkoutUrl)
        window.location.assign(json.checkoutUrl)
      }
      setSubmittingMode(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pembayaran Fintar')
      setSubmittingMode(null)
    }
  }

  async function handleManualOrder() {
    setSubmittingMode('manual')
    setError(null)
    try {
      await createOrderRow()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan')
    } finally {
      setSubmittingMode(null)
    }
  }

  const waText = encodeURIComponent(
    `Halo Admin SAISFI, saya ingin aktivasi paket *${planObj.name}* (${formatRupiah(planObj.priceIdr)}) untuk undangan:\n• Judul: ${invitationTitle}\n• Slug: /${invitationSlug}\n• Layanan: ${serviceMode === 'done_for_you' ? 'Terima Beres Dibuatin Admin' : 'Edit Sendiri di Builder'}\n• ID Order: ${createdOrderId ?? '-'}\n${note ? `• Catatan: ${note}` : ''}`,
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900">
              <Crown size={18} className="text-[#FF5A2C]" />
              Pilih Paket Undangan — {invitationTitle}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Sekali bayar via QRIS (Fintar), paket langsung aktif otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X size={18} />
          </button>
        </div>

        {createdOrderId ? (
          <div className="mt-5 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-950">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Sparkles size={16} /> Pesanan Berhasil Dibuat!
            </p>
            <p>
              ID Order: <code className="rounded bg-white px-1.5 py-0.5 font-mono">{createdOrderId}</code>
              <br />
              Paket: <strong>{planObj.name}</strong> ({formatRupiah(planObj.priceIdr)})
            </p>

            {/* Tampilkan QRIS langsung di modal bila Fintar mengembalikan qr_string */}
            {qrDataUrl && (
              <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-white p-4 text-center">
                <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                  <QrCode size={14} className="text-[#FF5A2C]" /> Scan QRIS untuk Membayar
                </p>
                <img src={qrDataUrl} alt="QRIS Pembayaran Fintar" className="mt-3 h-52 w-52 rounded-lg" />
                <p className="mt-2 text-[11px] text-neutral-500">
                  Mendukung semua e-wallet &amp; m-banking (GoPay, OVO, DANA, ShopeePay, BCA, BRI, Mandiri, BNI).
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <p className="font-semibold">Pembayaran Fintar belum bisa dibuka:</p>
                <p className="mt-0.5 break-words">{error}</p>
              </div>
            )}

            {fallbackNotice && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                {fallbackNotice}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {checkoutUrl ? (
                <a
                  href={checkoutUrl}
                  className="inline-flex items-center gap-2 rounded-full bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF5A2C]"
                >
                  <ExternalLink size={14} /> Buka Halaman QRIS Fintar
                </a>
              ) : (
                <button
                  type="button"
                  disabled={submittingMode === 'fintar'}
                  onClick={handleFintarPayment}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF6B3D] to-[#E9451E] px-4 py-2.5 text-xs font-semibold text-white hover:brightness-105 disabled:opacity-50"
                >
                  {submittingMode === 'fintar' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CreditCard size={14} />
                  )}
                  Buka Pembayaran QRIS Fintar
                </button>
              )}

              <a
                href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle size={15} /> Konfirmasi via WhatsApp Admin
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-emerald-300 bg-white px-4 py-2.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {PAID_PLAN_LIST.map((p) => {
                const active = selected === p.code
                const isCurrent = currentPlan === p.code
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => setSelected(p.code as PaidPlanCode)}
                    className={`relative flex flex-col rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-[#18181B] bg-[#F8F8FA] ring-2 ring-[#FF5A2C]/25'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {p.popular && (
                      <span className="mb-1.5 inline-block w-fit rounded-full bg-[#FF5A2C]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FF5A2C]">
                        Terlaris
                      </span>
                    )}
                    <p className="text-sm font-bold text-neutral-900">{p.name}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-[#18181B]">{p.priceLabel}</p>
                    <p className="mt-1 text-[11px] leading-snug text-neutral-500">{p.tagline}</p>
                    <ul className="mt-3 space-y-1 text-[11px] text-neutral-700">
                      {p.features.slice(0, 5).map((f) => (
                        <li key={f.label} className="flex items-start gap-1.5">
                          <Check size={12} className="mt-0.5 shrink-0 text-emerald-600" />
                          <span>{f.label}</span>
                        </li>
                      ))}
                    </ul>
                    {isCurrent && (
                      <span className="mt-2 inline-block text-[10px] font-semibold text-emerald-700">
                        ● Paket Aktif Saat Ini
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-neutral-200 p-3 text-xs">
                <input
                  type="radio"
                  name="serviceMode"
                  checked={serviceMode === 'self_service'}
                  onChange={() => setServiceMode('self_service')}
                  className="mt-0.5 accent-[#FF5A2C]"
                />
                <div>
                  <p className="font-semibold text-neutral-900">Edit Sendiri di Builder</p>
                  <p className="text-[11px] text-neutral-500">Bayar QRIS &amp; paket langsung aktif otomatis.</p>
                </div>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-neutral-200 p-3 text-xs">
                <input
                  type="radio"
                  name="serviceMode"
                  checked={serviceMode === 'done_for_you'}
                  onChange={() => setServiceMode('done_for_you')}
                  className="mt-0.5 accent-[#FF5A2C]"
                />
                <div>
                  <p className="font-semibold text-neutral-900">Terima Beres Dibuatin Admin</p>
                  <p className="text-[11px] text-neutral-500">Tim SAISFI bantu susun sampai siap sebar.</p>
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-neutral-700">Catatan Tambahan (opsional)</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="mis. Mohon bantu setting musik & foto"
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
              />
            </label>

            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100 pt-4">
              <button
                type="button"
                disabled={submittingMode !== null}
                onClick={handleManualOrder}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                {submittingMode === 'manual' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <MessageCircle size={14} />
                )}
                Konfirmasi WA Manual
              </button>
              <button
                type="button"
                disabled={submittingMode !== null}
                onClick={handleFintarPayment}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF6B3D] to-[#E9451E] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-50"
              >
                {submittingMode === 'fintar' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CreditCard size={14} />
                )}
                Bayar QRIS ({planObj.priceLabel})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
