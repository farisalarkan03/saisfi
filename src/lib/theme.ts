import type { CSSProperties } from 'react'
import type { Theme } from '@/types/sections'

const RADIUS = { none: '0px', sm: '0.25rem', md: '0.75rem', lg: '1.25rem', full: '9999px' } as const

export const FONT_HEADING_OPTIONS = [
  'Plus Jakarta Sans',
  'Inter',
  'Parisienne',
  'Playfair Display',
  'Cormorant Garamond',
  'Great Vibes',
  'Lora',
  'Poppins',
] as const

export const FONT_BODY_OPTIONS = [
  'Inter',
  'Plus Jakarta Sans',
  'Cormorant Garamond',
  'Lora',
  'Poppins',
  'Playfair Display',
] as const

/** Hitung warna teks paling kontras (#FFFFFF atau #1C1512) untuk latar warna hex apa pun (WCAG) */
export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#FFFFFF'

  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)

  return luminance > 0.36 ? '#1C1512' : '#FFFFFF'
}

const SANS_FONTS = new Set(['Plus Jakarta Sans', 'Inter', 'Poppins'])

export const themeToCssVars = (t: Theme): CSSProperties =>
  ({
    '--c-primary': t.primary,
    '--c-on-primary': getContrastTextColor(t.primary),
    '--c-secondary': t.secondary,
    '--c-background': t.background,
    '--c-surface': t.surface,
    '--c-text': t.text,
    '--font-heading': `'${t.fontHeading}', ${SANS_FONTS.has(t.fontHeading) ? 'sans-serif' : 'serif'}`,
    '--font-body': `'${t.fontBody}', ${SANS_FONTS.has(t.fontBody) ? 'sans-serif' : 'serif'}`,
    '--radius': RADIUS[t.radius],
  }) as CSSProperties
