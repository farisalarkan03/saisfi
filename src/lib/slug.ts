import { customAlphabet } from 'nanoid'

const rand = customAlphabet('abcdefghjkmnpqrstuvwxyz23456789', 4)

export const RESERVED_SLUGS = new Set([
  'admin',
  'superadmin',
  'share',
  'assets',
  'audio',
  'images',
  'api',
  'login',
  'u',
  'static',
  'favicon',
  'robots',
  'functions',
  'contoh',
  'harga',
  'syarat-ketentuan',
  'kebijakan-privasi',
])

export const INVITATION_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const slugify = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

/** Slug tamu: nama + 4 karakter acak, contoh 'budi-santoso-x7k2' (tidak mudah ditebak) */
export const guestSlug = (name: string) => `${slugify(name) || 'tamu'}-${rand()}`

export function validateInvitationSlug(slug: string): string | null {
  if (slug.length < 3 || slug.length > 60) {
    return 'Slug harus 3 sampai 60 karakter.'
  }
  if (!INVITATION_SLUG_RE.test(slug)) {
    return 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).'
  }
  if (RESERVED_SLUGS.has(slug)) {
    return `Slug "${slug}" adalah nama sistem yang dicadangkan.`
  }
  return null
}
