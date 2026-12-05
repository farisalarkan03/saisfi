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

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  BUILDER_ICON_OPTIONS.map((o) => [o.id, o.icon]),
)

export function renderBuilderIcon(name: string, size = 24) {
  const Icon = ICON_MAP[name] ?? Sparkles
  const filled = name === 'heart' || name === 'star'
  return <Icon size={size} className={filled ? 'fill-current' : undefined} />
}
