import { useInvitation } from './InvitationContext'

/** Ekstrak 2 inisial dari judul pasangan, misal "Rizka & Aal" -> ["R", "A"] */
export function extractInitials(title: string): [string, string] {
  const parts = title
    .split(/&|dan|\+/i)
    .map((s) => s.trim())
    .filter(Boolean)
  const first = parts[0]?.[0]?.toUpperCase() || 'A'
  const second = parts[1]?.[0]?.toUpperCase() || 'B'
  return [first, second]
}

/** Monogram oval/lingkaran/geometris sesuai template */
export function MonogramCrest({ title, className = 'mx-auto w-20' }: { title: string; className?: string }) {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none' && templateId !== 'minimal-white') return null

  const [a, b] = extractInitials(title)

  if (templateId === 'minimal-white') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <rect
          x="18"
          y="18"
          width="64"
          height="64"
          transform="rotate(45 50 50)"
          fill="none"
          stroke="var(--c-primary)"
          strokeWidth="1.1"
        />
        <rect
          x="23"
          y="23"
          width="54"
          height="54"
          transform="rotate(45 50 50)"
          fill="none"
          stroke="var(--c-primary)"
          strokeOpacity="0.35"
          strokeWidth="0.6"
        />
        <text x="34" y="54" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontSize="22" fill="var(--c-primary)">
          {a}
        </text>
        <text x="53" y="64" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontSize="22" fill="var(--c-primary)">
          {b}
        </text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 100 130" className={className} aria-hidden="true">
      <ellipse cx="50" cy="65" rx="44" ry="60" fill="none" stroke="var(--c-primary)" strokeWidth="1.2" />
      <ellipse
        cx="50"
        cy="65"
        rx="40"
        ry="56"
        fill="none"
        stroke="var(--c-primary)"
        strokeOpacity="0.38"
        strokeWidth="0.6"
      />
      <text
        x="28"
        y="58"
        fontFamily="Cormorant Garamond, serif"
        fontStyle="italic"
        fontSize="34"
        fill="var(--c-primary)"
      >
        {a}
      </text>
      <text
        x="55"
        y="100"
        fontFamily="Cormorant Garamond, serif"
        fontStyle="italic"
        fontSize="34"
        fill="var(--c-primary)"
      >
        {b}
      </text>
      <path d="M44 96C50 82 58 74 66 66" fill="none" stroke="#7E947F" strokeWidth="1" />
      <path d="M52 84C48 79 49 72 54 69C56 75 56 80 52 84Z" fill="#7E947F" />
      <path d="M61 73C58 68 60 62 65 60C66 65 65 70 61 73Z" fill="#7E947F" />
    </svg>
  )
}

/** Ilustrasi sudut botani / arsitektural sesuai template */
export function CornerIllustration({ position }: { position: 'tl' | 'br' }) {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none' && templateId !== 'minimal-white') return null

  const posClass =
    position === 'tl'
      ? 'pointer-events-none absolute top-0 left-0 z-[1] w-[min(56vw,230px)]'
      : 'pointer-events-none absolute right-0 bottom-0 z-[1] w-[min(56vw,230px)] rotate-180'

  if (templateId === 'minimal-white') {
    return (
      <svg viewBox="0 0 120 120" className={posClass} style={{ width: '90px' }} aria-hidden="true">
        <path d="M12 72V12H72" fill="none" stroke="var(--c-primary)" strokeOpacity="0.45" strokeWidth="1" />
        <path d="M22 52V22H52" fill="none" stroke="var(--c-primary)" strokeOpacity="0.22" strokeWidth="0.7" />
      </svg>
    )
  }

  if (templateId === 'rustic-green') {
    // Rangkaian daun eucalyptus & bunga liar putih
    return (
      <svg viewBox="0 0 260 280" className={posClass} aria-hidden="true">
        <g className="inv-sway">
          <path d="M10 10C55 45 90 95 115 165" fill="none" stroke="var(--c-primary)" strokeOpacity="0.5" strokeWidth="1.4" />
          <path d="M10 10C65 25 130 40 185 75" fill="none" stroke="var(--c-secondary)" strokeOpacity="0.7" strokeWidth="1.2" />
          {[
            [35, 32, 120, 1],
            [62, 65, 140, 1.15],
            [88, 108, 155, 0.95],
            [45, 22, 75, 1],
            [92, 32, 68, 1.1],
            [140, 52, 82, 0.9],
          ].map(([x, y, r, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
              <path
                d="M0 0C-12 -18 -10 -44 0 -62C10 -44 12 -18 0 0Z"
                fill={i % 2 === 0 ? 'var(--c-primary)' : 'var(--c-secondary)'}
                fillOpacity="0.75"
              />
              <path d="M0 -4V-54" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
            </g>
          ))}
          {[
            [52, 48],
            [105, 76],
            [72, 128],
            [156, 62],
          ].map(([cx, cy], i) => (
            <g key={i} transform={`translate(${cx} ${cy})`}>
              <circle r="7" fill="#FFFDF7" stroke="var(--c-secondary)" strokeWidth="0.6" />
              <circle r="2.2" fill="var(--c-primary)" />
            </g>
          ))}
        </g>
      </svg>
    )
  }

  // Default untuk dusty-blue & elegant-gold: Peony + Hydrangea + Eucalyptus (gaya Rizka & Aal)
  const isGold = templateId === 'elegant-gold'
  const petalColors = isGold
    ? ['#F3E5C8', '#EAD3A8', '#FBF3E2', '#E2C38E']
    : ['var(--c-secondary)', '#A9BCD6', '#7C95B5', '#B9C9DE']

  return (
    <svg viewBox="0 0 300 320" className={posClass} aria-hidden="true">
      <g className="inv-sway">
        {/* Daun eucalyptus */}
        {[
          [24, 24, 112, 1.45, '#7E947F'],
          [24, 24, 138, 1.6, '#93A892'],
          [16, 60, 162, 1.25, '#8AA09B'],
          [60, 16, 86, 1.4, '#93A892'],
          [90, 10, 64, 1.15, '#7E947F'],
          [20, 110, 176, 1.05, '#7E947F'],
          [130, 24, 76, 0.95, '#8AA09B'],
        ].map(([x, y, r, sc, fill], idx) => (
          <g key={idx} transform={`translate(${x} ${y}) rotate(${r}) scale(${sc})`}>
            <path d="M0 0C-16 -24 -14 -58 0 -82C14 -58 16 -24 0 0Z" fill={String(fill)} fillOpacity="0.88" />
            <path d="M0 -4V-72" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" />
          </g>
        ))}

        {/* Gugusan hydrangea */}
        {[
          [44, 172, 26, 0],
          [184, 40, 26, 1],
          [130, 140, 18, 2],
        ].map(([cx, cy, R, offset], gIdx) => (
          <g key={gIdx}>
            {Array.from({ length: 12 }).map((_, i) => {
              const a = i * 2.399
              const r = R * Math.sqrt((i + 0.5) / 12)
              const x = cx + r * Math.cos(a)
              const y = cy + r * Math.sin(a)
              const c = petalColors[(i + offset) % petalColors.length]
              return (
                <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 37) % 90})`}>
                  <ellipse cy="-4.5" rx="3.5" ry="5" fill={c} fillOpacity="0.9" />
                  <ellipse cy="-4.5" rx="3.5" ry="5" transform="rotate(90)" fill={c} fillOpacity="0.9" />
                  <ellipse cy="-4.5" rx="3.5" ry="5" transform="rotate(180)" fill={c} fillOpacity="0.9" />
                  <ellipse cy="-4.5" rx="3.5" ry="5" transform="rotate(270)" fill={c} fillOpacity="0.9" />
                  <circle r="1.4" fill="#FFFBF1" />
                </g>
              )
            })}
          </g>
        ))}

        {/* Peony utama */}
        <g transform="translate(90 94) scale(1.45)">
          {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((deg) => (
            <ellipse
              key={`o-${deg}`}
              rx="14"
              ry="20"
              cy="-15"
              transform={`rotate(${deg})`}
              fill={isGold ? '#F5E8CE' : '#F0E6D0'}
              stroke="#D8CBB0"
              strokeWidth="0.7"
            />
          ))}
          {[20, 65, 110, 155, 200, 245, 290, 335].map((deg) => (
            <ellipse
              key={`m-${deg}`}
              rx="11"
              ry="16"
              cy="-11"
              transform={`rotate(${deg})`}
              fill="#F6EEDC"
              stroke="#DDD0B6"
              strokeWidth="0.7"
            />
          ))}
          {[10, 61, 112, 164, 215, 267, 318].map((deg) => (
            <ellipse
              key={`i-${deg}`}
              rx="8"
              ry="11"
              cy="-7"
              transform={`rotate(${deg})`}
              fill="#FFFBF1"
              stroke="#E7DCC4"
              strokeWidth="0.6"
            />
          ))}
          <circle r="4.2" fill="#E6C98E" />
        </g>
      </g>
    </svg>
  )
}

/** Pita sutra & amplop bersegel lilin di halaman Cover (gaya Rizka & Aal) */
export function CoverDecorations() {
  const { templateId, ornament } = useInvitation()
  if (ornament === 'none' || templateId === 'minimal-white') return null

  return (
    <>
      {/* Pita Sutra kiri */}
      <svg
        viewBox="0 0 100 600"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-[32%] left-0 z-[1] h-[68%] w-16 opacity-80"
        aria-hidden="true"
      >
        <path
          d="M-10 0C70 90 -10 190 55 280S95 430 25 520S60 590 100 600"
          fill="none"
          stroke="var(--c-secondary)"
          strokeOpacity="0.5"
          strokeWidth="26"
          strokeLinecap="round"
        />
        <path
          d="M-4 0C70 90 -4 190 61 280S101 430 31 520S66 590 100 600"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
      </svg>

      {/* Amplop segel lilin kanan atas */}
      <svg
        viewBox="0 0 240 210"
        className="inv-sway-slow pointer-events-none absolute -top-5 -right-7 z-[1] w-[min(42vw,190px)]"
        aria-hidden="true"
      >
        <g transform="rotate(16 120 100)">
          <rect x="20" y="-10" width="220" height="160" fill="var(--c-secondary)" fillOpacity="0.45" />
          <path d="M20 -10H240L130 92Z" fill="var(--c-secondary)" fillOpacity="0.6" />
          <path d="M20 150L110 70M240 150L150 70" stroke="var(--c-primary)" strokeOpacity="0.35" strokeWidth="1" fill="none" />
          <path d="M92 -10Q112 40 140 74Q172 104 192 160" fill="none" stroke="#CDBB96" strokeWidth="2.4" />
          <circle cx="132" cy="72" r="22" fill="var(--c-primary)" />
          <circle cx="132" cy="72" r="16" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
          <path d="M132 82C127 74 128 65 132 58C136 65 137 74 132 82Z" fill="#ffffff" fillOpacity="0.75" />
        </g>
      </svg>
    </>
  )
}
