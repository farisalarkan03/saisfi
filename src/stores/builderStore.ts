import { create } from 'zustand'
import { arrayMove } from '@dnd-kit/sortable'
import { nanoid } from 'nanoid'
import type { InvitationRow, TemplateRow } from '@/types/db'
import type { InvitationMeta, Section, SectionType, Theme } from '@/types/sections'
import { sectionRegistry } from '@/sections/registry'

export type Draft = Pick<
  InvitationRow,
  | 'id'
  | 'slug'
  | 'title'
  | 'template_id'
  | 'theme'
  | 'sections'
  | 'meta'
  | 'wa_message_template'
  | 'is_published'
  | 'event_date'
  | 'plan_code'
  | 'revision_used'
  | 'revision_limit'
  | 'has_published_once'
  | 'auto_scroll'
  | 'auto_scroll_speed'
  | 'qr_checkin_enabled'
>

// Field status/pembayaran: tidak ikut di-undo agar tidak menimpa data server
const NON_EDITABLE: (keyof Draft)[] = [
  'id',
  'plan_code',
  'revision_used',
  'revision_limit',
  'has_published_once',
  'is_published',
]
const HISTORY_LIMIT = 50
const COALESCE_MS = 900

function restoreEditable(current: Draft, snapshot: Draft): Draft {
  const next = { ...snapshot } as Record<string, unknown>
  for (const k of NON_EDITABLE) next[k] = current[k]
  return next as unknown as Draft
}

interface BuilderState {
  past: Draft[]
  future: Draft[]
  undo: () => void
  redo: () => void
  draft: Draft | null
  selectedId: string | null
  dirty: boolean
  saving: boolean
  version: number
  load: (d: Draft) => void
  select: (id: string | null) => void
  reorder: (activeId: string, overId: string) => void
  toggle: (id: string) => void
  remove: (id: string) => void
  add: (type: SectionType) => void
  patchProps: (id: string, patch: Record<string, unknown>) => void
  patchTheme: (patch: Partial<Theme>) => void
  patchMeta: (patch: Partial<InvitationMeta>) => void
  patchDraft: (patch: Partial<Draft>) => void
  applyTemplate: (tpl: TemplateRow) => void
  setSaving: (v: boolean) => void
  markSaved: (savedVersion?: number) => void
}

export const useBuilder = create<BuilderState>((set) => {
  // Ketikan beruntun pada field yang sama digabung menjadi satu langkah undo
  let lastKey: string | null = null
  let lastAt = 0

  const pushPast = (s: BuilderState, key: string | null): Draft[] => {
    if (!s.draft) return s.past
    const now = Date.now()
    const merge = key !== null && key === lastKey && now - lastAt < COALESCE_MS
    lastKey = key
    lastAt = now
    if (merge) return s.past
    return [...s.past, s.draft].slice(-HISTORY_LIMIT)
  }

  const mutate = (fn: (d: Draft) => Draft, key: string | null = null) =>
    set((s) => (s.draft ? { draft: fn(s.draft), dirty: true, version: s.version + 1, past: pushPast(s, key), future: [] } : s))

  return {
    draft: null,
    past: [],
    future: [],
    selectedId: null,
    dirty: false,
    saving: false,
    version: 0,

    load: (draft) => {
      lastKey = null
      set({ draft, past: [], future: [], selectedId: draft.sections[0]?.id ?? null, dirty: false, saving: false, version: 0 })
    },

    undo: () =>
      set((s) => {
        if (!s.draft || s.past.length === 0) return s
        lastKey = null
        const prev = s.past[s.past.length - 1]
        const draft = restoreEditable(s.draft, prev)
        const selectedId = draft.sections.some((x) => x.id === s.selectedId)
          ? s.selectedId
          : (draft.sections[0]?.id ?? null)
        return { draft, selectedId, past: s.past.slice(0, -1), future: [...s.future, s.draft], dirty: true, version: s.version + 1 }
      }),

    redo: () =>
      set((s) => {
        if (!s.draft || s.future.length === 0) return s
        lastKey = null
        const next = s.future[s.future.length - 1]
        const draft = restoreEditable(s.draft, next)
        const selectedId = draft.sections.some((x) => x.id === s.selectedId)
          ? s.selectedId
          : (draft.sections[0]?.id ?? null)
        return { draft, selectedId, future: s.future.slice(0, -1), past: [...s.past, s.draft], dirty: true, version: s.version + 1 }
      }),
    select: (selectedId) => set({ selectedId }),

    reorder: (a, o) =>
      mutate((d) => {
        const from = d.sections.findIndex((s) => s.id === a)
        const to = d.sections.findIndex((s) => s.id === o)
        if (from === -1 || to === -1) return d
        return { ...d, sections: arrayMove(d.sections, from, to) }
      }),

    toggle: (id) =>
      mutate((d) => ({
        ...d,
        sections: d.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
      })),

    remove: (id) =>
      set((state) => {
        if (!state.draft) return state
        const sections = state.draft.sections.filter((s) => s.id !== id)
        const selectedId = state.selectedId === id ? (sections[0]?.id ?? null) : state.selectedId
        return {
          draft: { ...state.draft, sections },
          selectedId,
          dirty: true,
          version: state.version + 1,
          past: pushPast(state, null),
          future: [],
        }
      }),

    add: (type) =>
      set((state) => {
        if (!state.draft) return state
        const def = sectionRegistry[type]
        if (def.singleton && state.draft.sections.some((s) => s.type === type)) return state
        const section = {
          id: nanoid(8),
          type,
          visible: true,
          props: structuredClone(def.defaultProps),
        } as Section
        return {
          draft: { ...state.draft, sections: [...state.draft.sections, section] },
          selectedId: section.id,
          dirty: true,
          version: state.version + 1,
          past: pushPast(state, null),
          future: [],
        }
      }),

    patchProps: (id, patch) =>
      mutate((d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === id ? ({ ...s, props: { ...s.props, ...patch } } as Section) : s,
        ),
      }), `props:${id}:${Object.keys(patch).join(',')}`),

    patchTheme: (patch) =>
      mutate((d) => ({ ...d, theme: { ...d.theme, ...patch } }), `theme:${Object.keys(patch).join(',')}`),
    patchMeta: (patch) =>
      mutate((d) => ({ ...d, meta: { ...d.meta, ...patch } }), `meta:${Object.keys(patch).join(',')}`),
    patchDraft: (patch) => {
      const keys = Object.keys(patch) as (keyof Draft)[]
      // Perubahan status/pembayaran (plan, publish, revisi) tidak masuk riwayat undo
      if (keys.every((k) => NON_EDITABLE.includes(k))) {
        set((s) => (s.draft ? { draft: { ...s.draft, ...patch }, dirty: true, version: s.version + 1 } : s))
        return
      }
      mutate((d) => ({ ...d, ...patch }), `draft:${keys.join(',')}`)
    },

    // Ganti template: tema berganti, isi section TIDAK berubah
    applyTemplate: (tpl) => mutate((d) => ({ ...d, template_id: tpl.id, theme: tpl.default_theme })),

    setSaving: (saving) => set({ saving }),
    markSaved: (savedVersion) =>
      set((s) => ({
        saving: false,
        dirty: savedVersion === undefined || s.version === savedVersion ? false : s.dirty,
      })),
  }
})
