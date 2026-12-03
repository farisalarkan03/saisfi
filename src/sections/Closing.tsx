import { useInvitation } from '@/components/InvitationContext'
import { CornerIllustration } from '@/components/TemplateIllustrations'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'

export default function Closing({ props }: { props: PropsOf<'closing'> }) {
  const { coupleTitle } = useInvitation()

  return (
    <>
      <section className="relative flex min-h-[560px] flex-col items-center justify-center overflow-hidden px-7 pt-28 pb-28 text-center">
        <i
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 z-[2] border"
          style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 35%, transparent)' }}
        />
        <CornerIllustration position="tl" />
        <CornerIllustration position="br" />

        <div className="relative z-[3] max-w-sm">
          <p className="text-sm leading-relaxed opacity-85">{props.message}</p>

          {props.arabicDoa && (
            <p className="inv-arabic mt-5 text-2xl leading-loose" style={{ color: 'var(--c-primary)' }}>
              {props.arabicDoa}
            </p>
          )}

          {props.closingGreeting && (
            <p className="mt-3 text-sm italic opacity-85">{props.closingGreeting}</p>
          )}

          {props.signature && <p className="inv-sc mt-8 text-[11px] opacity-75">{props.signature}</p>}

          <p className="inv-heading mt-2 text-4xl" style={{ color: 'var(--c-primary)' }}>
            {coupleTitle}
          </p>

          {props.familyNote && <p className="mt-1 text-sm italic opacity-75">{props.familyNote}</p>}
        </div>
      </section>

      <footer
        className="inv-sc py-4 text-center text-[11px]"
        style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-on-primary, #ffffff)' }}
      >
        {coupleTitle}
      </footer>
    </>
  )
}

export function ClosingEditor({
  props,
  onChange,
}: {
  props: PropsOf<'closing'>
  onChange: (patch: Partial<PropsOf<'closing'>>) => void
}) {
  return (
    <div className="space-y-4">
      <TextAreaField
        label="Pesan Penutup"
        value={props.message}
        onChange={(message) => onChange({ message })}
        rows={3}
      />
      <TextAreaField
        label="Doa Arab (opsional)"
        value={props.arabicDoa ?? ''}
        onChange={(arabicDoa) => onChange({ arabicDoa })}
        rows={2}
      />
      <TextField
        label="Salam Penutup (opsional)"
        value={props.closingGreeting ?? ''}
        onChange={(closingGreeting) => onChange({ closingGreeting })}
      />
      <TextField
        label="Tanda Tangan"
        value={props.signature}
        onChange={(signature) => onChange({ signature })}
      />
      <TextField
        label="Catatan Keluarga (opsional)"
        value={props.familyNote ?? ''}
        onChange={(familyNote) => onChange({ familyNote })}
      />
    </div>
  )
}
