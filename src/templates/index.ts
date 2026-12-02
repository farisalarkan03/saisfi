import type { SectionType } from '@/types/sections'

export interface TemplateStyle {
  /** varian default tiap section jika props.variant tidak diisi */
  variants: Partial<Record<SectionType, string>>
  /** class tambahan pada wrapper (mis. ornamen, tekstur) */
  rootClass?: string
}

export const templateStyles: Record<string, TemplateStyle> = {
  'dusty-blue': {
    variants: { cover: 'center', event: 'cards', gallery: 'masonry' },
    rootClass: 'tpl-dusty',
  },
  'elegant-gold': {
    variants: { cover: 'center', event: 'cards', gallery: 'masonry' },
    rootClass: 'tpl-elegant',
  },
  'rustic-green': {
    variants: { cover: 'split', event: 'timeline', gallery: 'grid' },
    rootClass: 'tpl-rustic',
  },
  'minimal-white': {
    variants: { cover: 'fullbleed', event: 'cards', gallery: 'carousel' },
    rootClass: 'tpl-minimal',
  },
}

export const styleOf = (id: string): TemplateStyle => templateStyles[id] ?? { variants: {} }
