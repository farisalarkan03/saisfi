import type { PaidPlanCode, PlanCode } from '@/lib/plans'

export interface MusicPreset {
  id: string
  title: string
  mood: string
  url: string
  /** Paket minimal yang boleh memakai lagu ini. */
  minPlan: PaidPlanCode
}

const RANK: Record<PlanCode, number> = { free: 0, silver: 1, gold: 2, platinum: 3 }

/** Apakah paket `current` boleh memakai lagu preset ini. */
export function presetAllowed(preset: MusicPreset, current: PlanCode): boolean {
  return RANK[current] >= RANK[preset.minPlan]
}

export function findPreset(url: string): MusicPreset | undefined {
  const normalized = normalizeMusicUrl(url)
  return MUSIC_PRESETS.find((p) => p.url === normalized)
}

const LEGACY_PRESET_MAP: Record<string, { url: string; title: string }> = {
  '/audio/romantic-piano.m4a': {
    url: '/media/presets/audio/barakah-harmony.mp3',
    title: 'Barakah Harmony',
  },
  '/audio/soft-harp.m4a': {
    url: '/media/presets/audio/timeless-waltz.mp3',
    title: 'Timeless Waltz',
  },
  '/audio/serenity-strings.m4a': {
    url: '/media/presets/audio/barakah-harmony.mp3',
    title: 'Barakah Harmony',
  },
  '/audio/garden-melody.m4a': {
    url: '/media/presets/audio/timeless-waltz.mp3',
    title: 'Timeless Waltz',
  },
}

/** Mengubah path audio lokal lama (/audio/*.m4a yang sudah dihapus) ke URL preset R2 aktif. */
export function normalizeMusicUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  return LEGACY_PRESET_MAP[trimmed]?.url ?? trimmed
}

export function normalizeMusicProps<T extends { url: string; title: string }>(props: T): T {
  const mapped = LEGACY_PRESET_MAP[props.url.trim()]
  if (!mapped) return props
  const isLegacyTitle =
    !props.title ||
    ['Romantic Piano', 'Soft Harp Arpeggio', 'Serenity Strings', 'Garden Acoustic Melody'].includes(
      props.title.trim(),
    )
  return {
    ...props,
    url: mapped.url,
    title: isLegacyTitle ? mapped.title : props.title,
  }
}

// File audio disimpan di Cloudflare R2 (bucket saisfi-media, key presets/audio/<id>.mp3) dan disajikan lewat /media/*.
// Upload/ganti: npx wrangler r2 object put saisfi-media/presets/audio/<id>.mp3 --file <path> --content-type audio/mpeg
// Cache immutable 1 tahun: jika mengganti isi lagu, pakai nama file baru.
// Silver: 2 lagu pertama. Gold & Platinum: semua lagu.
export const MUSIC_PRESETS: MusicPreset[] = [
  { id: 'barakah-harmony', title: 'Barakah Harmony', mood: 'Islami Instrumental', url: '/media/presets/audio/barakah-harmony.mp3', minPlan: 'silver' },
  { id: 'timeless-waltz', title: 'Timeless Waltz', mood: 'Wedding Instrumental', url: '/media/presets/audio/timeless-waltz.mp3', minPlan: 'silver' },
  { id: 'blessed-journey', title: 'Blessed Journey', mood: 'Islami Instrumental', url: '/media/presets/audio/blessed-journey.mp3', minPlan: 'gold' },
  { id: 'endless-grace', title: 'Endless Grace', mood: 'Wedding Instrumental', url: '/media/presets/audio/endless-grace.mp3', minPlan: 'gold' },
  { id: 'fajr-promise', title: 'Fajr Promise', mood: 'Islami Instrumental', url: '/media/presets/audio/fajr-promise.mp3', minPlan: 'gold' },
  { id: 'forever-begins', title: 'Forever Begins', mood: 'Wedding Instrumental', url: '/media/presets/audio/forever-begins.mp3', minPlan: 'gold' },
  { id: 'golden-horizon', title: 'Golden Horizon', mood: 'Wedding Instrumental', url: '/media/presets/audio/golden-horizon.mp3', minPlan: 'gold' },
  { id: 'hikmah-serenade', title: 'Hikmah Serenade', mood: 'Islami Instrumental', url: '/media/presets/audio/hikmah-serenade.mp3', minPlan: 'gold' },
  { id: 'jannah-whisper', title: 'Jannah Whisper', mood: 'Islami Instrumental', url: '/media/presets/audio/jannah-whisper.mp3', minPlan: 'gold' },
  { id: 'mawaddah-strings', title: 'Mawaddah Strings', mood: 'Islami Instrumental', url: '/media/presets/audio/mawaddah-strings.mp3', minPlan: 'gold' },
  { id: 'noor-al-qalb', title: 'Noor Al-Qalb', mood: 'Islami Instrumental', url: '/media/presets/audio/noor-al-qalb.mp3', minPlan: 'gold' },
  { id: 'pure-devotion', title: 'Pure Devotion', mood: 'Islami Instrumental', url: '/media/presets/audio/pure-devotion.mp3', minPlan: 'gold' },
  { id: 'rahmah-dawn', title: 'Rahmah Dawn', mood: 'Islami Instrumental', url: '/media/presets/audio/rahmah-dawn.mp3', minPlan: 'gold' },
  { id: 'sacred-union', title: 'Sacred Union', mood: 'Islami Instrumental', url: '/media/presets/audio/sacred-union.mp3', minPlan: 'gold' },
  { id: 'sakinah-breeze', title: 'Sakinah Breeze', mood: 'Islami Instrumental', url: '/media/presets/audio/sakinah-breeze.mp3', minPlan: 'gold' },
  { id: 'serene-promise', title: 'Serene Promise', mood: 'Wedding Instrumental', url: '/media/presets/audio/serene-promise.mp3', minPlan: 'gold' },
  { id: 'vows-in-g-major', title: 'Vows in G Major', mood: 'Wedding Instrumental', url: '/media/presets/audio/vows-in-g-major.mp3', minPlan: 'gold' },
]
