import { describe, expect, it } from 'vitest'
import { extractR2KeyFromMediaUrl, isAutoCoverOgUrl } from './ogCover'

describe('ogCover helpers', () => {
  it('mendeteksi URL OG otomatis halaman cover atau kosong', () => {
    expect(isAutoCoverOgUrl('')).toBe(true)
    expect(isAutoCoverOgUrl('   ')).toBe(true)
    expect(isAutoCoverOgUrl('https://saisfi.my.id/media/users/u1/images/123-abc-og-cover-auto.jpg')).toBe(true)
    expect(isAutoCoverOgUrl('https://saisfi.my.id/media/users/u1/images/123-abc-og-cover-v2.jpg')).toBe(true)
    expect(isAutoCoverOgUrl('https://saisfi.my.id/media/users/u1/images/123-abc-custom-banner.jpg')).toBe(false)
  })

  it('mengekstrak R2 key milik user dari URL media', () => {
    expect(
      extractR2KeyFromMediaUrl('https://saisfi.my.id/media/users/u1/images/123-abc-og-cover-auto.jpg'),
    ).toBe('users/u1/images/123-abc-og-cover-auto.jpg')
    expect(extractR2KeyFromMediaUrl('/images/couple-ivory.jpg')).toBeNull()
  })
})
