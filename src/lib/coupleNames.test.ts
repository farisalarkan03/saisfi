import { describe, expect, it } from 'vitest'
import { parseCoupleTitle, personalizeSections } from './coupleNames'
import type { Section } from '@/types/sections'

describe('parseCoupleTitle', () => {
  it('memecah berbagai pemisah', () => {
    expect(parseCoupleTitle('Siti & Budi')).toEqual({ first: 'Siti', second: 'Budi' })
    expect(parseCoupleTitle('Siti dan Budi')).toEqual({ first: 'Siti', second: 'Budi' })
    expect(parseCoupleTitle('Siti + Budi')).toEqual({ first: 'Siti', second: 'Budi' })
  })
  it('satu nama tanpa pemisah', () => {
    expect(parseCoupleTitle('Siti')).toEqual({ first: 'Siti', second: '' })
  })
})

describe('personalizeSections', () => {
  it('mengganti nama contoh template', () => {
    const sections = [
      { id: 'a', type: 'cover', visible: true, props: { title: 'Rizka & Aal', date: '2026-01-01T00:00:00+07:00' } },
      {
        id: 'b',
        type: 'couple',
        visible: true,
        props: {
          bride: { nickname: 'Rizka', fullName: 'Rizka Amalia', parents: 'x', photoUrl: '', instagram: '@r' },
          groom: { nickname: 'Aal', fullName: 'Alfarizi', parents: 'y', photoUrl: '', instagram: '@a' },
        },
      },
      { id: 'c', type: 'closing', visible: true, props: { message: 'm', signature: 'Rizka & Aal' } },
    ] as unknown as Section[]

    const out = personalizeSections(sections, 'Siti & Budi')
    expect(JSON.stringify(out)).not.toMatch(/Rizka|Aal|Alfarizi/)
    expect((out[0] as { props: { title: string } }).props.title).toBe('Siti & Budi')
    const couple = out[1] as { props: { bride: { nickname: string }; groom: { nickname: string } } }
    expect(couple.props.bride.nickname).toBe('Siti')
    expect(couple.props.groom.nickname).toBe('Budi')
  })
})
