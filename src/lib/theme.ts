import type { CSSProperties } from 'react'
import type { Theme } from '@/types/sections'

const RADIUS = { none: '0px', sm: '0.25rem', md: '0.75rem', lg: '1.25rem', full: '9999px' } as const

export const FONT_HEADING_OPTIONS = [
  'Parisienne',
  'Playfair Display',
  'Cormorant Garamond',
  'Great Vibes',
  'Lora',
  'Poppins',
] as const

export const FONT_BODY_OPTIONS = ['Cormorant Garamond', 'Lora', 'Poppins', 'Playfair Display'] as const

export const themeToCssVars = (t: Theme): CSSProperties =>
  ({
    '--c-primary': t.primary,
    '--c-secondary': t.secondary,
    '--c-background': t.background,
    '--c-surface': t.surface,
    '--c-text': t.text,
    '--font-heading': `'${t.fontHeading}', serif`,
    '--font-body': `'${t.fontBody}', sans-serif`,
    '--radius': RADIUS[t.radius],
  }) as CSSProperties
