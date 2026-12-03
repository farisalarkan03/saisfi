import { describe, expect, it } from 'vitest'
import { buildSlugSuggestions, guestSlug, slugify, validateInvitationSlug, withShortCode } from './slug'

describe('slug collision prevention helpers', () => {
  it('generates clean valid alternative slugs for common Indonesian couple names', () => {
    expect(slugify('Budi & Siti')).toBe('budi-siti')
    const suggestions = buildSlugSuggestions('Budi & Siti')
    expect(suggestions.length).toBeGreaterThanOrEqual(3)
    expect(suggestions).toContain('budi-siti-wedding')
    for (const s of suggestions) {
      expect(validateInvitationSlug(s)).toBeNull()
    }
  })

  it('appends a clean 4-char code within 60-char limit', () => {
    const unique = withShortCode('Budi & Siti')
    expect(unique).toMatch(/^budi-siti-[a-z0-9]{4}$/)
    expect(validateInvitationSlug(unique)).toBeNull()
  })

  it('produces 100% distinct guest slugs even for hundreds of identically named Budi/Siti guests', () => {
    const used = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const s = guestSlug('Budi Santoso', used)
      expect(s).toMatch(/^budi-santoso-[a-z0-9]{5,}$/)
    }
    expect(used.size).toBe(300)
  })
})
