import { describe, expect, it } from 'vitest'
import { findPreset, normalizeMusicProps, normalizeMusicUrl, presetAllowed } from './musicPresets'

describe('musicPresets', () => {
  it('normalizes legacy deleted /audio/*.m4a paths to R2 preset URLs', () => {
    expect(normalizeMusicUrl('/audio/romantic-piano.m4a')).toBe('/media/presets/audio/barakah-harmony.mp3')
    expect(normalizeMusicUrl('/audio/soft-harp.m4a')).toBe('/media/presets/audio/timeless-waltz.mp3')
    expect(
      normalizeMusicProps({
        url: '/audio/romantic-piano.m4a',
        title: 'Romantic Piano',
        autoplay: true,
      }),
    ).toEqual({
      url: '/media/presets/audio/barakah-harmony.mp3',
      title: 'Barakah Harmony',
      autoplay: true,
    })
  })

  it('finds preset for both R2 preset URLs and legacy URLs', () => {
    const p1 = findPreset('/media/presets/audio/barakah-harmony.mp3')
    expect(p1?.minPlan).toBe('silver')

    const p2 = findPreset('/audio/romantic-piano.m4a')
    expect(p2?.id).toBe('barakah-harmony')
    expect(p2?.minPlan).toBe('silver')

    const goldPreset = findPreset('/media/presets/audio/blessed-journey.mp3')
    expect(goldPreset?.minPlan).toBe('gold')
    expect(presetAllowed(goldPreset!, 'silver')).toBe(false)
    expect(presetAllowed(goldPreset!, 'gold')).toBe(true)
  })
})
