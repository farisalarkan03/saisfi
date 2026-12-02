import { useState } from 'react'
import { Check, Copy, Gift as GiftIcon } from 'lucide-react'
import { OrnamentDivider } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getPlan } from '@/lib/plans'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'
import { ImageField } from './fields/ImageField'
import { ListField } from './fields/ListField'

export default function Gift({ props }: { props: PropsOf<'gift'> }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // Abaikan bila clipboard ditolak browser
    }
  }

  return (
    <section className="px-6 py-12 text-center">
      <p className="text-xs tracking-[0.25em] uppercase opacity-70">Tanda Kasih</p>
      <h2 className="inv-heading mt-2 text-3xl font-semibold">Amplop Digital</h2>
      <OrnamentDivider />

      {props.intro && <p className="mt-3 text-xs leading-relaxed opacity-85">{props.intro}</p>}

      <div className="mt-6 space-y-3">
        {props.accounts.map((acc, idx) => {
          const key = `acc-${idx}`
          const copied = copiedKey === key
          return (
            <div
              key={key}
              className="inv-surface flex flex-col items-center gap-2 p-5 shadow-xs"
              style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)' }}
            >
              <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--c-primary)' }}>
                {acc.bank}
              </span>
              <p className="text-lg font-semibold tracking-wide tabular-nums">{acc.number}</p>
              <p className="text-xs opacity-75">a.n. {acc.holder}</p>
              <button
                type="button"
                onClick={() => copyText(key, acc.number)}
                className="inv-btn-outline mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Nomor Disalin' : 'Salin Nomor'}
              </button>
            </div>
          )
        })}

        {props.qrisUrl && (
          <div
            className="inv-surface flex flex-col items-center gap-3 p-5 shadow-xs"
            style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)' }}
          >
            <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--c-primary)' }}>
              QRIS
            </span>
            <img src={props.qrisUrl} alt="Kode QRIS" className="max-h-60 rounded-lg object-contain" />
          </div>
        )}

        {props.address && (
          <div
            className="inv-surface flex flex-col items-center gap-2 p-5 shadow-xs"
            style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)' }}
          >
            <GiftIcon size={18} style={{ color: 'var(--c-primary)' }} />
            <p className="text-xs font-semibold uppercase opacity-75">Alamat Kirim Kado</p>
            <p className="text-xs leading-relaxed opacity-85">{props.address}</p>
            <button
              type="button"
              onClick={() => copyText('addr', props.address)}
              className="inv-btn-outline mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
            >
              {copiedKey === 'addr' ? <Check size={13} /> : <Copy size={13} />}
              {copiedKey === 'addr' ? 'Alamat Disalin' : 'Salin Alamat'}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export function GiftEditor({
  props,
  onChange,
}: {
  props: PropsOf<'gift'>
  onChange: (patch: Partial<PropsOf<'gift'>>) => void
}) {
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const canGiftAccount = getPlan(planCode).giftAccount

  return (
    <div className="space-y-4">
      <TextAreaField label="Pengantar" value={props.intro} onChange={(intro) => onChange({ intro })} rows={3} />
      {!canGiftAccount && <PlanLockBanner required="gold" featureName="Rekening Titip Hadiah & QRIS" />}
      <ListField
        label="Rekening Bank / E-Wallet (Gold+)"
        items={props.accounts}
        onChange={(accounts) => onChange({ accounts })}
        addLabel="Tambah Rekening"
        createItem={() => ({ bank: 'BCA', number: '', holder: '' })}
        renderItem={(acc, _idx, update) => (
          <div className="space-y-2">
            <TextField label="Bank / E-Wallet" value={acc.bank} onChange={(bank) => update({ bank })} />
            <TextField label="Nomor Rekening" value={acc.number} onChange={(number) => update({ number })} />
            <TextField label="Atas Nama" value={acc.holder} onChange={(holder) => update({ holder })} />
          </div>
        )}
      />
      <ImageField label="Gambar QRIS (opsional)" value={props.qrisUrl} onChange={(qrisUrl) => onChange({ qrisUrl })} />
      <TextAreaField
        label="Alamat Pengiriman Kado (opsional)"
        value={props.address}
        onChange={(address) => onChange({ address })}
        rows={2}
      />
    </div>
  )
}
