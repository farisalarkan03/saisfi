export type DeviceMode = 'desktop' | 'tablet' | 'mobile'

/** Nilai yang dapat berbeda pada Desktop, Tablet, dan HP (Tablet & HP mewarisi Desktop jika kosong) */
export interface ResponsiveValue<T> {
  desktop: T
  tablet?: T
  mobile?: T
}

export type WidgetCategory = 'basic' | 'content' | 'interactive' | 'saisfi'

export type WidgetType =
  | 'heading'
  | 'text'
  | 'image'
  | 'button'
  | 'icon'
  | 'divider'
  | 'spacer'
  | 'video'
  | 'icon-list'
  | 'icon-box'
  | 'card'
  | 'testimonial'
  | 'countdown'
  | 'counter'
  | 'progress'
  | 'rating'
  | 'accordion'
  | 'tabs'
  | 'gallery'
  | 'pricing'
  | 'logos'
  | 'form'
  | 'wa-float'
  | 'map'
  | 'anchor-nav'
  | 'saisfi-navbar'
  | 'saisfi-cta'
  | 'saisfi-footer'
  | 'page-navbar'
  | 'button-row'
  | 'avatar-status'
  | 'tech-stack'
  | 'timeline'
  | 'social-links'
  | 'creatix-hero'
  | 'creatix-stats'
  | 'creatix-showcase'
  | 'creatix-services'
  | 'creatix-motto'
  | 'creatix-team'
  | 'creatix-reviews'
  | 'marquee-strip'
  | 'creatix-footer'
  | 'ugc-hero'
  | 'ugc-hello-avatar'
  | 'ugc-stats-brands'
  | 'ugc-testimonials'
  | 'ugc-learn-more'
  | 'ugc-contact'
  | 'photo-hero'
  | 'photo-latest-work'
  | 'photo-about-collage'
  | 'photo-services'
  | 'photo-albums-grid'
  | 'photo-testimonials'
  | 'photo-footer'

export interface ElementStyle {
  textColor?: string
  bgColor?: string
  hoverBgColor?: string
  hoverTextColor?: string
  fontFamily?: string
  fontSize?: ResponsiveValue<number>
  fontWeight?: '400' | '500' | '600' | '700' | '800'
  textAlign?: ResponsiveValue<'left' | 'center' | 'right'>
  borderRadius?: string
  borderWidth?: number
  borderColor?: string
  shadow?: string
  opacity?: number
}

export interface ElementAdvanced {
  paddingY?: ResponsiveValue<number>
  paddingX?: ResponsiveValue<number>
  marginTop?: ResponsiveValue<number>
  marginBottom?: ResponsiveValue<number>
  htmlId?: string
  cssClass?: string
  hideOn?: { desktop?: boolean; tablet?: boolean; mobile?: boolean }
  animation?: 'none' | 'fade-up' | 'fade-in' | 'zoom-in' | 'slide-right'
  customCss?: string
}

export interface BuilderWidget {
  id: string
  type: WidgetType
  name: string
  locked?: boolean
  hidden?: boolean
  props: Record<string, unknown>
  style: ElementStyle
  advanced: ElementAdvanced
}

export interface BuilderColumn {
  id: string
  name: string
  /** Persentase lebar kolom di desktop (mis. 50 untuk 2 kolom sama rata) */
  widthPct: number
  align?: 'start' | 'center' | 'end' | 'stretch'
  gap?: number
  bgColor?: string
  borderRadius?: string
  borderWidth?: number
  borderColor?: string
  padding?: number
  widgets: BuilderWidget[]
}

export interface BuilderSection {
  id: string
  name: string
  locked?: boolean
  hidden?: boolean
  layout: {
    contentWidth: 'boxed' | 'full'
    maxWidth: number
    minHeight: number
    gap: number
    verticalAlign: 'start' | 'center' | 'end'
    reverseOnMobile?: boolean
    shapeTop?: 'none' | 'wave' | 'curve'
    shapeBottom?: 'none' | 'wave' | 'curve'
  }
  background: {
    kind: 'color' | 'gradient' | 'image'
    color: string
    gradientFrom?: string
    gradientTo?: string
    imageUrl?: string
    overlayColor?: string
    overlayOpacity?: number
  }
  advanced: ElementAdvanced
  columns: BuilderColumn[]
}

export interface PageDocument {
  sections: BuilderSection[]
}

export interface PageSeo {
  metaTitle?: string
  metaDescription?: string
  ogImage?: string
  noindex?: boolean
}

export interface PageSettings {
  showHeader: boolean
  showFooter: boolean
  customCss?: string
}

export interface PageRevision {
  id: string
  label: string
  savedAt: string
  data: PageDocument
}

export interface BuilderPageRow {
  id: string
  owner_id: string
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  draft_data: PageDocument
  published_data: PageDocument | null
  seo: PageSeo
  settings: PageSettings
  revisions: PageRevision[]
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface BuilderTemplateRecord {
  id: string
  owner_id?: string
  name: string
  description: string
  kind: 'page' | 'section'
  category: string
  tags: string[]
  thumbnail_url: string
  is_shared: boolean
  builtin?: boolean
  defaultSettings?: Partial<PageSettings>
  content: PageDocument | BuilderSection
  created_at?: string
}

/** Resolusi nilai responsif: Desktop menjadi dasar, Tablet mewarisi Desktop, Mobile mewarisi Tablet/Desktop */
export function resolveResponsive<T>(val: ResponsiveValue<T> | undefined, device: DeviceMode, fallback: T): T {
  if (!val) return fallback
  if (device === 'mobile') return val.mobile ?? val.tablet ?? val.desktop ?? fallback
  if (device === 'tablet') return val.tablet ?? val.desktop ?? fallback
  return val.desktop ?? fallback
}
