import { useState } from 'react'
import { Check, Crown, Loader2, MessageCircle, Sparkles, X } from 'lucide-react'
import { PAID_PLAN_LIST, formatRupiah, type PaidPlanCode, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

// Nomor WA admin SAISFI (ubah sesuai nomor admin aktif)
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
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null)

  const planObj = PAID_PLAN_LIST.find((p) => p.code === selected)!

  async function handleOrder() {
    setSubmitting(true)
    setError(null)
    const { data, error: err } = await supabase.rpc('create_plan_order', {
      p_invitation_id: invitationId,
      p_plan_code: selected,
      p_service_mode: serviceMode,
      p_customer_note: note.trim() || null,
    })
    setSubmitting(false)
    if (err) {
      setError(err.message)
      return
    }
    setCreatedOrderId((data as { id: string }).id)
  }

  const waText = encodeURIComponent(
    `Halo Admin SAISFI, saya ingin aktivasi paket *${planObj.name}* (${formatRupiah(planObj.priceIdr)}) untuk undangan:\n• Judul: ${invitationTitle}\n• Slug: /${invitationSlug}\n• Layanan: ${serviceMode === 'done_for_you' ? 'Terima Beres Dibuatin Admin' : 'Edit Sendiri di Builder'}\n• ID Order: ${createdOrderId ?? '-'}\n${note ? `• Catatan: ${note}` : ''}`,
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900">
              <Crown size={18} className="text-amber-600" />
              Pilih Paket Undangan — {invitationTitle}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Sekali bayar, undangan aktif selamanya tanpa masa berlaku.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X size={18} />
          </button>
        </div>

        {createdOrderId ? (
          <div className="mt-5 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-950">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Sparkles size={16} /> Pesanan Berhasil Dibuat!
            </p>
            <p>
              ID Order: <code className="rounded bg-white px-1.5 py-0.5 font-mono">{createdOrderId}</code>
              <br />
              Paket: <strong>{planObj.name}</strong> ({formatRupiah(planObj.priceIdr)})
            </p>
            <p className="leading-relaxed text-emerald-900/90">
              Klik tombol di bawah untuk konfirmasi pembayaran (QRIS / Transfer Bank) ke WhatsApp Admin SAISFI agar paket langsung diaktifkan pada undangan Anda.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle size={15} /> Konfirmasi &amp; Bayar via WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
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
                    className={`relative flex flex-col rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-neutral-900 bg-neutral-50 ring-2 ring-neutral-900/10'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {p.popular && (
                      <span className="mb-1.5 inline-block w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Terlaris
                      </span>
                    )}
                    <p className="text-sm font-bold text-neutral-900">{p.name}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-amber-700">{p.priceLabel}</p>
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
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-neutral-200 p-3 text-xs">
                <input
                  type="radio"
                  name="serviceMode"
                  checked={serviceMode === 'self_service'}
                  onChange={() => setServiceMode('self_service')}
                  className="mt-0.5"
                />
                <div>
                  <p className="font-semibold text-neutral-900">Edit Sendiri di Builder</p>
                  <p className="text-[11px] text-neutral-500">Anda isi &amp; atur undangan langsung kapan saja.</p>
                </div>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-neutral-200 p-3 text-xs">
                <input
                  type="radio"
                  name="serviceMode"
                  checked={serviceMode === 'done_for_you'}
                  onChange={() => setServiceMode('done_for_you')}
                  className="mt-0.5"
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
                placeholder="mis. Mohon aktifkan cepat, acara minggu depan"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
              />
            </label>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

            <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleOrder}
                className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                Buat Pesanan {planObj.name} ({planObj.priceLabel})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
