import { OrnamentDivider } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getPlan } from '@/lib/plans'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'
import { ListField } from './fields/ListField'

export default function Story({ props }: { props: PropsOf<'story'> }) {
  return (
    <section className="px-6 py-12">
      <div className="text-center">
        <p className="text-xs tracking-[0.25em] uppercase opacity-70">Perjalanan</p>
        <h2 className="inv-heading mt-2 text-3xl font-semibold">Kisah Cinta</h2>
        <OrnamentDivider />
      </div>

      {props.items.length === 0 ? (
        <p className="mt-6 text-center text-xs opacity-60">Belum ada cerita yang ditambahkan.</p>
      ) : (
        <div
          className="mt-6 space-y-5 border-l-2 pl-5"
          style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 35%, transparent)' }}
        >
          {props.items.map((item, idx) => (
            <div key={idx} className="relative">
              <span
                className="absolute top-4 -left-[27px] h-3 w-3 rounded-full"
                style={{ backgroundColor: 'var(--c-primary)' }}
              />
              <div
                className="inv-surface p-4 shadow-xs"
                style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)' }}
              >
                {item.date && (
                  <p className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--c-primary)' }}>
                    {item.date}
                  </p>
                )}
                <h3 className="inv-heading mt-1 text-xl font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed opacity-80">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function StoryEditor({
  props,
  onChange,
}: {
  props: PropsOf<'story'>
  onChange: (patch: Partial<PropsOf<'story'>>) => void
}) {
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const unlocked = getPlan(planCode).loveStory

  return (
    <div className="space-y-4">
      {!unlocked && <PlanLockBanner required="gold" featureName="Love Story (Kisah Cinta)" />}
      <ListField
        label="Tahapan Kisah Cinta"
        items={props.items}
        onChange={(items) => onChange({ items })}
        addLabel="Tambah Momen"
        createItem={() => ({ date: '2024', title: 'Pertama Bertemu', text: 'Ceritakan momen singkat di sini.' })}
        renderItem={(item, _idx, update) => (
          <div className="space-y-2">
            <TextField label="Tanggal / Tahun" value={item.date} onChange={(date) => update({ date })} />
            <TextField label="Judul" value={item.title} onChange={(title) => update({ title })} />
            <TextAreaField label="Cerita" value={item.text} onChange={(text) => update({ text })} rows={3} />
          </div>
        )}
      />
    </div>
  )
}
