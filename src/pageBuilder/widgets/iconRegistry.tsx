import type { ReactNode } from 'react'
import {
  Award,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Code2,
  Compass,
  Crown,
  Flame,
  Gem,
  Gift,
  Globe,
  Heart,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'

export interface BuilderIconOption {
  id: string
  label: string
  icon: LucideIcon
}

export const BUILDER_ICON_OPTIONS: BuilderIconOption[] = [
  { id: 'sparkles', label: 'Kilau', icon: Sparkles },
  { id: 'heart', label: 'Hati', icon: Heart },
  { id: 'check', label: 'Ceklis', icon: CheckCircle2 },
  { id: 'star', label: 'Bintang', icon: Star },
  { id: 'award', label: 'Penghargaan', icon: Award },
  { id: 'shield', label: 'Keamanan', icon: ShieldCheck },
  { id: 'zap', label: 'Cepat', icon: Zap },
  { id: 'rocket', label: 'Roket', icon: Rocket },
  { id: 'crown', label: 'Mahkota', icon: Crown },
  { id: 'gem', label: 'Permata', icon: Gem },
  { id: 'flame', label: 'Api', icon: Flame },
  { id: 'globe', label: 'Global', icon: Globe },
  { id: 'compass', label: 'Kompas', icon: Compass },
  { id: 'layers', label: 'Lapisan', icon: Layers },
  { id: 'code', label: 'Kode', icon: Code2 },
  { id: 'briefcase', label: 'Bisnis', icon: Briefcase },
  { id: 'trending-up', label: 'Grafik', icon: TrendingUp },
  { id: 'users', label: 'Tim', icon: Users },
  { id: 'shopping-bag', label: 'Belanja', icon: ShoppingBag },
  { id: 'gift', label: 'Hadiah', icon: Gift },
  { id: 'camera', label: 'Kamera', icon: Camera },
  { id: 'music', label: 'Musik', icon: Music },
  { id: 'calendar', label: 'Kalender', icon: Calendar },
  { id: 'map-pin', label: 'Lokasi', icon: MapPin },
  { id: 'phone', label: 'Telepon', icon: Phone },
  { id: 'mail', label: 'Email', icon: Mail },
  { id: 'message-circle', label: 'Pesan', icon: MessageCircle },
  { id: 'lock', label: 'Kunci', icon: Lock },
]

export interface BrandLogoOption {
  id: string
  label: string
  svg: (size: number) => ReactNode
}

export const BUILDER_BRAND_LOGOS: BrandLogoOption[] = [
  {
    id: 'github',
    label: 'GitHub',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    ),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.13A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.12 1.5-4.12 4.24v2.36H7.44v3.2h2.76V22h3.3Z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    label: 'YouTube',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58ZM9.75 15.02V8.98L15.5 12l-5.75 3.02Z" />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.3 6.3 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.02c0-3.04-1.62-4.46-3.79-4.46-1.75 0-2.53.96-2.97 1.64V8.5H10.3c.04.96 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1 1.85 2.48v5.9h3.38l-.46-6.48Z" />
      </svg>
    ),
  },
  {
    id: 'x-twitter',
    label: 'X / Twitter',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    ),
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.66 15l-1.17 4.28 4.38-1.15A10 10 0 1 0 12 2Zm5.44 14.12c-.23.65-1.34 1.24-1.85 1.31-.48.07-1.08.1-1.74-.11-.4-.13-.91-.3-1.57-.58-2.76-1.19-4.56-3.97-4.7-4.15-.14-.19-1.12-1.49-1.12-2.84 0-1.35.71-2.01.96-2.29.25-.28.55-.35.73-.35h.53c.17 0 .4-.06.62.48.23.56.78 1.92.85 2.06.07.14.12.3.02.49-.09.19-.14.3-.28.47-.14.16-.29.36-.42.49-.14.14-.28.29-.12.57.16.28.72 1.19 1.55 1.93 1.07.95 1.97 1.25 2.25 1.39.28.14.44.12.6-.07.16-.19.69-.81.88-1.09.18-.28.37-.23.62-.14.25.09 1.61.76 1.88.9.28.14.46.21.53.32.07.12.07.67-.16 1.32Z" />
      </svg>
    ),
  },
  {
    id: 'react',
    label: 'React',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="10" ry="4.2" />
        <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    id: 'php',
    label: 'PHP',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <ellipse cx="12" cy="12" rx="10.5" ry="6.2" />
        <text x="12" y="14.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
          PHP
        </text>
      </svg>
    ),
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3.5" />
        <text x="13" y="17" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
          TS
        </text>
      </svg>
    ),
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3.5" />
        <text x="13" y="17" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
          JS
        </text>
      </svg>
    ),
  },
  {
    id: 'nodejs',
    label: 'Node.js',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <polygon points="12 2 21 7 21 17 12 22 3 17 3 7" />
        <text x="12" y="14.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontWeight="800" fontFamily="sans-serif">
          JS
        </text>
      </svg>
    ),
  },
  {
    id: 'python',
    label: 'Python',
    svg: (s) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 3c-3 0-3 1.5-3 3v2h6v1H7c-2 0-3 1.2-3 3.5S5 16 7 16h2v-2c0-1.5 1-2.5 2.5-2.5h4c1.3 0 2.5-1 2.5-2.5V6c0-1.8-1.5-3-6-3Z" />
        <path d="M12 21c3 0 3-1.5 3-3v-2H9v-1h8c2 0 3-1.2 3-3.5S19 8 17 8h-2v2c0 1.5-1 2.5-2.5 2.5h-4C7.2 12.5 6 13.5 6 15v3c0 1.8 1.5 3 6 3Z" />
      </svg>
    ),
  },
]

const BRAND_MAP: Record<string, BrandLogoOption> = Object.fromEntries(
  BUILDER_BRAND_LOGOS.map((b) => [b.id, b]),
)

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  BUILDER_ICON_OPTIONS.map((o) => [o.id, o.icon]),
)

export function renderBuilderIcon(name: string, size = 24) {
  const brand = BRAND_MAP[name]
  if (brand) return brand.svg(size)
  const Icon = ICON_MAP[name] ?? Sparkles
  const filled = name === 'heart' || name === 'star'
  return <Icon size={size} className={filled ? 'fill-current' : undefined} />
}
