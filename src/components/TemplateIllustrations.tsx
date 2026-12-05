import { styleOf } from '@/templates'
import { useInvitation } from './InvitationContext'

/** Ekstrak 2 inisial dari judul pasangan, misal "Angel & Anton" -> ["A", "A"] */
export function extractInitials(title: string): [string, string] {
  const parts = title
    .split(/&|dan|\+/i)
    .map((s) => s.trim())
    .filter(Boolean)
  const first = parts[0]?.[0]?.toUpperCase() || 'A'
  const second = parts[1]?.[0]?.toUpperCase() || 'B'
  return [first, second]
}

/** Monogram crest elegan adaptif dengan warna tema aktif (atau warna override pada mode foto gelap) */
export function MonogramCrest({
  title,
  color = 'var(--c-primary)',
  accent = 'var(--c-secondary)',
  className = 'mx-auto w-16',
}: {
  title: string
  color?: string
  accent?: string
  className?: string
}) {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none') return null

  const tpl = styleOf(templateId)
  const [a, b] = extractInitials(title)

  if (tpl.motif === 'saas-minimal') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-sm font-extrabold tracking-tight ${className}`}
        style={{
          borderColor: `color-mix(in srgb, ${color} 30%, transparent)`,
          color,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
        aria-hidden="true"
      >
        <span>{a}</span>
        <span style={{ color: accent }}>&amp;</span>
        <span>{b}</span>
      </div>
    )
  }

  if (tpl.motif === 'chateau-garden' || tpl.motif === 'editorial') {
    return (
      <svg viewBox="0 0 110 110" className={className} aria-hidden="true">
        <circle cx="55" cy="55" r="46" fill="none" stroke={color} strokeWidth="1.2" />
        <circle cx="55" cy="55" r="41" fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="0.7" />
        <text x="34" y="56" fontFamily="Playfair Display, serif" fontStyle="italic" fontSize="28" fill={color}>
          {a}
        </text>
        <text x="58" y="74" fontFamily="Playfair Display, serif" fontStyle="italic" fontSize="28" fill={color}>
          {b}
        </text>
        <line x1="42" y1="72" x2="68" y2="38" stroke={accent} strokeWidth="0.9" strokeOpacity="0.65" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 100 130" className={className} aria-hidden="true">
      <ellipse cx="50" cy="65" rx="44" ry="58" fill="none" stroke={color} strokeWidth="1.2" />
      <ellipse
        cx="50"
        cy="65"
        rx="39"
        ry="53"
        fill="none"
        stroke={color}
        strokeOpacity="0.38"
        strokeWidth="0.6"
      />
      <text
        x="27"
        y="58"
        fontFamily="Cormorant Garamond, serif"
        fontStyle="italic"
        fontSize="34"
        fill={color}
      >
        {a}
      </text>
      <text
        x="55"
        y="99"
        fontFamily="Cormorant Garamond, serif"
        fontStyle="italic"
        fontSize="34"
        fill={color}
      >
        {b}
      </text>
      <path d="M43 94C50 82 58 74 66 66" fill="none" stroke={accent} strokeWidth="1" />
    </svg>
  )
}

/**
 * Aset PNG Transparan Floral di batas atas / bawah dengan tinggi terkendali (max-h-20)
 * agar tetap berada di area bingkai dan TIDAK PERNAH menumpuk teks di tengah.
 */
export function CornerIllustration({ position }: { position: 'tl' | 'br' }) {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none') return null

  const tpl = styleOf(templateId)
  if (tpl.motif === 'saas-minimal') return null

  if (position === 'tl') {
    return (
      <img
        src={tpl.floralPng}
        alt=""
        aria-hidden="true"
        className="inv-sway pointer-events-none absolute top-0 left-1/2 z-[1] max-h-20 w-[min(64%,220px)] -translate-x-1/2 select-none object-contain object-top opacity-90 drop-shadow-2xs"
      />
    )
  }

  return (
    <img
      src={tpl.floralPng}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-1/2 z-[1] max-h-20 w-[min(64%,220px)] -translate-x-1/2 rotate-180 select-none object-contain object-top opacity-85 drop-shadow-2xs"
    />
  )
}

/** Dekorasi Cover proporsional di dalam zona margin aman (tidak menabrak teks / tombol) */
export function CoverDecorations() {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none') return null

  const tpl = styleOf(templateId)

  if (tpl.motif === 'saas-minimal') {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-4 z-[1] rounded-[24px]"
          style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)' }}
        />
        <div
          className="pointer-events-none absolute -top-24 -right-24 z-[0] h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: 'var(--c-primary)' }}
        />
      </>
    )
  }

  return (
    <>
      {/* Bingkai border tipis elegan di sekeliling cover */}
      <div
        className="pointer-events-none absolute inset-3.5 z-[1] rounded-2xl"
        style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 24%, transparent)' }}
      />

      {/* Aksen Silk Drape lembut di tepi paling bawah */}
      {(tpl.motif === 'velvet-drape' ||
        tpl.motif === 'wine-rose' ||
        tpl.motif === 'blush-arch' ||
        tpl.motif === 'espresso-arch') && (
        <svg
          viewBox="0 0 480 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 left-0 z-[1] h-12 w-full opacity-20"
          aria-hidden="true"
        >
          <path d="M0 50 Q120 5 240 45 T480 35 L480 90 L0 90 Z" fill="var(--c-primary)" />
          <path
            d="M0 68 Q150 25 300 62 T480 50 L480 90 L0 90 Z"
            fill="var(--c-secondary)"
            fillOpacity="0.5"
          />
        </svg>
      )}

      {/* Aksen Lace Scalloped untuk olive-lace & lace-cameo */}
      {(tpl.motif === 'olive-lace' || tpl.motif === 'lace-cameo') && (
        <div
          className="pointer-events-none absolute inset-x-5 top-5 bottom-5 z-[1] rounded-[28px]"
          style={{
            border: '1.5px dashed color-mix(in srgb, var(--c-primary) 24%, transparent)',
          }}
        />
      )}

      {/* Amplop Wax Seal kecil proporsional di sudut kanan bawah di luar area tombol tengah */}
      {tpl.envelopePng &&
        (tpl.motif === 'envelope-flap' ||
          tpl.motif === 'terracotta-seal' ||
          tpl.motif === 'sage-peach' ||
          tpl.motif === 'editorial' ||
          tpl.motif === 'chateau-garden') && (
          <img
            src={tpl.envelopePng}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-4 bottom-4 z-[1] w-14 -rotate-6 select-none opacity-65 drop-shadow-xs"
          />
        )}
    </>
  )
}
