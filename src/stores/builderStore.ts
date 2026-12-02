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

interface BuilderState {
  draft: Draft | null
  selectedId: string | null
  dirty: boolean
  saving: boolean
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
  markSaved: () => void
}

export const useBuilder = create<BuilderState>((set) => {
  const mutate = (fn: (d: Draft) => Draft) =>
    set((s) => (s.draft ? { draft: fn(s.draft), dirty: true } : s))

  return {
    draft: null,
    selectedId: null,
    dirty: false,
    saving: false,

    load: (draft) => set({ draft, selectedId: draft.sections[0]?.id ?? null, dirty: false, saving: false }),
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
        }
      }),

    patchProps: (id, patch) =>
      mutate((d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === id ? ({ ...s, props: { ...s.props, ...patch } } as Section) : s,
        ),
      })),

    patchTheme: (patch) => mutate((d) => ({ ...d, theme: { ...d.theme, ...patch } })),
    patchMeta: (patch) => mutate((d) => ({ ...d, meta: { ...d.meta, ...patch } })),
    patchDraft: (patch) => mutate((d) => ({ ...d, ...patch })),

    // Ganti template: tema berganti, isi section TIDAK berubah
    applyTemplate: (tpl) => mutate((d) => ({ ...d, template_id: tpl.id, theme: tpl.default_theme })),

    setSaving: (saving) => set({ saving }),
    markSaved: () => set({ dirty: false, saving: false }),
  }
})
