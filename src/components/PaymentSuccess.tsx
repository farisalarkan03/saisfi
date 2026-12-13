import { Link } from 'react-router-dom'
import { Check, Copy, Home, Share2, Users } from 'lucide-react'
import { useState } from 'react'
import { getPublicOrigin } from '@/lib/domains'
import { formatRupiah } from '@/lib/plans'
import Modal from '@/components/ui/Modal'

export interface PaymentReceipt {
  orderId: string
  planName: string
  amount: number
  discount?: number
  referralCode?: string | null
  invitationId?: string
  invitationTitle?: string
}

/** Kartu "Pembayaran Berhasil" bergaya order confirmed: latar biru, ceklis putih, aksen lime */
export function PaymentSuccessCard({
  receipt,
  onContinue,
  onHome,
}: {
  receipt: PaymentReceipt
  onContinue: () => void
  onHome?: () => void
}) {
  const [copied, setCopied] = useState(false)
  const shortId = `INV-${receipt.orderId.slice(0, 8).toUpperCase()}`

  async function handleShare() {
    const publicOrigin = getPublicOrigin()
    const text = `Alhamdulillah, undangan digital pernikahan kami${receipt.invitationTitle ? ` (${receipt.invitationTitle})` : ''} kini aktif dengan paket ${receipt.planName} di SAISFI \u2728`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'SAISFI', text, url: publicOrigin })
        return
      }
      await navigator.clipboard.writeText(`${text} ${publicOrigin}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // dibatalkan pengguna
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-b from-[#1E7AD2] to-[#3DA2EC] px-6 pt-5 pb-7 text-center text-white shadow-2xl">
      {/* Dekorasi bulatan lime ala landing page */}
      <span className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-[#D9F95F]/25" />
      <span className="pointer-events-none absolute top-40 -left-12 h-28 w-28 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute right-8 bottom-24 h-3 w-3 rounded-full bg-[#D9F95F]" />
      <span className="pointer-events-none absolute top-24 left-10 h-2 w-2 rounded-full bg-[#D9F95F]" />

      <div className="relative flex items-center justify-between">
        <button
          type="button"
          onClick={onHome ?? onContinue}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label="Kembali"
        >
          <Home size={16} />
        </button>
        <span className="rounded-full bg-[#D9F95F] px-3 py-1 text-[10px] font-bold tracking-wide text-[#111315] uppercase">
          Lunas
        </span>
      </div>

      <div className="relative mx-auto mt-6 flex h-28 w-28 items-center justify-center rounded-full bg-white shadow-xl ring-8 ring-white/20">
        <Check size={56} strokeWidth={3.2} className="text-[#1E7AD2]" />
      </div>

      <h2 className="relative mt-6 text-2xl font-extrabold tracking-tight">Pembayaran Berhasil!</h2>
      <p className="relative mx-auto mt-2 max-w-xs text-xs leading-relaxed text-white/90">
        Terima kasih telah mempercayai <strong>SAISFI</strong> untuk hari bahagia Anda. Paket{' '}
        <strong>{receipt.planName}</strong> kini aktif
        {receipt.invitationTitle ? <> pada undangan <strong>{receipt.invitationTitle}</strong></> : null}.
        Semoga acara Anda berjalan lancar dan penuh berkah.
      </p>

      {/* Ringkasan struk */}
      <div className="relative mx-auto mt-5 max-w-xs rounded-2xl bg-white/15 p-4 text-left text-xs backdrop-blur-sm">
        <div className="flex items-center justify-between py-1">
          <span className="text-white/75">No. Pesanan</span>
          <span className="font-mono font-semibold">{shortId}</span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="text-white/75">Paket</span>
          <span className="font-semibold">{receipt.planName}</span>
        </div>
        {receipt.discount ? (
          <div className="flex items-center justify-between py-1">
            <span className="text-white/75">
              Diskon{receipt.referralCode ? ` (${receipt.referralCode})` : ''}
            </span>
            <span className="font-semibold text-[#D9F95F]">- {formatRupiah(receipt.discount)}</span>
          </div>
        ) : null}
        <div className="mt-2 flex items-center justify-between border-t border-white/25 pt-2.5">
          <span className="font-semibold">Total Dibayar</span>
          <span className="text-base font-extrabold">{formatRupiah(receipt.amount)}</span>
        </div>
      </div>

      <p className="relative mx-auto mt-4 max-w-xs text-[11px] leading-relaxed text-white/80">
        Anda bisa langsung <strong>mempublikasikan undangan</strong> dan mulai menyebarkannya ke tamu lewat WhatsApp.
      </p>

      <div className="relative mx-auto mt-5 flex max-w-xs flex-col gap-2.5">
        <button
          type="button"
          onClick={onContinue}
          className="rounded-full bg-[#D9F95F] py-3 text-sm font-bold text-[#111315] shadow-md transition hover:brightness-95"
        >
          Lanjut Edit &amp; Publikasikan
        </button>
        {receipt.invitationId ? (
          <Link
            to={`/admin/invitation/${receipt.invitationId}/guests`}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-white/80 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            <Users size={15} /> Kelola Daftar Tamu
          </Link>
        ) : null}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-white/90 hover:text-white"
        >
          {copied ? <Copy size={13} /> : <Share2 size={13} />}
          {copied ? 'Tersalin ke clipboard' : 'Bagikan kabar baik'}
        </button>
      </div>
    </div>
  )
}

/** Overlay modal pembungkus kartu terima kasih (dipakai setelah kembali dari Fintar) */
export default function PaymentSuccessModal({
  receipt,
  onClose,
}: {
  receipt: PaymentReceipt
  onClose: () => void
}) {
  return (
    <Modal onClose={onClose} ariaLabel="Pembayaran Berhasil" maxWidthClass="max-w-sm" overlayClassName="bg-[#0B1F3A]/60">
      <PaymentSuccessCard receipt={receipt} onContinue={onClose} />
    </Modal>
  )
}
