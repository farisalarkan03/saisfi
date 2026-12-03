import { OrnamentDivider } from '@/components/InvitationContext'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'

export default function Quote({ props }: { props: PropsOf<'quote'> }) {
  return (
    <section className="px-6 py-14 text-center">
      <OrnamentDivider />

      {props.greeting && (
        <h3 className="mt-3 text-base font-semibold italic leading-relaxed" style={{ color: 'var(--c-primary)' }}>
          {props.greeting}
        </h3>
      )}

      {props.intro && (
        <p className="mt-3 text-sm leading-relaxed opacity-85">{props.intro}</p>
      )}

      {props.arabicText && (
        <p className="inv-arabic mt-6 text-2xl leading-loose" style={{ color: 'var(--c-text)' }}>
          {props.arabicText}
        </p>
      )}

      <p className="mt-4 text-sm leading-relaxed italic opacity-90">&ldquo;{props.text}&rdquo;</p>

      {props.source && (
        <p className="inv-sc mt-3 text-[11px]" style={{ color: 'var(--c-primary)' }}>
          {props.source}
        </p>
      )}
    </section>
  )
}

export function QuoteEditor({
  props,
  onChange,
}: {
  props: PropsOf<'quote'>
  onChange: (patch: Partial<PropsOf<'quote'>>) => void
}) {
  return (
    <div className="space-y-4">
      <TextField
        label="Salam Pembuka"
        value={props.greeting ?? ''}
        onChange={(greeting) => onChange({ greeting })}
        placeholder="Assalamu'alaikum Warahmatullahi Wabarakatuh"
      />
      <TextAreaField
        label="Pengantar (opsional)"
        value={props.intro ?? ''}
        onChange={(intro) => onChange({ intro })}
        rows={2}
      />
      <TextAreaField
        label="Teks Arab / Ayat (opsional)"
        value={props.arabicText ?? ''}
        onChange={(arabicText) => onChange({ arabicText })}
        rows={3}
        hint="Ditampilkan rata kanan dengan font Arab Amiri."
      />
      <TextAreaField
        label="Arti / Teks Kutipan"
        value={props.text}
        onChange={(text) => onChange({ text })}
        rows={4}
      />
      <TextField
        label="Sumber (opsional)"
        value={props.source}
        onChange={(source) => onChange({ source })}
        placeholder="contoh: QS. Ar-Rum: 21"
      />
    </div>
  )
}
