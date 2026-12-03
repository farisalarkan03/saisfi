import { useEffect, useState } from 'react'
import { OrnamentDivider } from '@/components/InvitationContext'
import type { PropsOf } from '@/types/sections'
import { DateField, TextField } from './fields/Fields'

function calcRemaining(targetIso: string) {
  const target = new Date(targetIso).getTime()
  const diff = Number.isNaN(target) ? 0 : Math.max(0, target - Date.now())
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
  const minutes = Math.floor((diff / (1000 * 60)) % 60)
  const seconds = Math.floor((diff / 1000) % 60)
  return { days, hours, minutes, seconds }
}

export default function Countdown({ props }: { props: PropsOf<'countdown'> }) {
  const [time, setTime] = useState(() => calcRemaining(props.targetDate))

  useEffect(() => {
    setTime(calcRemaining(props.targetDate))
    const timer = setInterval(() => setTime(calcRemaining(props.targetDate)), 1000)
    return () => clearInterval(timer)
  }, [props.targetDate])

  const boxes = [
    { label: 'Hari', value: time.days },
    { label: 'Jam', value: time.hours },
    { label: 'Menit', value: time.minutes },
    { label: 'Detik', value: time.seconds },
  ]

  return (
    <section className="px-6 py-14 text-center" style={{ backgroundColor: 'var(--c-surface)' }}>
      {props.label && (
        <>
          <h2 className="inv-heading text-4xl" style={{ color: 'var(--c-primary)' }}>
            {props.label}
          </h2>
          <OrnamentDivider />
        </>
      )}

      <div className="mt-6 grid grid-cols-4 gap-2.5">
        {boxes.map((b) => (
          <div
            key={b.label}
            className="py-4"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--c-primary) 8%, var(--c-background))',
              border: '1px solid color-mix(in srgb, var(--c-primary) 30%, transparent)',
              borderRadius: 'var(--radius)',
            }}
          >
            <div className="text-3xl leading-none font-medium tabular-nums" style={{ color: 'var(--c-primary)' }}>
              {String(b.value).padStart(2, '0')}
            </div>
            <div className="inv-sc mt-1.5 text-[10px] opacity-75">{b.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CountdownEditor({
  props,
  onChange,
}: {
  props: PropsOf<'countdown'>
  onChange: (patch: Partial<PropsOf<'countdown'>>) => void
}) {
  return (
    <div className="space-y-4">
      <TextField label="Label" value={props.label} onChange={(label) => onChange({ label })} />
      <DateField
        label="Tanggal & Jam Target"
        mode="datetime"
        value={props.targetDate}
        onChange={(targetDate) => onChange({ targetDate })}
      />
    </div>
  )
}
