import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type {
  BuilderColumn,
  BuilderSection,
  BuilderWidget,
  DeviceMode,
  PageDocument,
  PageSeo,
  PageSettings,
} from './types'

export type SelectionTarget =
  | { kind: 'section'; sectionId: string }
  | { kind: 'column'; sectionId: string; columnId: string }
  | { kind: 'widget'; sectionId: string; columnId: string; widgetId: string }
  | null

const MAX_HISTORY = 60

function cloneDoc(doc: PageDocument): PageDocument {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(doc)
    } catch {
      // Fallback for non-cloneable values
    }
  }
  return JSON.parse(JSON.stringify(doc)) as PageDocument
}

export function reIdSection(sec: BuilderSection): BuilderSection {
  const copy = JSON.parse(JSON.stringify(sec)) as BuilderSection
  copy.id = `sec_${nanoid(7)}`
  copy.columns = copy.columns.map((col) => ({
    ...col,
    id: `col_${nanoid(7)}`,
    widgets: col.widgets.map((w) => ({ ...w, id: `wid_${nanoid(7)}` })),
  }))
  return copy
}

export function reIdWidget(w: BuilderWidget): BuilderWidget {
  const copy = JSON.parse(JSON.stringify(w)) as BuilderWidget
  copy.id = `wid_${nanoid(7)}`
  return copy
}

export function createEmptyColumn(widthPct = 100, index = 1): BuilderColumn {
  return {
    id: `col_${nanoid(7)}`,
    name: `Kolom ${index}`,
    widthPct,
    align: 'stretch',
    gap: 16,
    widgets: [],
  }
}

export function createEmptySection(colCount = 1): BuilderSection {
  const pct = Math.round((100 / colCount) * 100) / 100
  return {
    id: `sec_${nanoid(7)}`,
    name: 'Section Baru',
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
    background: {
      kind: 'color',
      color: 'transparent',
      overlayColor: '#111315',
      overlayOpacity: 0,
    },
    advanced: {
      paddingY: { desktop: 56, tablet: 44, mobile: 36 },
      paddingX: { desktop: 20, tablet: 20, mobile: 16 },
      animation: 'none',
    },
    columns: Array.from({ length: colCount }, (_, i) => createEmptyColumn(pct, i + 1)),
  }
}

interface EditorState {
  pageId: string | null
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  doc: PageDocument
  seo: PageSeo
  settings: PageSettings
  device: DeviceMode
  zoom: 75 | 90 | 100
  fullscreen: boolean
  selection: SelectionTarget
  clipboardWidget: BuilderWidget | null
  past: PageDocument[]
  future: PageDocument[]
  dirty: boolean
  saving: boolean
  version: number

  initPage: (payload: {
    id: string
    title: string
    slug: string
    status: 'draft' | 'published' | 'archived'
    doc: PageDocument
    seo: PageSeo
    settings: PageSettings
  }) => void

  setDevice: (device: DeviceMode) => void
  setZoom: (zoom: 75 | 90 | 100) => void
  setFullscreen: (v: boolean) => void
  select: (target: SelectionTarget) => void
  setMetaInfo: (patch: { title?: string; slug?: string; status?: 'draft' | 'published' | 'archived' }) => void
  patchSeo: (patch: Partial<PageSeo>) => void
  patchSettings: (patch: Partial<PageSettings>) => void
  setSaving: (v: boolean) => void
  markClean: (savedVersion?: number) => void

  commitDoc: (updater: (draft: PageDocument) => void) => void
  replaceDoc: (nextDoc: PageDocument) => void
  undo: () => void
  redo: () => void

  addSection: (colCount?: number, afterSectionId?: string) => void
  insertSectionTemplate: (sec: BuilderSection, afterSectionId?: string) => void
  duplicateSection: (sectionId: string) => void
  removeSection: (sectionId: string) => void
  moveSection: (fromId: string, toId: string) => void
  setSectionColumns: (sectionId: string, colCount: number) => void
  resizeColumnWidth: (sectionId: string, columnId: string, widthPct: number) => void

  addWidget: (widget: BuilderWidget, sectionId?: string, columnId?: string, index?: number) => void
  moveWidget: (
    widgetId: string,
    targetSectionId: string,
    targetColumnId: string,
    targetIndex?: number,
  ) => void
  duplicateWidget: (widgetId: string) => void
  removeWidget: (widgetId: string) => void
  copySelectedWidget: () => void
  pasteWidget: () => void
}

export const usePageBuilderStore = create<EditorState>((set, get) => ({
  pageId: null,
  title: '',
  slug: '',
  status: 'draft',
  doc: { sections: [] },
  seo: {},
  settings: { showHeader: true, showFooter: true, customCss: '' },
  device: 'desktop',
  zoom: 100,
  fullscreen: false,
  selection: null,
  clipboardWidget: null,
  past: [],
  future: [],
  dirty: false,
  saving: false,
  version: 0,

  initPage: ({ id, title, slug, status, doc, seo, settings }) =>
    set({
      pageId: id,
      title,
      slug,
      status,
      doc: doc?.sections ? cloneDoc(doc) : { sections: [] },
      seo: seo ?? {},
      settings: {
        showHeader: settings?.showHeader ?? true,
        showFooter: settings?.showFooter ?? true,
        customCss: settings?.customCss ?? '',
      },
      selection: null,
      past: [],
      future: [],
      dirty: false,
      saving: false,
      version: 0,
    }),

  setDevice: (device) => set({ device }),
  setZoom: (zoom) => set({ zoom }),
  setFullscreen: (fullscreen) => set({ fullscreen }),
  select: (selection) => set({ selection }),
  setMetaInfo: (patch) => set((s) => ({ ...s, ...patch, dirty: true, version: s.version + 1 })),
  patchSeo: (patch) => set((s) => ({ seo: { ...s.seo, ...patch }, dirty: true, version: s.version + 1 })),
  patchSettings: (patch) =>
    set((s) => ({ settings: { ...s.settings, ...patch }, dirty: true, version: s.version + 1 })),
  setSaving: (saving) => set({ saving }),
  markClean: (savedVersion) =>
    set((s) => ({
      saving: false,
      dirty: savedVersion === undefined || s.version === savedVersion ? false : s.dirty,
    })),

  commitDoc: (updater) => {
    const prev = get().doc
    const next = cloneDoc(prev)
    updater(next)
    set((s) => ({
      doc: next,
      past: [...s.past.slice(-(MAX_HISTORY - 1)), prev],
      future: [],
      dirty: true,
      version: s.version + 1,
    }))
  },

  replaceDoc: (nextDoc) => {
    const prev = cloneDoc(get().doc)
    set((s) => ({
      doc: cloneDoc(nextDoc),
      past: [...s.past.slice(-(MAX_HISTORY - 1)), prev],
      future: [],
      selection: null,
      dirty: true,
      version: s.version + 1,
    }))
  },

  undo: () => {
    const { past, doc, future } = get()
    if (past.length === 0) return
    const previous = past[past.length - 1]
    set((s) => ({
      doc: cloneDoc(previous),
      past: past.slice(0, -1),
      future: [cloneDoc(doc), ...future].slice(0, MAX_HISTORY),
      dirty: true,
      version: s.version + 1,
    }))
  },

  redo: () => {
    const { past, doc, future } = get()
    if (future.length === 0) return
    const next = future[0]
    set((s) => ({
      doc: cloneDoc(next),
      past: [...past, cloneDoc(doc)].slice(-MAX_HISTORY),
      future: future.slice(1),
      dirty: true,
      version: s.version + 1,
    }))
  },

  addSection: (colCount = 1, afterSectionId) => {
    const sec = createEmptySection(colCount)
    get().commitDoc((d) => {
      if (!afterSectionId) {
        d.sections.push(sec)
        return
      }
      const idx = d.sections.findIndex((s) => s.id === afterSectionId)
      if (idx === -1) d.sections.push(sec)
      else d.sections.splice(idx + 1, 0, sec)
    })
    set({ selection: { kind: 'section', sectionId: sec.id } })
  },

  insertSectionTemplate: (secTemplate, afterSectionId) => {
    const sec = reIdSection(secTemplate)
    get().commitDoc((d) => {
      if (!afterSectionId) {
        d.sections.push(sec)
        return
      }
      const idx = d.sections.findIndex((s) => s.id === afterSectionId)
      if (idx === -1) d.sections.push(sec)
      else d.sections.splice(idx + 1, 0, sec)
    })
    set({ selection: { kind: 'section', sectionId: sec.id } })
  },

  duplicateSection: (sectionId) => {
    const target = get().doc.sections.find((s) => s.id === sectionId)
    if (!target || target.locked) return
    const dup = reIdSection(target)
    dup.name = `${target.name} (Salinan)`
    get().commitDoc((d) => {
      const idx = d.sections.findIndex((s) => s.id === sectionId)
      d.sections.splice(idx + 1, 0, dup)
    })
    set({ selection: { kind: 'section', sectionId: dup.id } })
  },

  removeSection: (sectionId) => {
    const target = get().doc.sections.find((s) => s.id === sectionId)
    if (!target || target.locked) return
    get().commitDoc((d) => {
      d.sections = d.sections.filter((s) => s.id !== sectionId)
    })
    set({ selection: null })
  },

  moveSection: (fromId, toId) => {
    if (fromId === toId) return
    get().commitDoc((d) => {
      const oldIdx = d.sections.findIndex((s) => s.id === fromId)
      const newIdx = d.sections.findIndex((s) => s.id === toId)
      if (oldIdx === -1 || newIdx === -1) return
      const [moved] = d.sections.splice(oldIdx, 1)
      d.sections.splice(newIdx, 0, moved)
    })
  },

  setSectionColumns: (sectionId, colCount) => {
    const clamped = Math.max(1, Math.min(4, colCount))
    get().commitDoc((d) => {
      const sec = d.sections.find((s) => s.id === sectionId)
      if (!sec || sec.locked) return
      while (sec.columns.length < clamped) {
        sec.columns.push(createEmptyColumn(100 / clamped, sec.columns.length + 1))
      }
      while (sec.columns.length > clamped) {
        const popped = sec.columns.pop()
        if (popped && popped.widgets.length > 0) {
          sec.columns[sec.columns.length - 1].widgets.push(...popped.widgets)
        }
      }
      const pct = Math.round((100 / clamped) * 100) / 100
      sec.columns.forEach((c, idx) => {
        c.widthPct = pct
        if (!c.name) c.name = `Kolom ${idx + 1}`
      })
    })
  },

  resizeColumnWidth: (sectionId, columnId, widthPct) => {
    const cleanPct = Math.max(15, Math.min(85, Math.round(widthPct)))
    get().commitDoc((d) => {
      const sec = d.sections.find((s) => s.id === sectionId)
      if (!sec || sec.columns.length < 2) return
      const idx = sec.columns.findIndex((c) => c.id === columnId)
      if (idx === -1) return
      const neighborIdx = idx < sec.columns.length - 1 ? idx + 1 : idx - 1
      const totalPair = sec.columns[idx].widthPct + sec.columns[neighborIdx].widthPct
      const nextNeighbor = Math.max(15, totalPair - cleanPct)
      sec.columns[idx].widthPct = totalPair - nextNeighbor
      sec.columns[neighborIdx].widthPct = nextNeighbor
    })
  },

  addWidget: (widget, sectionId, columnId, index) => {
    const w = reIdWidget(widget)
    let placedSecId = sectionId ?? ''
    let placedColId = columnId ?? ''

    get().commitDoc((d) => {
      if (d.sections.length === 0) {
        const fresh = createEmptySection(1)
        d.sections.push(fresh)
        placedSecId = fresh.id
        placedColId = fresh.columns[0].id
      }

      const sec =
        d.sections.find((s) => s.id === placedSecId) ??
        d.sections[d.sections.length - 1]
      placedSecId = sec.id
      const col =
        sec.columns.find((c) => c.id === placedColId) ??
        sec.columns[0]
      placedColId = col.id

      if (typeof index === 'number' && index >= 0 && index <= col.widgets.length) {
        col.widgets.splice(index, 0, w)
      } else {
        col.widgets.push(w)
      }
    })

    set({
      selection: {
        kind: 'widget',
        sectionId: placedSecId,
        columnId: placedColId,
        widgetId: w.id,
      },
    })
  },

  moveWidget: (widgetId, targetSectionId, targetColumnId, targetIndex) => {
    get().commitDoc((d) => {
      let extracted: BuilderWidget | null = null
      for (const s of d.sections) {
        for (const c of s.columns) {
          const idx = c.widgets.findIndex((w) => w.id === widgetId)
          if (idx !== -1) {
            if (c.widgets[idx].locked) return
            ;[extracted] = c.widgets.splice(idx, 1)
            break
          }
        }
        if (extracted) break
      }
      if (!extracted) return

      const dstSec = d.sections.find((s) => s.id === targetSectionId)
      const dstCol = dstSec?.columns.find((c) => c.id === targetColumnId)
      if (!dstCol) return

      if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= dstCol.widgets.length) {
        dstCol.widgets.splice(targetIndex, 0, extracted)
      } else {
        dstCol.widgets.push(extracted)
      }
    })
  },

  duplicateWidget: (widgetId) => {
    let newSelection: SelectionTarget = null
    get().commitDoc((d) => {
      for (const s of d.sections) {
        for (const c of s.columns) {
          const idx = c.widgets.findIndex((w) => w.id === widgetId)
          if (idx !== -1) {
            const copy = reIdWidget(c.widgets[idx])
            copy.name = `${copy.name} (Salinan)`
            c.widgets.splice(idx + 1, 0, copy)
            newSelection = { kind: 'widget', sectionId: s.id, columnId: c.id, widgetId: copy.id }
            return
          }
        }
      }
    })
    if (newSelection) set({ selection: newSelection })
  },

  removeWidget: (widgetId) => {
    get().commitDoc((d) => {
      for (const s of d.sections) {
        for (const c of s.columns) {
          const w = c.widgets.find((x) => x.id === widgetId)
          if (w?.locked) return
          c.widgets = c.widgets.filter((x) => x.id !== widgetId)
        }
      }
    })
    set({ selection: null })
  },

  copySelectedWidget: () => {
    const sel = get().selection
    if (!sel || sel.kind !== 'widget') return
    const sec = get().doc.sections.find((s) => s.id === sel.sectionId)
    const col = sec?.columns.find((c) => c.id === sel.columnId)
    const wid = col?.widgets.find((w) => w.id === sel.widgetId)
    if (wid) set({ clipboardWidget: reIdWidget(wid) })
  },

  pasteWidget: () => {
    const clip = get().clipboardWidget
    if (!clip) return
    const sel = get().selection
    if (sel?.kind === 'widget') {
      get().addWidget(clip, sel.sectionId, sel.columnId)
    } else if (sel?.kind === 'column') {
      get().addWidget(clip, sel.sectionId, sel.columnId)
    } else if (sel?.kind === 'section') {
      get().addWidget(clip, sel.sectionId)
    } else {
      get().addWidget(clip)
    }
  },
}))
