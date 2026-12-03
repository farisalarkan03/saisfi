import { MapPin, ExternalLink } from 'lucide-react'
import { OrnamentDivider } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getPlan } from '@/lib/plans'
import { safeExternalUrl } from '@/lib/safeUrl'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'

const GOOGLE_MAPS_EMBED_PREFIX = 'https://www.google.com/maps/embed'

export default function MapSection({ props }: { props: PropsOf<'map'> }) {
  const safeEmbed = props.embedUrl.startsWith(GOOGLE_MAPS_EMBED_PREFIX) ? props.embedUrl : ''
  const safeMapsUrl = safeExternalUrl(props.mapsUrl)

  return (
    <section className="px-6 py-12 text-center">
      <p className="text-xs tracking-[0.25em] uppercase opacity-70">Lokasi</p>
      <h2 className="inv-heading mt-2 text-3xl font-semibold">Peta Acara</h2>
      <OrnamentDivider />

      <div
        className="inv-surface mt-6 overflow-hidden p-5 shadow-xs"
        style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 20%, transparent)' }}
      >
        <MapPin size={22} className="mx-auto mb-2" style={{ color: 'var(--c-primary)' }} />
        <p className="text-base font-semibold">{props.venue}</p>
        <p className="mt-1 text-xs leading-relaxed opacity-80">{props.address}</p>

        {safeEmbed && (
          <div className="mt-4 overflow-hidden rounded-lg border border-black/10">
            <iframe
              src={safeEmbed}
              title={`Peta ${props.venue}`}
              className="h-56 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}

        {safeMapsUrl && (
          <a
            href={safeMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inv-btn mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium"
          >
            <ExternalLink size={14} />
            Buka Google Maps
          </a>
        )}
      </div>
    </section>
  )
}

export function MapEditor({
  props,
  onChange,
}: {
  props: PropsOf<'map'>
  onChange: (patch: Partial<PropsOf<'map'>>) => void
}) {
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const canEmbed = getPlan(planCode).embedMaps

  return (
    <div className="space-y-4">
      <TextField label="Nama Tempat" value={props.venue} onChange={(venue) => onChange({ venue })} />
      <TextAreaField
        label="Alamat Lengkap"
        value={props.address}
        onChange={(address) => onChange({ address })}
        rows={2}
      />
      <TextField
        label="Link Google Maps"
        type="url"
        value={props.mapsUrl}
        onChange={(mapsUrl) => onChange({ mapsUrl })}
        placeholder="https://maps.google.com/..."
      />
      {!canEmbed && <PlanLockBanner required="platinum" featureName="Embed Peta Google Maps Interaktif" />}
      <TextField
        label="URL Embed Google Maps (Platinum)"
        type="url"
        value={props.embedUrl}
        onChange={(embedUrl) => onChange({ embedUrl })}
        placeholder="https://www.google.com/maps/embed?pb=..."
        hint="Hanya URL yang diawali https://www.google.com/maps/embed yang akan ditampilkan."
      />
    </div>
  )
}
