import type { SectionType, Theme } from '@/types/sections'

export type TemplateMotif =
  | 'editorial'
  | 'velvet-drape'
  | 'wine-rose'
  | 'blush-arch'
  | 'envelope-flap'
  | 'olive-lace'
  | 'espresso-arch'
  | 'sage-rose'
  | 'lace-cameo'
  | 'chateau-garden'
  | 'sage-peach'
  | 'terracotta-seal'
  | 'saas-minimal'

export interface TemplateStyle {
  id: string
  name: string
  tag: string
  description: string
  motif: TemplateMotif
  floralPng: string
  envelopePng?: string
  defaultCouplePhoto: string
  defaultTheme: Theme
  /** varian default tiap section jika props.variant tidak diisi */
  variants: Partial<Record<SectionType, string>>
  /** class tambahan pada wrapper */
  rootClass?: string
}

export const TEMPLATE_CATALOG: TemplateStyle[] = [
  {
    id: 'burgundy-editorial',
    name: 'Burgundy Editorial',
    tag: 'Classic Luxury',
    description: 'Ivory hangat & burgundy wine elegan bergaya majalah editorial dengan amplop lilin.',
    motif: 'editorial',
    floralPng: '/assets/templates/floral-burgundy.png',
    envelopePng: '/assets/templates/envelope-burgundy.png',
    defaultCouplePhoto: '/images/couple-formal.jpg',
    defaultTheme: {
      primary: '#5A121A',
      secondary: '#9E3A44',
      background: '#F5F1E6',
      surface: '#FFFFFF',
      text: '#2A181A',
      fontHeading: 'Playfair Display',
      fontBody: 'Lora',
      radius: 'sm',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'cards', gallery: 'masonry' },
    rootClass: 'tpl-burgundy-editorial',
  },
  {
    id: 'velvet-maroon',
    name: 'Royal Velvet Maroon',
    tag: 'Royal Dark',
    description: 'Beludru maroon mewah berpadu krem antik, segel lilin emas, dan buket mawar klasik.',
    motif: 'velvet-drape',
    floralPng: '/assets/templates/floral-burgundy.png',
    envelopePng: '/assets/templates/envelope-burgundy.png',
    defaultCouplePhoto: '/images/couple-formal.jpg',
    defaultTheme: {
      primary: '#D4AF6A',
      secondary: '#7C1D28',
      background: '#3B0B11',
      surface: '#4E121A',
      text: '#F7EFE6',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Lora',
      radius: 'md',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'timeline', gallery: 'carousel' },
    rootClass: 'tpl-velvet-maroon',
  },
  {
    id: 'wine-rose',
    name: 'Touch of Wine Rose',
    tag: 'Romantic Wine',
    description: 'Perpaduan foto dramatis, mawar merah-putih romantis, dan nuansa wine yang anggun.',
    motif: 'wine-rose',
    floralPng: '/assets/templates/floral-burgundy.png',
    envelopePng: '/assets/templates/envelope-burgundy.png',
    defaultCouplePhoto: '/images/couple-formal.jpg',
    defaultTheme: {
      primary: '#64131E',
      secondary: '#B97A82',
      background: '#FAF6F2',
      surface: '#FFFFFF',
      text: '#2B1619',
      fontHeading: 'Playfair Display',
      fontBody: 'Poppins',
      radius: 'md',
      ornament: 'floral',
    },
    variants: { cover: 'fullbleed', event: 'timeline', gallery: 'grid' },
    rootClass: 'tpl-wine-rose',
  },
  {
    id: 'blush-peony',
    name: 'Blush Pink Peony',
    tag: 'Soft Pastel',
    description: 'Pastel merah muda lembut dengan lengkungan peony cat air dan pita satin romantis.',
    motif: 'blush-arch',
    floralPng: '/assets/templates/floral-blush.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#6E3F4D',
      secondary: '#C98E9E',
      background: '#FAF2F4',
      surface: '#FFFFFF',
      text: '#362027',
      fontHeading: 'Parisienne',
      fontBody: 'Lora',
      radius: 'lg',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'cards', gallery: 'masonry' },
    rootClass: 'tpl-blush-peony',
  },
  {
    id: 'mocha-envelope',
    name: 'Mocha Envelope',
    tag: 'Warm Earthy',
    description: 'Tema amplop cokelat mocha hangat, krem linen, dan bunga putih mungil minimalis.',
    motif: 'envelope-flap',
    floralPng: '/assets/templates/floral-white-sage.png',
    envelopePng: '/assets/templates/envelope-mocha.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#7D5E4A',
      secondary: '#B89B86',
      background: '#F8F5F0',
      surface: '#FFFFFF',
      text: '#34261E',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Lora',
      radius: 'sm',
      ornament: 'floral',
    },
    variants: { cover: 'split', event: 'cards', gallery: 'grid' },
    rootClass: 'tpl-mocha-envelope',
  },
  {
    id: 'olive-lace',
    name: 'Olive Vintage Lace',
    tag: 'Vintage Garden',
    description: 'Hijau olive tenang dengan renda putih vintage, bingkai klasik, dan aksen botani.',
    motif: 'olive-lace',
    floralPng: '/assets/templates/floral-white-sage.png',
    envelopePng: '/assets/templates/envelope-sage.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#4A5440',
      secondary: '#9AA58E',
      background: '#F6F5EE',
      surface: '#FFFFFF',
      text: '#282E22',
      fontHeading: 'Great Vibes',
      fontBody: 'Lora',
      radius: 'md',
      ornament: 'wave',
    },
    variants: { cover: 'center', event: 'timeline', gallery: 'masonry' },
    rootClass: 'tpl-olive-lace',
  },
  {
    id: 'espresso-silk',
    name: 'Espresso Satin',
    tag: 'Dark Elegant',
    description: 'Cokelat espresso mewah berpadu krem lembut, bingkai lengkung, dan tipografi skrip.',
    motif: 'espresso-arch',
    floralPng: '/assets/templates/floral-peach.png',
    envelopePng: '/assets/templates/envelope-mocha.png',
    defaultCouplePhoto: '/images/couple-formal.jpg',
    defaultTheme: {
      primary: '#3B2316',
      secondary: '#A68368',
      background: '#FBF7F0',
      surface: '#FFFFFF',
      text: '#2B1A11',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Lora',
      radius: 'lg',
      ornament: 'wave',
    },
    variants: { cover: 'center', event: 'cards', gallery: 'carousel' },
    rootClass: 'tpl-espresso-silk',
  },
  {
    id: 'white-rose-sage',
    name: 'White Rose Sage',
    tag: 'Clean Botanical',
    description: 'Putih porselen bersih dengan mahkota mawar putih, kartu sage lengkung, & amplop hijau.',
    motif: 'sage-rose',
    floralPng: '/assets/templates/floral-white-sage.png',
    envelopePng: '/assets/templates/envelope-sage.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#4F5D4A',
      secondary: '#A4B09E',
      background: '#F8F9F7',
      surface: '#FFFFFF',
      text: '#242B22',
      fontHeading: 'Parisienne',
      fontBody: 'Poppins',
      radius: 'lg',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'timeline', gallery: 'grid' },
    rootClass: 'tpl-white-rose-sage',
  },
  {
    id: 'botanical-lily',
    name: 'Botanical Lily Lace',
    tag: 'Enchanted Lace',
    description: 'Bingkai oval renda vintage, bunga lili putih elegan, dan hijau hutan yang syahdu.',
    motif: 'lace-cameo',
    floralPng: '/assets/templates/floral-white-sage.png',
    envelopePng: '/assets/templates/envelope-sage.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#4A5A42',
      secondary: '#9CA894',
      background: '#F7F3E8',
      surface: '#FFFFFF',
      text: '#262E22',
      fontHeading: 'Great Vibes',
      fontBody: 'Lora',
      radius: 'md',
      ornament: 'floral',
    },
    variants: { cover: 'split', event: 'timeline', gallery: 'masonry' },
    rootClass: 'tpl-botanical-lily',
  },
  {
    id: 'castle-garden',
    name: 'Chateau Garden',
    tag: 'Fairytale Ivory',
    description: 'Putih gading bersih dengan bingkai daun olive cat air, nuansa taman klasik & segel lilin.',
    motif: 'chateau-garden',
    floralPng: '/assets/templates/floral-white-sage.png',
    envelopePng: '/assets/templates/envelope-sage.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#52593A',
      secondary: '#9CA382',
      background: '#FAF9F5',
      surface: '#FFFFFF',
      text: '#25281B',
      fontHeading: 'Playfair Display',
      fontBody: 'Lora',
      radius: 'sm',
      ornament: 'geometric',
    },
    variants: { cover: 'center', event: 'cards', gallery: 'grid' },
    rootClass: 'tpl-castle-garden',
  },
  {
    id: 'sage-peach',
    name: 'Sage & Peach Blossom',
    tag: 'Fresh Floral',
    description: 'Kombinasi hijau sage lembut, bunga mawar peach-krem, dan amplop bersegel emas.',
    motif: 'sage-peach',
    floralPng: '/assets/templates/floral-peach.png',
    envelopePng: '/assets/templates/envelope-sage.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#465B45',
      secondary: '#D49172',
      background: '#FAF5F2',
      surface: '#FFFFFF',
      text: '#232B22',
      fontHeading: 'Parisienne',
      fontBody: 'Poppins',
      radius: 'md',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'timeline', gallery: 'masonry' },
    rootClass: 'tpl-sage-peach',
  },
  {
    id: 'terracotta-amber',
    name: 'Terracotta Envelope',
    tag: 'Warm Sunset',
    description: 'Amplop terracotta karamel hangat dengan segel lilin krem dan ranting bunga persik.',
    motif: 'terracotta-seal',
    floralPng: '/assets/templates/floral-peach.png',
    envelopePng: '/assets/templates/envelope-terracotta.png',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#944E1F',
      secondary: '#D48E5C',
      background: '#FFFDF9',
      surface: '#FAF4EC',
      text: '#2E1B0F',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Lora',
      radius: 'md',
      ornament: 'floral',
    },
    variants: { cover: 'center', event: 'timeline', gallery: 'carousel' },
    rootClass: 'tpl-terracotta-amber',
  },
  {
    id: 'saas-minimal',
    name: 'Obsidian Violet Minimal',
    tag: 'Clean Minimalist',
    description:
      'Minimalis modern berlatar putih-lavender bersih, kartu obsidian kontras, aksen ungu elektrik, dan tipografi sans-serif tajam.',
    motif: 'saas-minimal',
    floralPng: '/images/couple-ivory.jpg',
    defaultCouplePhoto: '/images/couple-ivory.jpg',
    defaultTheme: {
      primary: '#6D28D9',
      secondary: '#0F1123',
      background: '#F7F6FB',
      surface: '#FFFFFF',
      text: '#0F111A',
      fontHeading: 'Plus Jakarta Sans',
      fontBody: 'Inter',
      radius: 'lg',
      ornament: 'geometric',
    },
    variants: { cover: 'split', event: 'cards', gallery: 'grid' },
    rootClass: 'tpl-saas-minimal',
  },
]

export const FEATURED_TEMPLATES: TemplateStyle[] = [
  TEMPLATE_CATALOG[0], // Burgundy Editorial (Classic Luxury)
  TEMPLATE_CATALOG[1], // Royal Velvet Maroon (Royal Dark)
  TEMPLATE_CATALOG[7], // White Rose Sage (Clean Botanical)
  TEMPLATE_CATALOG[11], // Terracotta Envelope (Warm Sunset)
]

export const templateStyles: Record<string, TemplateStyle> = Object.fromEntries(
  TEMPLATE_CATALOG.map((t) => [t.id, t]),
)

export const styleOf = (id: string): TemplateStyle =>
  templateStyles[id] ?? TEMPLATE_CATALOG[0]
