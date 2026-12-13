import { describe, expect, it } from 'vitest'
import { useBuilder, type Draft } from './builderStore'

function makeDraft(): Draft {
  return {
    id: 'inv-1',
    slug: 'ali-siti',
    title: 'Ali & Siti',
    template_id: 'tpl-1',
    theme: {
      primary: '#111111',
      secondary: '#C9A96E',
      background: '#FAF9F6',
      surface: '#FFFFFF',
      text: '#222222',
      fontHeading: 'serif',
      fontBody: 'sans',
      radius: 'md',
      ornament: 'none',
    },
    sections: [],
    meta: {} as Draft['meta'],
    wa_message_template: 'Halo {nama}',
    is_published: false,
    event_date: null,
    plan_code: 'free',
    revision_used: 0,
    revision_limit: null,
    has_published_once: false,
    auto_scroll: false,
    auto_scroll_speed: 'medium',
    qr_checkin_enabled: false,
  }
}

describe('useBuilder autosave version guard', () => {
  it('resets version on load, increments on patchMeta, and guards markSaved against stale versions', () => {
    const store = useBuilder.getState()
    store.load(makeDraft())

    expect(useBuilder.getState().version).toBe(0)
    expect(useBuilder.getState().dirty).toBe(false)

    // First edit -> version 1
    store.patchMeta({ ogTitle: 'Undangan Ali & Siti' } as Partial<Draft['meta']>)
    const saveVersion = useBuilder.getState().version
    expect(saveVersion).toBe(1)
    expect(useBuilder.getState().dirty).toBe(true)

    // Mid-flight edit while save is running -> version 2
    store.setSaving(true)
    store.patchMeta({ ogTitle: 'Undangan Ali & Siti Terbaru' } as Partial<Draft['meta']>)
    expect(useBuilder.getState().version).toBe(2)

    // Stale save completes -> saving becomes false, dirty MUST remain true
    store.markSaved(saveVersion)
    expect(useBuilder.getState().saving).toBe(false)
    expect(useBuilder.getState().dirty).toBe(true)

    // Current save completes -> dirty clears to false
    const latestVersion = useBuilder.getState().version
    store.setSaving(true)
    store.markSaved(latestVersion)
    expect(useBuilder.getState().saving).toBe(false)
    expect(useBuilder.getState().dirty).toBe(false)
  })
})
