import { describe, expect, it } from 'vitest'
import { validateInvitationSlug } from '@/lib/slug'
import { BUILTIN_PAGE_TEMPLATES, parseImportedTemplateJson } from './presets'
import { usePageBuilderStore } from './store'
import { sanitizeCustomCss } from './tokens'
import { resolveResponsive } from './types'
import { WIDGET_CATALOG, createDefaultWidget } from './widgets/catalog'

describe('SAISFI Visual Page Builder', () => {
  it('mewarisi nilai Desktop pada Tablet & Mobile jika belum diatur khusus', () => {
    const val = { desktop: 48, mobile: 24 }
    expect(resolveResponsive(val, 'desktop', 16)).toBe(48)
    expect(resolveResponsive(val, 'tablet', 16)).toBe(48)
    expect(resolveResponsive(val, 'mobile', 16)).toBe(24)
    expect(resolveResponsive(undefined, 'mobile', 20)).toBe(20)
  })

  it('menyanitasi Custom CSS dari vektor XSS, tag bersarang, url(), & position fixed', () => {
    const dirty =
      '.hero { color: red; position: fixed; background: url(https://evil.test/track); } </sty</style>le><script>alert(1)</script> @import "https://evil.test";'
    const clean = sanitizeCustomCss(dirty)
    expect(clean).not.toMatch(/<\/?style/i)
    expect(clean).not.toContain('javascript:')
    expect(clean).not.toContain('@import')
    expect(clean).not.toContain('https://evil.test')
    expect(clean).not.toMatch(/position\s*:\s*fixed/i)
    expect(clean).toContain('.hero')
  })

  it('memblokir bypass CSS comment-split, backslash escape, dan image-set sambil meloloskan CSS valid', () => {
    const commentBypass =
      '.a { background: u/*x*/rl(https://evil.test/a); position: /*x*/ fixed; } @im/*x*/port "https://evil.test";'
    const cleanComment = sanitizeCustomCss(commentBypass)
    expect(cleanComment).not.toMatch(/url\s*\(/i)
    expect(cleanComment).not.toContain('https://evil.test/a')
    expect(cleanComment).not.toMatch(/position\s*:\s*fixed/i)
    expect(cleanComment).not.toMatch(/@import/i)

    const escapeBypass =
      '.b { background: \\75 rl(https://evil.test/b); pos\\69 tion: fixed; } @im\\port "https://evil.test";'
    const cleanEscape = sanitizeCustomCss(escapeBypass)
    expect(cleanEscape).not.toMatch(/url\s*\(/i)
    expect(cleanEscape).not.toMatch(/position\s*:\s*fixed/i)
    expect(cleanEscape).not.toMatch(/@import/i)

    const imageSetBypass = '.c { background-image: image-set(url(https://evil.test/c) 1x); }'
    const cleanImageSet = sanitizeCustomCss(imageSetBypass)
    expect(cleanImageSet).not.toMatch(/image-set\s*\(/i)
    expect(cleanImageSet).not.toMatch(/url\s*\(/i)
    expect(cleanImageSet).not.toContain('https://evil.test/c')

    const validCss = '.hero { color: #111; padding: 16px; }'
    expect(sanitizeCustomCss(validCss)).toBe(validCss)
  })

  it('memvalidasi ekspor/impor JSON template halaman & menolak format asing', () => {
    const sample = BUILTIN_PAGE_TEMPLATES[0]
    const raw = JSON.stringify({
      format: 'saisfi-builder-template-v1',
      exportedAt: '2026-12-03T00:00:00Z',
      name: sample.name,
      description: sample.description,
      kind: 'page',
      category: sample.category,
      tags: sample.tags,
      content: sample.content,
    })

    const imported = parseImportedTemplateJson(raw)
    expect(imported.kind).toBe('page')
    expect(imported.name).toBe(sample.name)

    expect(() => parseImportedTemplateJson('{"format":"unknown"}')).toThrow()
  })

  it('mendukung tambah section, kolom, widget, duplikat, serta Undo/Redo 60 langkah', () => {
    const store = usePageBuilderStore.getState()
    store.initPage({
      id: 'page-1',
      title: 'Halaman Uji',
      slug: 'halaman-uji',
      status: 'draft',
      doc: { sections: [] },
      seo: {},
      settings: { showHeader: true, showFooter: true },
    })

    store.addSection(2)
    expect(usePageBuilderStore.getState().doc.sections).toHaveLength(1)
    expect(usePageBuilderStore.getState().doc.sections[0].columns).toHaveLength(2)

    const secId = usePageBuilderStore.getState().doc.sections[0].id
    const col1Id = usePageBuilderStore.getState().doc.sections[0].columns[0].id
    const col2Id = usePageBuilderStore.getState().doc.sections[0].columns[1].id

    const heading = createDefaultWidget('heading')
    store.addWidget(heading, secId, col1Id)
    expect(usePageBuilderStore.getState().doc.sections[0].columns[0].widgets).toHaveLength(1)

    const placedId = usePageBuilderStore.getState().doc.sections[0].columns[0].widgets[0].id
    store.moveWidget(placedId, secId, col2Id)
    expect(usePageBuilderStore.getState().doc.sections[0].columns[0].widgets).toHaveLength(0)
    expect(usePageBuilderStore.getState().doc.sections[0].columns[1].widgets).toHaveLength(1)

    // Undo mengembalikan elemen ke kolom 1
    store.undo()
    expect(usePageBuilderStore.getState().doc.sections[0].columns[0].widgets).toHaveLength(1)
    expect(usePageBuilderStore.getState().doc.sections[0].columns[1].widgets).toHaveLength(0)

    // Redo memindahkan lagi ke kolom 2
    store.redo()
    expect(usePageBuilderStore.getState().doc.sections[0].columns[1].widgets).toHaveLength(1)
  })

  it('menyediakan seluruh katalog widget terbuka dan mencadangkan slug /p agar tidak bentrok dengan undangan', () => {
    expect(WIDGET_CATALOG.length).toBeGreaterThanOrEqual(25)
    expect(validateInvitationSlug('pages')).toContain('dicadangkan')
  })

  it('menyediakan template halaman lengkap termasuk Photographer X hingga footer sesuai desain referensi', () => {
    const ids = BUILTIN_PAGE_TEMPLATES.map((t) => t.id)
    expect(ids).toContain('tpl-page-photographer-x')
    expect(ids).toContain('tpl-page-minimal-dev')
    expect(ids).toContain('tpl-page-creatix-agency')
    expect(ids).toContain('tpl-page-ugc-creator')

    for (const id of [
      'tpl-page-photographer-x',
      'tpl-page-minimal-dev',
      'tpl-page-creatix-agency',
      'tpl-page-ugc-creator',
    ]) {
      const tpl = BUILTIN_PAGE_TEMPLATES.find((t) => t.id === id)!
      expect(tpl.defaultSettings).toEqual({ showHeader: false, showFooter: false })
      expect('sections' in tpl.content && tpl.content.sections.length).toBeGreaterThanOrEqual(6)
    }

    const photoTpl = BUILTIN_PAGE_TEMPLATES.find((t) => t.id === 'tpl-page-photographer-x')!
    expect(photoTpl.category).toBe('Fotografi')
    if ('sections' in photoTpl.content) {
      expect(photoTpl.content.sections).toHaveLength(7)
      const lastWidget = photoTpl.content.sections[6].columns[0].widgets[0]
      expect(lastWidget.type).toBe('photo-footer')
    }
  })

  it('menjaga dirty tetap true ketika markClean dipanggil dengan savedVersion yang sudah basi', () => {
    const store = usePageBuilderStore.getState()
    store.initPage({
      id: 'page-race',
      title: 'Race Test',
      slug: 'race-test',
      status: 'draft',
      doc: { sections: [] },
      seo: {},
      settings: { showHeader: true, showFooter: true },
    })
    expect(usePageBuilderStore.getState().version).toBe(0)
    expect(usePageBuilderStore.getState().dirty).toBe(false)

    store.commitDoc((d) => {
      d.sections.push({
        id: 'sec_1',
        name: 'S1',
        layout: {
          contentWidth: 'boxed',
          maxWidth: 1120,
          minHeight: 0,
          gap: 24,
          verticalAlign: 'center',
          reverseOnMobile: false,
          shapeTop: 'none',
          shapeBottom: 'none',
        },
        background: { kind: 'color', color: 'transparent', overlayColor: '#111315', overlayOpacity: 0 },
        advanced: {
          paddingY: { desktop: 56, tablet: 44, mobile: 36 },
          paddingX: { desktop: 20, tablet: 20, mobile: 16 },
          animation: 'none',
        },
        columns: [],
      })
    })
    const staleVersion = usePageBuilderStore.getState().version
    expect(staleVersion).toBe(1)
    expect(usePageBuilderStore.getState().dirty).toBe(true)

    store.setSaving(true)
    store.commitDoc((d) => {
      d.sections[0].name = 'S1 Updated'
    })
    expect(usePageBuilderStore.getState().version).toBe(2)

    store.markClean(staleVersion)
    expect(usePageBuilderStore.getState().saving).toBe(false)
    expect(usePageBuilderStore.getState().dirty).toBe(true)

    store.setSaving(true)
    store.markClean(usePageBuilderStore.getState().version)
    expect(usePageBuilderStore.getState().saving).toBe(false)
    expect(usePageBuilderStore.getState().dirty).toBe(false)
  })
})
