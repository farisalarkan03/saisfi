import type { Section } from '@/types/sections'

export const DEFAULT_BRIDE = 'Fulanah'
export const DEFAULT_GROOM = 'Fulan'

/**
 * Pecah judul pasangan menjadi dua nama.
 * Mendukung "A & B", "A dan B", "A + B", "A and B". Nama pertama = mempelai wanita, kedua = pria
 * (konsisten dengan default "Fulanah & Fulan"). Tanpa pemisah → hanya satu nama.
 */
export function parseCoupleTitle(title: string): { first: string; second: string } {
  const clean = title.trim().replace(/\s+/g, ' ')
  const parts = clean.split(/\s*(?:&|\+|\bdan\b|\band\b)\s*/i).filter(Boolean)
  if (parts.length >= 2) return { first: parts[0], second: parts.slice(1).join(' & ') }
  return { first: clean, second: '' }
}

/**
 * Terapkan nama pasangan yang diinput user ke section bawaan template
 * (cover, mempelai, rekening, penutup) menggantikan nama contoh pada template.
 */
export function personalizeSections(sections: Section[], title: string): Section[] {
  const cleanTitle = title.trim()
  const { first, second } = parseCoupleTitle(cleanTitle)
  const bride = first || DEFAULT_BRIDE
  const groom = second || (first ? '' : DEFAULT_GROOM)

  return sections.map((s) => {
    switch (s.type) {
      case 'cover':
        return { ...s, props: { ...s.props, title: cleanTitle } }
      case 'couple':
        return {
          ...s,
          props: {
            bride: { ...s.props.bride, nickname: bride, fullName: bride, parents: '', instagram: '' },
            groom: { ...s.props.groom, nickname: groom, fullName: groom, parents: '', instagram: '' },
          },
        }
      case 'gift':
        return {
          ...s,
          props: {
            ...s.props,
            accounts: s.props.accounts.map((a) => ({ ...a, holder: bride })),
          },
        }
      case 'closing':
        return { ...s, props: { ...s.props, signature: cleanTitle } }
      default:
        return s
    }
  })
}
