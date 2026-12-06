import { findPreset } from '@/lib/musicPresets'
import { PLANS, type PaidPlanCode, type PlanCode } from '@/lib/plans'
import { styleOf } from '@/templates'
import type { Section, Theme } from '@/types/sections'

export interface PremiumUse {
  label: string
  required: PaidPlanCode
}

interface DraftLike {
  template_id: string
  theme: Theme
  sections: Section[]
  auto_scroll: boolean
  qr_checkin_enabled: boolean
}

/** Daftar fitur berbayar yang sedang dipakai di undangan beserta paket minimalnya. */
export function detectPremiumUsage(d: DraftLike): PremiumUse[] {
  const out: PremiumUse[] = []
  const live = d.sections.filter((s) => s.visible)

  for (const s of live) {
    switch (s.type) {
      case 'gallery':
        if (s.props.images.length > 0) out.push({ label: `Galeri Foto (${s.props.images.length} foto)`, required: 'silver' })
        break
      case 'music':
        if (s.props.url) {
          const preset = findPreset(s.props.url)
          out.push(
            preset
              ? { label: `Musik Latar Preset (${preset.title})`, required: preset.minPlan }
              : { label: 'Custom Musik MP3', required: 'platinum' },
          )
        }
        break
      case 'gift':
        if (s.props.accounts.length > 0 || s.props.qrisUrl) out.push({ label: 'Rekening Hadiah & QRIS', required: 'gold' })
        break
      case 'streaming':
        out.push({ label: 'Live Streaming & Video', required: 'gold' })
        break
      case 'story':
        out.push({ label: 'Love Story', required: 'gold' })
        break
      case 'map':
        if (s.props.embedUrl) out.push({ label: 'Embed Google Maps Interaktif', required: 'platinum' })
        break
    }
  }

  if (d.auto_scroll) out.push({ label: 'Auto Scroll Undangan', required: 'gold' })
  if (d.qr_checkin_enabled) out.push({ label: 'QR Code Check-in Tamu', required: 'platinum' })

  const base = styleOf(d.template_id).defaultTheme
  const keys = ['primary', 'secondary', 'background', 'surface', 'text'] as const
  if (keys.some((k) => d.theme[k] !== base[k])) out.push({ label: 'Custom Warna Tema', required: 'platinum' })
  if (d.theme.fontHeading !== base.fontHeading || d.theme.fontBody !== base.fontBody) {
    out.push({ label: 'Custom Font', required: 'platinum' })
  }
  return out
}

const RANK: Record<PlanCode, number> = { free: 0, silver: 1, gold: 2, platinum: 3 }

export function planCovers(current: PlanCode, required: PaidPlanCode): boolean {
  return RANK[current] >= RANK[required]
}

export const PLAN_NAME = (c: PaidPlanCode) => PLANS[c].name
