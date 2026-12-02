import { Instagram } from 'lucide-react'
import { OrnamentDivider } from '@/components/InvitationContext'
import type { PersonInfo, PropsOf } from '@/types/sections'
import { TextField } from './fields/Fields'
import { ImageField } from './fields/ImageField'

function PersonCard({ person, roleLabel }: { person: PersonInfo; roleLabel: string }) {
  const igHandle = person.instagram.replace(/^@/, '').trim()

  return (
    <div className="flex flex-col items-center py-2 text-center">
      {person.photoUrl && (
        <img
          src={person.photoUrl}
          alt={person.fullName}
          className="mb-4 h-28 w-28 rounded-full object-cover shadow-sm"
          style={{ border: '2px solid var(--c-primary)' }}
        />
      )}

      <p className="inv-sc text-[10px] opacity-65">{roleLabel}</p>
      <h3 className="inv-heading mt-1 text-4xl leading-snug" style={{ color: 'var(--c-primary)' }}>
        {person.fullName || person.nickname}
      </h3>
      {person.parents && <p className="mt-1.5 text-sm leading-relaxed opacity-85">{person.parents}</p>}

      {igHandle && (
        <a
          href={`https://instagram.com/${encodeURIComponent(igHandle)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100"
          style={{ color: 'var(--c-primary)' }}
        >
          <Instagram size={13} />@{igHandle}
        </a>
      )}
    </div>
  )
}

export default function Couple({ props }: { props: PropsOf<'couple'> }) {
  return (
    <section className="px-6 py-14 text-center" style={{ backgroundColor: 'var(--c-surface)' }}>
      <p className="inv-sc text-[11px] opacity-75">Calon Mempelai</p>
      <OrnamentDivider />

      <div className="mt-4 space-y-4">
        <PersonCard person={props.bride} roleLabel="Mempelai Wanita" />

        <div className="my-3 flex items-center justify-center gap-3 text-sm italic opacity-75">
          <span className="h-px w-14 opacity-40" style={{ backgroundColor: 'var(--c-primary)' }} />
          <span>dan</span>
          <span className="h-px w-14 opacity-40" style={{ backgroundColor: 'var(--c-primary)' }} />
        </div>

        <PersonCard person={props.groom} roleLabel="Mempelai Pria" />
      </div>
    </section>
  )
}

function PersonFields({
  title,
  person,
  onChange,
}: {
  title: string
  person: PersonInfo
  onChange: (next: PersonInfo) => void
}) {
  const patch = (p: Partial<PersonInfo>) => onChange({ ...person, ...p })
  return (
    <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
      <p className="text-xs font-semibold text-neutral-800">{title}</p>
      <TextField label="Nama Panggilan" value={person.nickname} onChange={(nickname) => patch({ nickname })} />
      <TextField label="Nama Lengkap" value={person.fullName} onChange={(fullName) => patch({ fullName })} />
      <TextField label="Keterangan Orang Tua" value={person.parents} onChange={(parents) => patch({ parents })} />
      <TextField
        label="Instagram (tanpa @)"
        value={person.instagram}
        onChange={(instagram) => patch({ instagram })}
        placeholder="contoh: budisantoso"
      />
      <ImageField label="Foto (opsional)" value={person.photoUrl} onChange={(photoUrl) => patch({ photoUrl })} />
    </div>
  )
}

export function CoupleEditor({
  props,
  onChange,
}: {
  props: PropsOf<'couple'>
  onChange: (patch: Partial<PropsOf<'couple'>>) => void
}) {
  return (
    <div className="space-y-4">
      <PersonFields
        title="Mempelai Wanita"
        person={props.bride}
        onChange={(bride) => onChange({ bride })}
      />
      <PersonFields
        title="Mempelai Pria"
        person={props.groom}
        onChange={(groom) => onChange({ groom })}
      />
    </div>
  )
}
