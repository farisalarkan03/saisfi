import { ExternalLink, Radio, Video } from 'lucide-react'
import { OrnamentDivider } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getPlan } from '@/lib/plans'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { TextField } from './fields/Fields'

function toYouTubeEmbed(raw: string): string | null {
  if (!raw) return null
  try {
    const u = new URL(raw)
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return raw
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}`
      if (u.pathname.startsWith('/live/')) {
        const id = u.pathname.replace('/live/', '').split('/')[0]
        if (id) return `https://www.youtube.com/embed/${id}`
      }
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '')
      if (id) return `https://www.youtube.com/embed/${id}`
    }
  } catch {
    return null
  }
  return null
}

export default function Streaming({ props }: { props: PropsOf<'streaming'> }) {
  const embedSrc = toYouTubeEmbed(props.embedVideoUrl)

  return (
    <section className="px-6 py-12 text-center">
      <p className="text-xs tracking-[0.25em] uppercase opacity-70">Siaran Langsung</p>
      <h2 className="inv-heading mt-2 text-3xl font-semibold">{props.title || 'Live Streaming & Video'}</h2>
      <OrnamentDivider />

      <div
        className="inv-surface mt-6 space-y-4 p-5 shadow-xs"
        style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 20%, transparent)' }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor: 'color-mix(in srgb, var(--c-primary) 12%, transparent)', color: 'var(--c-primary)' }}
          >
            {embedSrc ? <Video size={18} /> : <Radio size={18} />}
          </div>
          {props.platform && <p className="text-sm font-semibold">{props.platform}</p>}
          {props.scheduleNote && <p className="text-xs opacity-75">{props.scheduleNote}</p>}
        </div>

        {embedSrc && (
          <div className="overflow-hidden rounded-lg border border-black/10">
            <iframe
              src={embedSrc}
              title={props.title || 'Video Pernikahan'}
              className="aspect-video w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        )}

        {props.streamUrl && (
          <a
            href={props.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inv-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium"
          >
            <ExternalLink size={14} />
            Tonton Live Streaming
          </a>
        )}

        {!embedSrc && !props.streamUrl && (
          <p className="text-xs opacity-60">Link streaming atau video belum diisi.</p>
        )}
      </div>
    </section>
  )
}

export function StreamingEditor({
  props,
  onChange,
}: {
  props: PropsOf<'streaming'>
  onChange: (patch: Partial<PropsOf<'streaming'>>) => void
}) {
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const unlocked = getPlan(planCode).streamingVideo

  return (
    <div className="space-y-4">
      {!unlocked && <PlanLockBanner required="gold" featureName="Live Streaming & Video Embed" />}
      <TextField
        label="Judul Section"
        value={props.title}
        onChange={(title) => onChange({ title })}
        placeholder="Live Streaming & Video"
      />
      <TextField
        label="Platform"
        value={props.platform}
        onChange={(platform) => onChange({ platform })}
        placeholder="YouTube Live / Zoom / Instagram Live"
      />
      <TextField
        label="Jadwal / Keterangan (opsional)"
        value={props.scheduleNote}
        onChange={(scheduleNote) => onChange({ scheduleNote })}
        placeholder="Akad Nikah disiarkan pukul 08.00 WIB"
      />
      <TextField
        label="Link Live Streaming (opsional)"
        type="url"
        value={props.streamUrl}
        onChange={(streamUrl) => onChange({ streamUrl })}
        placeholder="https://youtube.com/live/..."
      />
      <TextField
        label="Link Video YouTube Embed (opsional)"
        type="url"
        value={props.embedVideoUrl}
        onChange={(embedVideoUrl) => onChange({ embedVideoUrl })}
        placeholder="https://www.youtube.com/watch?v=..."
        hint="Tempel link YouTube biasa atau link /embed/ — otomatis diubah menjadi player video."
      />
    </div>
  )
}
