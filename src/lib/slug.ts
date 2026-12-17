import { customAlphabet } from 'nanoid'
import { supabase } from '@/lib/supabase'

const rand4 = customAlphabet('abcdefghjkmnpqrstuvwxyz23456789', 4)
const rand5 = customAlphabet('abcdefghjkmnpqrstuvwxyz23456789', 5)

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
  'invitation',
  'page',
  'harga',
  'syarat-ketentuan',
  'kebijakan-privasi',
  'terms',
  'privacy',
  'p',
  'pages',
  'media',
  'invite',
])

export const INVITATION_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const slugify = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44)
    .replace(/-+$/g, '')

export const slugifyText = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '')

/** Buat akhiran unik pendek 4 karakter, mis. 'budi-siti-k7m2' */
export function withShortCode(baseSlug: string): string {
  const cleanBase = (slugify(baseSlug) || 'undangan').slice(0, 54).replace(/-+$/g, '')
  return `${cleanBase}-${rand4()}`
}

/** Buat daftar variasi slug cantik secara lokal (fallback jika RPC belum dijalankan) */
export function buildSlugSuggestions(baseInput: string): string[] {
  const base = (slugify(baseInput) || 'undangan').slice(0, 42).replace(/-+$/g, '')
  const year = new Date().getFullYear()
  const candidates = [
    `${base}-wedding`,
    `the-wedding-of-${base}`.slice(0, 58).replace(/-+$/g, ''),
    `nikahan-${base}`.slice(0, 58).replace(/-+$/g, ''),
    `${base}-${year}`,
    withShortCode(base),
  ]
  return Array.from(new Set(candidates.filter((c) => !validateInvitationSlug(c)))).slice(0, 4)
}

export interface SlugCheckResult {
  available: boolean
  normalized: string
  suggested: string
  alternatives: string[]
  rpcAvailable: boolean
}

/** Cek ketersediaan slug undangan ke server & ambil saran alternatif yang belum dipakai */
export async function checkInvitationSlugAvailability(
  rawSlug: string,
  excludeId?: string,
): Promise<SlugCheckResult> {
  const normalized = slugify(rawSlug)
  const localAlts = buildSlugSuggestions(normalized || rawSlug)

  if (!normalized || validateInvitationSlug(normalized)) {
    return {
      available: false,
      normalized,
      suggested: localAlts[0] ?? withShortCode(rawSlug),
      alternatives: localAlts,
      rpcAvailable: false,
    }
  }

  const { data, error } = await supabase.rpc('check_invitation_slug', {
    p_slug: normalized,
    p_exclude_id: excludeId ?? null,
  })

  if (error || !data) {
    // Fallback aman bila migrasi 0016 belum dijalankan di Supabase
    return {
      available: true,
      normalized,
      suggested: normalized,
      alternatives: localAlts,
      rpcAvailable: false,
    }
  }

  const res = data as {
    available: boolean
    normalized: string
    suggested: string
    alternatives: string[]
  }

  return {
    available: Boolean(res.available),
    normalized: res.normalized || normalized,
    suggested: res.suggested || localAlts[0] || withShortCode(normalized),
    alternatives: Array.isArray(res.alternatives) && res.alternatives.length > 0 ? res.alternatives : localAlts,
    rpcAvailable: true,
  }
}

/**
 * Slug tamu: nama + 5 karakter acak (24+ juta kombinasi) & dijamin unik terhadap daftar tamu yang sudah ada,
 * sehingga banyak tamu bernama sama (mis. beberapa "Budi" atau "Siti") tidak pernah bentrok.
 */
export function guestSlug(name: string, usedSlugs?: Set<string>): string {
  const base = (slugify(name) || 'tamu').slice(0, 36).replace(/-+$/g, '')
  for (let i = 0; i < 10; i++) {
    const candidate = `${base}-${rand5()}`
    if (!usedSlugs || !usedSlugs.has(candidate)) {
      usedSlugs?.add(candidate)
      return candidate
    }
  }
  const fallback = `${base}-${rand5()}${rand4()}`
  usedSlugs?.add(fallback)
  return fallback
}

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
