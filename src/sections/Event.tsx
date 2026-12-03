import { CalendarPlus, MapPin } from 'lucide-react'
import { nanoid } from 'nanoid'
import { OrnamentDivider, useInvitation } from '@/components/InvitationContext'
import { downloadEventIcs } from '@/lib/ics'
import { safeExternalUrl } from '@/lib/safeUrl'
import { styleOf } from '@/templates'
import type { EventItem, PropsOf } from '@/types/sections'
import { DateField, SelectField, TextAreaField, TextField, TimeField } from './fields/Fields'
import { ListField } from './fields/ListField'

function formatEventDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00+07:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d)
}

function EventCard({ ev, coupleTitle }: { ev: EventItem; coupleTitle: string }) {
  const safeMapsUrl = safeExternalUrl(ev.mapsUrl)
  return (
    <div
      className="inv-surface p-6 text-center shadow-xs"
      style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)' }}
    >
      <h3 className="inv-heading text-3xl" style={{ color: 'var(--c-primary)' }}>
        {ev.label}
      </h3>
      <p className="inv-sc mt-2 text-[11px]">{formatEventDate(ev.date)}</p>
      <p className="inv-sc mt-1 text-[11px]" style={{ color: 'var(--c-secondary)' }}>
        {ev.timeStart} {ev.tz} {ev.timeEnd ? `– ${ev.timeEnd} ${ev.tz}` : 's/d selesai'}
      </p>

      <div className="mt-4 space-y-1">
        <p className="text-sm font-semibold">{ev.venue}</p>
        <p className="text-sm italic leading-relaxed opacity-80">{ev.address}</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => downloadEventIcs(ev, coupleTitle)}
          className="inv-btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold tracking-widest uppercase"
        >
          <CalendarPlus size={13} />
          Simpan Kalender
        </button>
        {safeMapsUrl && (
          <a
            href={safeMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inv-btn inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold tracking-widest uppercase"
          >
            <MapPin size={13} />
            Lihat Lokasi
          </a>
        )}
      </div>
    </div>
  )
}

export default function Event({ props }: { props: PropsOf<'event'> }) {
  const { templateId, coupleTitle } = useInvitation()
  const variant = props.variant ?? styleOf(templateId).variants.event ?? 'cards'

  return (
    <section className="px-6 py-14">
      <div className="text-center">
        <OrnamentDivider />
        <h2 className="inv-heading mt-1 text-4xl" style={{ color: 'var(--c-primary)' }}>
          Rangkaian Acara
        </h2>
      </div>

      {variant === 'timeline' ? (
        <div
          className="mt-8 space-y-6 border-l-2 pl-5"
          style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 40%, transparent)' }}
        >
          {props.events.map((ev) => (
            <div key={ev.id} className="relative">
              <span
                className="absolute top-6 -left-[27px] h-3 w-3 rounded-full"
                style={{ backgroundColor: 'var(--c-primary)' }}
              />
              <EventCard ev={ev} coupleTitle={coupleTitle} />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {props.events.map((ev) => (
            <EventCard key={ev.id} ev={ev} coupleTitle={coupleTitle} />
          ))}
        </div>
      )}
    </section>
  )
}

export function EventEditor({
  props,
  onChange,
}: {
  props: PropsOf<'event'>
  onChange: (patch: Partial<PropsOf<'event'>>) => void
}) {
  return (
    <div className="space-y-4">
      <SelectField
        label="Varian Tampilan"
        value={props.variant}
        onChange={(variant) => onChange({ variant })}
        options={[
          { value: 'cards', label: 'Kartu' },
          { value: 'timeline', label: 'Timeline' },
        ]}
      />
      <ListField
        label="Daftar Acara"
        items={props.events}
        onChange={(events) => onChange({ events })}
        addLabel="Tambah Acara"
        createItem={() => ({
          id: nanoid(6),
          label: 'Acara Baru',
          date: '2027-01-01',
          timeStart: '09:00',
          timeEnd: '12:00',
          tz: 'WIB' as const,
          venue: 'Nama Tempat',
          address: 'Alamat lengkap',
          mapsUrl: '',
        })}
        renderItem={(ev, _idx, update) => (
          <div className="space-y-2.5">
            <TextField label="Nama Acara" value={ev.label} onChange={(label) => update({ label })} />
            <DateField label="Tanggal" value={ev.date} onChange={(date) => update({ date })} />
            <div className="grid grid-cols-3 gap-2">
              <TimeField label="Mulai" value={ev.timeStart} onChange={(timeStart) => update({ timeStart })} />
              <TimeField label="Selesai" value={ev.timeEnd} onChange={(timeEnd) => update({ timeEnd })} />
              <SelectField
                label="Zona"
                value={ev.tz}
                onChange={(tz) => update({ tz })}
                options={[
                  { value: 'WIB', label: 'WIB' },
                  { value: 'WITA', label: 'WITA' },
                  { value: 'WIT', label: 'WIT' },
                ]}
              />
            </div>
            <TextField label="Nama Tempat / Gedung" value={ev.venue} onChange={(venue) => update({ venue })} />
            <TextAreaField
              label="Alamat Lengkap"
              value={ev.address}
              onChange={(address) => update({ address })}
              rows={2}
            />
            <TextField
              label="Link Google Maps"
              type="url"
              value={ev.mapsUrl}
              onChange={(mapsUrl) => update({ mapsUrl })}
              placeholder="https://maps.google.com/..."
            />
          </div>
        )}
      />
    </div>
  )
}
