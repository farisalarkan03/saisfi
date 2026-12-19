import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react'
import { PaymentSuccessCard, type PaymentReceipt } from '@/components/PaymentSuccess'
import Modal from '@/components/ui/Modal'
import { PlanBadge } from '@/components/PlanGateNotice'
import { planCovers, type PremiumUse } from '@/lib/premiumUsage'
import { PAID_PLAN_LIST, formatRupiah, getPlan, type PaidPlanCode, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

// Nomor WA admin SAISFI untuk opsi konfirmasi manual / Terima Beres
const ADMIN_WA_NUMBER = '6289507928529'

function isAllowedFintarUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    return parsed.protocol === 'https:' && (host === 'fintar.id' || host.endsWith('.fintar.id'))
  } catch {
    return false
  }
}

type Step = 'form' | 'pay' | 'manual'
type Method = 'qris' | 'manual'

interface ReferralPreview {
  valid: boolean
  message?: string
  code?: string
  base_idr?: number
  discount_idr?: number
  final_idr?: number
}

interface CreatedOrder {
  id: string
  amount_idr: number
  discount_idr: number
  referral_code: string | null
  plan_code: PaidPlanCode
}

function Radio({ active }: { active: boolean }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
        active ? 'border-[#1E7AD2]' : 'border-neutral-300'
      }`}
    >
      {active && <span className="h-2.5 w-2.5 rounded-full bg-[#1E7AD2]" />}
    </span>
  )
}

export default function UpgradePlanModal({
  invitationId,
  invitationTitle,
  invitationSlug,
  currentPlan,
  usedFeatures = [],
  onClose,
  onPaid,
}: {
  invitationId: string
  invitationTitle: string
  invitationSlug: string
  currentPlan: PlanCode
  usedFeatures?: PremiumUse[]
  onClose: () => void
  onPaid?: (plan: PaidPlanCode) => void
}) {
  const [step, setStep] = useState<Step>('form')
  const [selected, setSelected] = useState<PaidPlanCode>(() => {
    // Rekomendasi: paket terendah yang mencakup semua fitur premium yang dipakai
    const need = PAID_PLAN_LIST.find((p) => usedFeatures.every((u) => planCovers(p.code, u.required)))
    if (need && usedFeatures.length > 0) return need.code as PaidPlanCode
    return currentPlan === 'silver' ? 'gold' : currentPlan === 'gold' ? 'platinum' : 'gold'
  })
  const [method, setMethod] = useState<Method>('qris')
  const [note, setNote] = useState('')

  const [referralInput, setReferralInput] = useState('')
  const [referral, setReferral] = useState<ReferralPreview | null>(null)
  const [referralError, setReferralError] = useState<string | null>(null)
  const [checkingReferral, setCheckingReferral] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null)
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)
  const [qrString, setQrString] = useState<string | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  // Order pending yang sudah punya link pembayaran (user kembali sebelum menyelesaikan bayar)
  const [pendingOrder, setPendingOrder] = useState<CreatedOrder | null>(null)

  useEffect(() => {
    let active = true
    supabase
      .from('orders')
      .select('id, amount_idr, discount_idr, referral_code, plan_code, checkout_url')
      .eq('invitation_id', invitationId)
      .eq('payment_status', 'pending')
      .not('checkout_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return
        const row = data as {
          id: string
          amount_idr: number
          discount_idr: number | null
          referral_code: string | null
          plan_code: PaidPlanCode
        }
        setPendingOrder({
          id: row.id,
          amount_idr: row.amount_idr,
          discount_idr: row.discount_idr ?? 0,
          referral_code: row.referral_code ?? null,
          plan_code: row.plan_code,
        })
        setSelected(row.plan_code)
      })
    return () => {
      active = false
    }
  }, [invitationId])

  // Catatan pesanan: sertakan daftar fitur premium agar admin tahu yang dipakai
  const buildNote = () => {
    const parts = [note.trim()]
    if (usedFeatures.length > 0) {
      parts.push(`Fitur dipakai: ${usedFeatures.map((u) => `${u.label} (${u.required})`).join(', ')}`)
    }
    return parts.filter(Boolean).join('\n') || null
  }

  const planObj = PAID_PLAN_LIST.find((p) => p.code === selected)!
  const referralActive = referral?.valid ? referral : null
  const discount = referralActive?.discount_idr ?? 0
  const total = referralActive?.final_idr ?? planObj.priceIdr

  // QR inline (jika Fintar mengembalikan qr_string)
  useEffect(() => {
    if (!qrString) {
      setQrDataUrl(null)
      return
    }
    QRCode.toDataURL(qrString, { width: 260, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null))
  }, [qrString])

  // Hitung ulang potongan saat paket berubah (kode yang sudah diterapkan tetap dipakai)
  useEffect(() => {
    if (!referral?.valid || !referral.code) return
    let active = true
    supabase
      .rpc('preview_referral', { p_plan_code: selected, p_code: referral.code })
      .then(({ data, error: err }) => {
        if (!active) return
        const res = data as ReferralPreview | null
        if (err || !res?.valid) {
          setReferral(null)
          setReferralError(res?.message || 'Kode referral tidak berlaku untuk paket ini')
          return
        }
        setReferral(res)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

  // Polling status pembayaran saat menunggu
  useEffect(() => {
    if (step !== 'pay' || !createdOrder || receipt) return
    const timer = setInterval(async () => {
      const { data } = await supabase
        .from('orders')
        .select('payment_status')
        .eq('id', createdOrder.id)
        .maybeSingle()
      if (data?.payment_status === 'paid') {
        clearInterval(timer)
        setReceipt({
          orderId: createdOrder.id,
          planName: getPlan(createdOrder.plan_code).name,
          amount: createdOrder.amount_idr,
          discount: createdOrder.discount_idr,
          referralCode: createdOrder.referral_code,
          invitationId,
          invitationTitle,
        })
        onPaid?.(createdOrder.plan_code)
      }
    }, 4000)
    return () => clearInterval(timer)
  }, [step, createdOrder, receipt, invitationId, invitationTitle, onPaid])

  async function applyReferral() {
    const code = referralInput.trim().toUpperCase()
    if (!code) return
    setCheckingReferral(true)
    setReferralError(null)
    const { data, error: err } = await supabase.rpc('preview_referral', {
      p_plan_code: selected,
      p_code: code,
    })
    setCheckingReferral(false)
    const res = data as ReferralPreview | null
    if (err || !res?.valid) {
      setReferral(null)
      setReferralError(res?.message || 'Kode referral tidak valid atau sudah kedaluwarsa')
      return
    }
    setReferral(res)
  }

  function removeReferral() {
    setReferral(null)
    setReferralInput('')
    setReferralError(null)
  }

  async function createOrderRow(): Promise<CreatedOrder> {
    const { data, error: err } = await supabase.rpc('create_plan_order', {
      p_invitation_id: invitationId,
      p_plan_code: selected,
      p_service_mode: 'self_service',
      p_customer_note: buildNote(),
      p_referral_code: referralActive?.code ?? null,
    })
    if (err) throw new Error(err.message)
    const row = data as {
      id: string
      amount_idr: number
      discount_idr: number
      referral_code: string | null
      plan_code: PaidPlanCode
    }
    const order: CreatedOrder = {
      id: row.id,
      amount_idr: row.amount_idr,
      discount_idr: row.discount_idr ?? 0,
      referral_code: row.referral_code ?? null,
      plan_code: row.plan_code,
    }
    setCreatedOrder(order)
    return order
  }

  async function requestFintarPayment(order: CreatedOrder) {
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
      body: JSON.stringify({ orderId: order.id, paymentMethod: 'qris' }),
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
          'Pembayaran otomatis QRIS belum aktif. Silakan konfirmasi via WhatsApp Admin di bawah.',
      )
      return
    }

    if (!res.ok || (!json.checkoutUrl && !json.qrString)) {
      throw new Error(json.error || json.message || `Gagal membuka halaman pembayaran (HTTP ${res.status})`)
    }

    if (json.qrString) setQrString(json.qrString)
    if (json.checkoutUrl && isAllowedFintarUrl(json.checkoutUrl)) {
      setCheckoutUrl(json.checkoutUrl)
      window.location.assign(json.checkoutUrl)
    } else if (json.checkoutUrl) {
      throw new Error('URL halaman pembayaran tidak berasal dari domain resmi Fintar.')
    }
  }

  async function handleConfirm() {
    setSubmitting(true)
    setError(null)
    setFallbackNotice(null)
    try {
      const order = await createOrderRow()
      if (method === 'manual') {
        setStep('manual')
        return
      }
      setStep('pay')
      await requestFintarPayment(order)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pembayaran')
    } finally {
      setSubmitting(false)
    }
  }

  async function retryPayment() {
    if (!createdOrder) return
    setSubmitting(true)
    setError(null)
    try {
      await requestFintarPayment(createdOrder)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pembayaran')
    } finally {
      setSubmitting(false)
    }
  }

  // Lanjutkan pembayaran order pending yang sudah ada (tanpa membuat order baru)
  async function resumePayment() {
    if (!pendingOrder) return
    setSubmitting(true)
    setError(null)
    setFallbackNotice(null)
    try {
      setCreatedOrder(pendingOrder)
      setStep('pay')
      await requestFintarPayment(pendingOrder)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pembayaran')
    } finally {
      setSubmitting(false)
    }
  }

  const canResume = !!pendingOrder && method === 'qris' && pendingOrder.plan_code === selected && !referralActive

  function backToForm() {
    setStep('form')
    setCreatedOrder(null)
    setCheckoutUrl(null)
    setQrString(null)
    setError(null)
    setFallbackNotice(null)
  }

  const orderTotal = createdOrder?.amount_idr ?? total
  const waText = encodeURIComponent(
    `Halo Admin SAISFI, saya ingin aktivasi paket *${planObj.name}* (${formatRupiah(orderTotal)}) untuk undangan:\n\u2022 Judul: ${invitationTitle}\n\u2022 Slug: /${invitationSlug}\n\u2022 ID Order: ${createdOrder?.id ?? '-'}${createdOrder?.referral_code ? `\n\u2022 Kode Referral: ${createdOrder.referral_code}` : ''}${note ? `\n\u2022 Catatan: ${note}` : ''}`,
  )

  // ===== LAYAR TERIMA KASIH SETELAH BAYAR =====
  if (receipt) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1F3A]/60 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm">
          <PaymentSuccessCard receipt={receipt} onContinue={onClose} />
        </div>
      </div>
    )
  }

  const title = step === 'form' ? 'Pembayaran' : step === 'pay' ? 'Selesaikan Pembayaran' : 'Pesanan Dibuat'

  return (
    <Modal onClose={onClose} ariaLabelledBy="upgrade-modal-title" maxWidthClass="max-w-md">
      <div className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]">
        {/* Header ala referensi: < Judul X */}
        <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-3">
          {step === 'form' ? (
            <span className="h-11 w-11" />
          ) : (
            <button
              type="button"
              onClick={backToForm}
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#1E7AD2] hover:bg-[#EEF5FD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]"
              aria-label="Kembali"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <h2 id="upgrade-modal-title" className="text-base font-bold text-[#111315]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#1E7AD2] hover:bg-[#EEF5FD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {/* ================= STEP 1: FORM CHECKOUT ================= */}
          {step === 'form' && (
            <div className="space-y-5">
              <p className="rounded-2xl bg-[#F6F8FB] px-3.5 py-2.5 text-[11px] text-neutral-600">
                Undangan: <strong className="text-[#111315]">{invitationTitle}</strong>
                <span className="font-mono"> /{invitationSlug}</span>
              </p>

              {/* Fitur premium yang dipakai di undangan */}
              {usedFeatures.length > 0 && (
                <section>
                  <p className="mb-2 text-xs font-bold text-[#111315]">Fitur Premium yang Kamu Pakai</p>
                  <ul className="space-y-1.5">
                    {usedFeatures.map((u) => {
                      const ok = planCovers(selected, u.required)
                      return (
                        <li
                          key={u.label}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#F6F8FB] px-3 py-2 text-[11px]"
                        >
                          <span className="min-w-0 flex-1 font-medium text-neutral-800">{u.label}</span>
                          <PlanBadge required={u.required} />
                          <span className={ok ? 'text-emerald-600' : 'text-rose-500'}>
                            {ok ? <Check size={14} /> : <X size={14} />}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  {usedFeatures.some((u) => !planCovers(selected, u.required)) && (
                    <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-600">
                      Paket {planObj.name} belum mencakup fitur bertanda silang, fitur itu tidak aktif di undangan publik. Pilih paket yang lebih tinggi untuk mengaktifkannya.
                    </p>
                  )}
                </section>
              )}

              {/* Pilih paket */}
              <section>
                <p className="mb-2 text-xs font-bold text-[#111315]">Pilih Paket</p>
                <div className="space-y-2">
                  {PAID_PLAN_LIST.map((p) => {
                    const active = selected === p.code
                    const isCurrent = currentPlan === p.code
                    return (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setSelected(p.code as PaidPlanCode)}
                        className={`flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                          active
                            ? 'border-[#1E7AD2] bg-[#F4F9FF]'
                            : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <Radio active={active} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-[#111315]">{p.name}</span>
                            {p.popular && (
                              <span className="rounded-full bg-[#D9F95F] px-2 py-0.5 text-[9px] font-bold text-[#111315]">
                                Terlaris
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                                Aktif
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-neutral-500">{p.tagline}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          {active && discount > 0 ? (
                            <>
                              <p className="text-[10px] text-neutral-400 line-through">{p.priceLabel}</p>
                              <p className="text-sm font-extrabold text-[#1E7AD2]">{formatRupiah(total)}</p>
                            </>
                          ) : (
                            <p className="text-sm font-extrabold text-[#111315]">{p.priceLabel}</p>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
                <ul className="mt-2.5 grid grid-cols-1 gap-1 rounded-2xl bg-[#F6F8FB] p-3 text-[11px] text-neutral-700">
                  {planObj.features
                    .filter((f) => f.included)
                    .slice(0, 4)
                    .map((f) => (
                      <li key={f.label} className="flex items-start gap-1.5">
                        <Check size={12} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span>{f.label}</span>
                      </li>
                    ))}
                </ul>
              </section>

              {/* Kode referral */}
              <section>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#111315]">
                  <Ticket size={13} className="text-[#1E7AD2]" /> Kode Referral
                  <span className="font-normal text-neutral-400">(opsional)</span>
                </p>
                {referralActive ? (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#9BC81C] bg-[#F3FDD0] px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#111315]">
                        <ShieldCheck size={14} className="text-emerald-600" />
                        <span className="font-mono tracking-wide">{referralActive.code}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#3D5200]">
                        Hemat <strong>{formatRupiah(discount)}</strong> untuk paket {planObj.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={removeReferral}
                      className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 shadow-xs hover:bg-rose-50"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={referralInput}
                        onChange={(e) => {
                          setReferralInput(e.target.value.toUpperCase())
                          setReferralError(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            applyReferral()
                          }
                        }}
                        maxLength={24}
                        placeholder="Masukkan kode, mis. HEMAT20"
                        className="min-w-0 flex-1 rounded-full border-2 border-neutral-200 px-4 py-2.5 font-mono text-xs tracking-wide uppercase placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-[#1E7AD2] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!referralInput.trim() || checkingReferral}
                        onClick={applyReferral}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1E7AD2] disabled:opacity-40"
                      >
                        {checkingReferral ? <Loader2 size={13} className="animate-spin" /> : null}
                        Terapkan
                      </button>
                    </div>
                    {referralError && <p className="mt-1.5 px-1 text-[11px] text-rose-600">{referralError}</p>}
                  </>
                )}
              </section>

              {/* Metode pembayaran */}
              <section>
                <p className="mb-2 text-xs font-bold text-[#111315]">Metode Pembayaran</p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setMethod('qris')}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                      method === 'qris'
                        ? 'border-[#1E7AD2] bg-white ring-4 ring-[#1E7AD2]/10'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF5FD] text-[#1E7AD2]">
                      <QrCode size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#111315]">QRIS (via Fintar)</span>
                      <span className="block truncate text-[11px] text-neutral-500">
                        GoPay, OVO, DANA, ShopeePay &amp; m-banking
                      </span>
                    </span>
                    <Radio active={method === 'qris'} />
                  </button>

                  {method === 'qris' && (
                    <div className="rounded-2xl bg-[#DCEBFA] p-3.5">
                      <p className="text-[11px] font-bold text-[#0F4C8A]">Cara membayar</p>
                      <ol className="mt-1.5 space-y-1 text-[11px] leading-snug text-[#1D4E89]">
                        <li>1. Tekan tombol bayar di bawah, Anda diarahkan ke halaman Fintar.</li>
                        <li>2. Scan kode QRIS dengan e-wallet atau m-banking apa pun.</li>
                        <li>3. Paket aktif otomatis dalam hitungan detik setelah lunas.</li>
                      </ol>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setMethod('manual')}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                      method === 'manual'
                        ? 'border-[#1E7AD2] bg-white ring-4 ring-[#1E7AD2]/10'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3FDD0] text-emerald-700">
                      <MessageCircle size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#111315]">Konfirmasi via WhatsApp</span>
                      <span className="block truncate text-[11px] text-neutral-500">
                        Diaktifkan manual oleh Admin SAISFI
                      </span>
                    </span>
                    <Radio active={method === 'manual'} />
                  </button>
                </div>
              </section>

              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#111315]">
                  Catatan <span className="font-normal text-neutral-400">(opsional)</span>
                </span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="mis. Mohon bantu setting musik & foto"
                  className="w-full rounded-full border-2 border-neutral-200 px-4 py-2.5 text-xs focus:border-[#1E7AD2] focus:outline-none"
                />
              </label>

              {error && <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">{error}</p>}

              {/* Ringkasan */}
              <section className="border-t border-dashed border-neutral-200 pt-4">
                <div className="space-y-1.5 text-xs text-neutral-600">
                  <div className="flex items-center justify-between">
                    <span>Paket {planObj.name}</span>
                    <span className="tabular-nums">{planObj.priceLabel}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex items-center justify-between font-semibold text-emerald-700">
                      <span>Diskon referral ({referralActive?.code})</span>
                      <span className="tabular-nums">- {formatRupiah(discount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>Biaya layanan</span>
                    <span className="font-semibold text-emerald-700">Gratis</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-base font-bold text-[#111315]">Total</span>
                  <span className="text-xl font-extrabold tabular-nums text-[#111315]">{formatRupiah(total)}</span>
                </div>
              </section>

              <button
                type="button"
                disabled={submitting}
                onClick={canResume ? resumePayment : handleConfirm}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] py-3.5 text-sm font-bold text-[#111315] shadow-md transition hover:brightness-95 disabled:opacity-60"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {method === 'qris'
                  ? canResume
                    ? `Lanjutkan Pembayaran ${formatRupiah(pendingOrder!.amount_idr)}`
                    : `Konfirmasi & Bayar ${formatRupiah(total)}`
                  : 'Buat Pesanan & Hubungi Admin'}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-center text-[10px] text-neutral-400">
                <Lock size={11} /> Pembayaran aman &amp; terenkripsi. Harga final dihitung server.
              </p>
            </div>
          )}

          {/* ================= STEP 2: MENUNGGU PEMBAYARAN QRIS ================= */}
          {step === 'pay' && createdOrder && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-[#DCEBFA] p-4">
                <p className="text-[11px] font-bold text-[#0F4C8A]">Ringkasan pesanan</p>
                <div className="mt-2.5 rounded-2xl bg-white p-3.5 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-neutral-500">No. Pesanan</span>
                    <span className="font-mono font-semibold">INV-{createdOrder.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-neutral-500">Paket</span>
                    <span className="font-semibold">{getPlan(createdOrder.plan_code).name}</span>
                  </div>
                  {createdOrder.discount_idr > 0 && (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-neutral-500">Diskon ({createdOrder.referral_code})</span>
                      <span className="font-semibold text-emerald-700">
                        - {formatRupiah(createdOrder.discount_idr)}
                      </span>
                    </div>
                  )}
                  <div className="mt-1.5 flex items-center justify-between border-t border-dashed border-neutral-200 pt-2.5">
                    <span className="font-bold">Total Pembayaran</span>
                    <span className="text-base font-extrabold text-[#1E7AD2]">
                      {formatRupiah(createdOrder.amount_idr)}
                    </span>
                  </div>
                </div>
              </div>

              {qrDataUrl && (
                <div className="flex flex-col items-center rounded-3xl border border-neutral-200 p-4 text-center">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#111315]">
                    <QrCode size={14} className="text-[#1E7AD2]" /> Scan QRIS untuk Membayar
                  </p>
                  <img src={qrDataUrl} alt="QRIS Pembayaran" className="mt-3 h-52 w-52 rounded-xl" />
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                  <p className="font-semibold">Pembayaran belum bisa dibuka</p>
                  <p className="mt-0.5 break-words">{error}</p>
                </div>
              )}
              {fallbackNotice && (
                <p className="rounded-2xl border border-[#E4F58E] bg-[#F9FFD9] p-3.5 text-[11px] text-[#3D5200]">
                  {fallbackNotice}
                </p>
              )}

              {submitting ? (
                <div className="flex items-center justify-center gap-2 rounded-full bg-[#F6F8FB] py-3.5 text-xs font-semibold text-neutral-600">
                  <Loader2 size={15} className="animate-spin text-[#1E7AD2]" /> Menyiapkan halaman pembayaran…
                </div>
              ) : checkoutUrl && isAllowedFintarUrl(checkoutUrl) ? (
                <a
                  href={checkoutUrl}
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] py-3.5 text-sm font-bold text-[#111315] shadow-md hover:brightness-95"
                >
                  <ExternalLink size={15} /> Buka Halaman Pembayaran
                </a>
              ) : (
                <button
                  type="button"
                  onClick={retryPayment}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] py-3.5 text-sm font-bold text-[#111315] shadow-md hover:brightness-95"
                >
                  Coba Buka Pembayaran Lagi
                </button>
              )}

              {!error && (
                <p className="flex items-center justify-center gap-2 text-[11px] text-neutral-500">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#9BC81C] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#9BC81C]" />
                  </span>
                  Menunggu pembayaran, halaman ini otomatis terbarui
                </p>
              )}

              <a
                href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-[#1E7AD2]"
              >
                <MessageCircle size={14} /> Butuh bantuan? Hubungi Admin
              </a>
            </div>
          )}

          {/* ================= STEP 3: KONFIRMASI MANUAL WA ================= */}
          {step === 'manual' && createdOrder && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-[#F3FDD0] p-5 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315]">
                  <Check size={28} strokeWidth={3} />
                </span>
                <p className="mt-3 text-base font-extrabold text-[#111315]">Pesanan Berhasil Dibuat!</p>
                <p className="mt-1 text-xs text-[#3D5200]">
                  Kirim konfirmasi ke Admin via WhatsApp agar paket segera diaktifkan.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F8FB] p-3.5 text-xs">
                <div className="flex items-center justify-between py-1">
                  <span className="text-neutral-500">No. Pesanan</span>
                  <span className="font-mono font-semibold">INV-{createdOrder.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-neutral-500">Paket</span>
                  <span className="font-semibold">{getPlan(createdOrder.plan_code).name}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-dashed border-neutral-200 pt-2.5">
                  <span className="font-bold">Total</span>
                  <span className="text-base font-extrabold">{formatRupiah(createdOrder.amount_idr)}</span>
                </div>
              </div>

              <a
                href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] py-3.5 text-sm font-bold text-[#111315] shadow-md hover:brightness-95"
              >
                <MessageCircle size={16} /> Konfirmasi via WhatsApp Admin
              </a>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full border-2 border-neutral-200 py-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
