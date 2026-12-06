import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { CheckCircle2, QrCode } from 'lucide-react'

export default function QrPassCard({
  guestName,
  qrToken,
  checkedInAt,
}: {
  guestName: string
  qrToken: string
  checkedInAt?: string | null
}) {
  const [dataUrl, setDataUrl] = useState<string>('')

  useEffect(() => {
    QRCode.toDataURL(qrToken, { width: 220, margin: 2 }).then(setDataUrl).catch(() => setDataUrl(''))
  }, [qrToken])

  return (
    <section className="dash-keep px-6 py-8 text-center">
      <div
        className="inv-surface mx-auto max-w-xs p-5 shadow-xs"
        style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 25%, transparent)' }}
      >
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--c-primary)' }}>
          <QrCode size={14} /> E-Pass Check-in Tamu
        </div>
        <p className="mt-1 text-sm font-bold">{guestName}</p>
        <p className="mt-0.5 text-[11px] opacity-70">Tunjukkan QR ini di meja penerima tamu saat hadir.</p>

        {dataUrl && (
          <img
            src={dataUrl}
            alt={`QR Check-in ${guestName}`}
            className="mx-auto mt-3 h-40 w-40 rounded-lg border border-black/10 bg-white p-1.5"
          />
        )}

        <p className="mt-2 font-mono text-[11px] tracking-widest opacity-60">{qrToken.toUpperCase()}</p>

        {checkedInAt && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 size={12} /> Sudah Check-in
          </p>
        )}
      </div>
    </section>
  )
}
