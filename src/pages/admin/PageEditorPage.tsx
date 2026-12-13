import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  Check,
  Columns2,
  Columns3,
  Columns4,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FolderHeart,
  Globe,
  GripVertical,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  PanelsTopLeft,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Square,
  Tablet,
  Trash2,
  Undo2,
  Unlock,
  X,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { supabase } from '@/lib/supabase'
import InspectorPanel from '@/pageBuilder/InspectorPanel'
import MediaLibraryModal from '@/pageBuilder/MediaLibraryModal'
import { ShapeDivider, sectionBackgroundStyle } from '@/pageBuilder/PageRenderer'
import { reIdSection, usePageBuilderStore } from '@/pageBuilder/store'
import TemplateLibraryModal, { SaveTemplateModal } from '@/pageBuilder/TemplateLibraryModal'
import { BUILDER_ROOT_CSS_VARS, sanitizeCustomCss } from '@/pageBuilder/tokens'
import {
  resolveResponsive,
  type BuilderColumn,
  type BuilderPageRow,
  type BuilderSection,
  type BuilderWidget,
  type DeviceMode,
  type PageDocument,
  type PageRevision,
  type WidgetCategory,
  type WidgetType,
} from '@/pageBuilder/types'
import {
  WIDGET_CATALOG,
  WIDGET_CATEGORY_LABELS,
  WIDGET_META_MAP,
  createDefaultWidget,
  type WidgetMeta,
} from '@/pageBuilder/widgets/catalog'
import WidgetView from '@/pageBuilder/widgets/WidgetView'

type LeftTab = 'elements' | 'navigator'
type MobilePane = 'elements' | 'canvas' | 'inspector'

interface ActiveDragState {
  kind: 'catalog-widget' | 'canvas-widget' | 'canvas-section'
  label: string
  widgetType?: WidgetType
  widgetId?: string
  sectionId?: string
}

export default function PageEditorPage() {
  const { id } = useParams<{ id: string }>()

  const {
    pageId,
    title,
    slug,
    status,
    doc,
    seo,
    settings,
    device,
    zoom,
    fullscreen,
    selection,
    past,
    future,
    dirty,
    saving,
    initPage,
    setDevice,
    setZoom,
    setFullscreen,
    select,
    setMetaInfo,
    patchSeo,
    patchSettings,
    setSaving,
    markClean,
    commitDoc,
    replaceDoc,
    undo,
    redo,
    addSection,
    insertSectionTemplate,
    duplicateSection,
    removeSection,
    moveSection,
    setSectionColumns,
    addWidget,
    moveWidget,
    duplicateWidget,
    removeWidget,
    copySelectedWidget,
    pasteWidget,
  } = usePageBuilderStore()

  const [loadingPage, setLoadingPage] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [revisions, setRevisions] = useState<PageRevision[]>([])
  const [toast, setToast] = useState<{ tone: 'info' | 'warn' | 'ok'; text: string } | null>(null)

  const [leftTab, setLeftTab] = useState<LeftTab>('elements')
  const [mobilePane, setMobilePane] = useState<MobilePane>('canvas')
  const [editSheet, setEditSheet] = useState(false)
  const [widgetQuery, setWidgetQuery] = useState('')

  const handleCanvasSelect = useCallback(
    (sel: ReturnType<typeof usePageBuilderStore.getState>['selection']) => {
      if (!sel) {
        select(null)
        setEditSheet(false)
        return
      }
      const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 1024
      if (isMobileViewport) {
        // Di layar HP/tablet, ketuk area mana pun pada section langsung menampilkan semua konten section yang bisa diedit (seperti Invitation Builder)
        select({ kind: 'section', sectionId: sel.sectionId })
        setEditSheet(true)
        setMobilePane('canvas')
        return
      }
      select(sel)
    },
    [select],
  )

  // Modals
  const [mediaCallback, setMediaCallback] = useState<((url: string) => void) | null>(null)
  const [tplModalMode, setTplModalMode] = useState<{ open: boolean; kind: 'page' | 'section'; afterSectionId?: string }>({
    open: false,
    kind: 'page',
  })
  const [saveTplTarget, setSaveTplTarget] = useState<
    | { kind: 'page'; content: PageDocument; defaultName: string }
    | { kind: 'section'; content: BuilderSection; defaultName: string }
    | null
  >(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Drag & drop state
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null)
  const [overTargetId, setOverTargetId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )

  const showToast = useCallback((text: string, tone: 'info' | 'warn' | 'ok' = 'info') => {
    setToast({ text, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  // Load page row
  useEffect(() => {
    let active = true
    async function load() {
      if (!id) return
      setLoadingPage(true)
      setLoadError(null)
      const { data, error } = await supabase
        .from('builder_pages')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (!active) return
      if (error || !data) {
        setLoadError(error?.message ?? 'Halaman tidak ditemukan atau akses ditolak.')
        setLoadingPage(false)
        return
      }

      const row = data as BuilderPageRow
      initPage({
        id: row.id,
        title: row.title,
        slug: row.slug,
        status: row.status,
        doc: row.draft_data ?? { sections: [] },
        seo: row.seo ?? {},
        settings: row.settings ?? { showHeader: true, showFooter: true, customCss: '' },
      })
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setDevice('mobile')
      }
      setRevisions(Array.isArray(row.revisions) ? row.revisions : [])
      setLoadingPage(false)
    }
    load()
    return () => {
      active = false
    }
  }, [id, initPage, setDevice])

  // Persist draft (manual or autosave)
  const saveDraft = useCallback(
    async (opts?: { snapshotLabel?: string; silent?: boolean }) => {
      const state = usePageBuilderStore.getState()
      if (!state.pageId) return
      setSaving(true)

      let nextRevisions = revisions
      if (opts?.snapshotLabel) {
        const snap: PageRevision = {
          id: `rev_${nanoid(7)}`,
          label: opts.snapshotLabel,
          savedAt: new Date().toISOString(),
          data: JSON.parse(JSON.stringify(state.doc)) as PageDocument,
        }
        nextRevisions = [snap, ...revisions].slice(0, 15)
        setRevisions(nextRevisions)
      }

      const { error } = await supabase
        .from('builder_pages')
        .update({
          title: state.title.trim() || 'Halaman Tanpa Judul',
          draft_data: state.doc,
          seo: state.seo,
          settings: state.settings,
          revisions: nextRevisions,
        })
        .eq('id', state.pageId)

      if (error) {
        setSaving(false)
        showToast(`Gagal menyimpan: ${error.message}`, 'warn')
        return
      }

      markClean()
      if (!opts?.silent) {
        showToast('Draf berhasil disimpan', 'ok')
      }
    },
    [markClean, revisions, setSaving, showToast],
  )

  // Publish / Update live page (draft -> published_data)
  const handlePublish = useCallback(async () => {
    const state = usePageBuilderStore.getState()
    if (!state.pageId) return
    setSaving(true)

    const snap: PageRevision = {
      id: `rev_${nanoid(7)}`,
      label: 'Tayang Publik',
      savedAt: new Date().toISOString(),
      data: JSON.parse(JSON.stringify(state.doc)) as PageDocument,
    }
    const nextRevisions = [snap, ...revisions].slice(0, 15)

    const { error } = await supabase
      .from('builder_pages')
      .update({
        title: state.title.trim() || 'Halaman Tanpa Judul',
        status: 'published',
        draft_data: state.doc,
        published_data: state.doc,
        published_at: new Date().toISOString(),
        seo: state.seo,
        settings: state.settings,
        revisions: nextRevisions,
      })
      .eq('id', state.pageId)

    if (error) {
      setSaving(false)
      showToast(`Gagal menayangkan halaman: ${error.message}`, 'warn')
      return
    }

    setRevisions(nextRevisions)
    setMetaInfo({ status: 'published' })
    markClean()
    showToast(`Halaman tayang di /p/${state.slug}`, 'ok')
  }, [markClean, revisions, setMetaInfo, setSaving, showToast])

  const handleUnpublish = useCallback(async () => {
    if (!pageId) return
    setSaving(true)
    const { error } = await supabase
      .from('builder_pages')
      .update({ status: 'draft' })
      .eq('id', pageId)
    if (!error) {
      setMetaInfo({ status: 'draft' })
      markClean()
      showToast('Halaman ditarik menjadi Draf (tidak tampil publik)', 'info')
    } else {
      setSaving(false)
    }
  }, [markClean, pageId, setMetaInfo, setSaving, showToast])

  // Debounced autosave to draft_data
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!dirty || !pageId || loadingPage) return
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current)
    autosaveTimer.current = setTimeout(() => {
      saveDraft({ silent: true })
    }, 3500)
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current)
    }
  }, [dirty, doc, seo, settings, title, pageId, loadingPage, saveDraft])

  // Dirty guard before leaving browser tab
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!usePageBuilderStore.getState().dirty) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const target = e.target as HTMLElement | null
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveDraft({ snapshotLabel: 'Simpan Manual' })
        return
      }

      if (inEditable) return

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
        return
      }
      if (mod && e.key.toLowerCase() === 'd') {
        const sel = usePageBuilderStore.getState().selection
        if (!sel) return
        e.preventDefault()
        if (sel.kind === 'widget') duplicateWidget(sel.widgetId)
        else if (sel.kind === 'section') duplicateSection(sel.sectionId)
        return
      }
      if (mod && e.key.toLowerCase() === 'c') {
        copySelectedWidget()
        return
      }
      if (mod && e.key.toLowerCase() === 'v') {
        if (usePageBuilderStore.getState().clipboardWidget) {
          e.preventDefault()
          pasteWidget()
        }
        return
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const sel = usePageBuilderStore.getState().selection
        if (!sel) return
        e.preventDefault()
        if (sel.kind === 'widget') removeWidget(sel.widgetId)
        else if (sel.kind === 'section') removeSection(sel.sectionId)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    copySelectedWidget,
    duplicateSection,
    duplicateWidget,
    pasteWidget,
    redo,
    removeSection,
    removeWidget,
    saveDraft,
    undo,
  ])

  // Quick click-to-insert widget (no-mouse fallback)
  function handleQuickInsertWidget(type: WidgetType) {
    const w = createDefaultWidget(type)
    if (selection?.kind === 'column') {
      addWidget(w, selection.sectionId, selection.columnId)
    } else if (selection?.kind === 'widget') {
      addWidget(w, selection.sectionId, selection.columnId)
    } else if (selection?.kind === 'section') {
      addWidget(w, selection.sectionId)
    } else {
      addWidget(w)
    }
    setMobilePane('canvas')
    setEditSheet(true)
  }

  // Drag & Drop handlers
  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current as Record<string, unknown> | undefined
    if (!data) return
    if (data.kind === 'catalog-widget') {
      const wt = data.widgetType as WidgetType
      setActiveDrag({
        kind: 'catalog-widget',
        widgetType: wt,
        label: WIDGET_META_MAP[wt]?.name ?? wt,
      })
    } else if (data.kind === 'canvas-widget') {
      setActiveDrag({
        kind: 'canvas-widget',
        widgetId: String(data.widgetId),
        label: String(data.label ?? 'Elemen'),
      })
    } else if (data.kind === 'canvas-section') {
      setActiveDrag({
        kind: 'canvas-section',
        sectionId: String(data.sectionId),
        label: String(data.label ?? 'Section'),
      })
    }
  }

  function handleDragOver(event: DragOverEvent) {
    setOverTargetId(event.over ? String(event.over.id) : null)
  }

  function handleDragEnd(event: DragEndEvent) {
    const dragInfo = activeDrag
    setActiveDrag(null)
    setOverTargetId(null)

    const { over } = event
    if (!dragInfo || !over) {
      if (dragInfo?.kind === 'catalog-widget') {
        showToast('Arahkan dan lepaskan elemen di dalam salah satu kolom kanvas.', 'warn')
      }
      return
    }

    const overData = over.data.current as Record<string, unknown> | undefined
    if (!overData) return

    // 1. Reorder Section
    if (dragInfo.kind === 'canvas-section' && dragInfo.sectionId) {
      const targetSecId = String(overData.sectionId ?? '')
      if (!targetSecId) {
        showToast('Section hanya dapat dipindahkan ke posisi section lain.', 'warn')
        return
      }
      moveSection(dragInfo.sectionId, targetSecId)
      return
    }

    // 2. Drop Catalog Widget or Canvas Widget into Column / Widget Slot
    if (overData.kind !== 'column-drop' && overData.kind !== 'widget-drop') {
      showToast('Posisi tidak valid — lepaskan elemen di dalam kolom.', 'warn')
      return
    }

    const targetSecId = String(overData.sectionId)
    const targetColId = String(overData.columnId)
    const targetSec = doc.sections.find((s) => s.id === targetSecId)
    if (targetSec?.locked) {
      showToast('Section tujuan sedang dikunci. Buka kunci terlebih dahulu untuk menambah elemen.', 'warn')
      return
    }

    const targetIndex =
      overData.kind === 'widget-drop' && typeof overData.index === 'number'
        ? overData.index
        : undefined

    if (dragInfo.kind === 'catalog-widget' && dragInfo.widgetType) {
      const fresh = createDefaultWidget(dragInfo.widgetType)
      addWidget(fresh, targetSecId, targetColId, targetIndex)
      return
    }

    if (dragInfo.kind === 'canvas-widget' && dragInfo.widgetId) {
      moveWidget(dragInfo.widgetId, targetSecId, targetColId, targetIndex)
    }
  }

  const groupedCatalog = useMemo(() => {
    const q = widgetQuery.trim().toLowerCase()
    const filtered = q
      ? WIDGET_CATALOG.filter(
          (w) =>
            w.name.toLowerCase().includes(q) ||
            w.type.toLowerCase().includes(q) ||
            WIDGET_CATEGORY_LABELS[w.category].toLowerCase().includes(q),
        )
      : WIDGET_CATALOG

    const groups: Record<WidgetCategory, WidgetMeta[]> = {
      basic: [],
      content: [],
      interactive: [],
      saisfi: [],
    }
    for (const item of filtered) {
      groups[item.category].push(item)
    }
    return groups
  }, [widgetQuery])

  if (loadingPage) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
        <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FB] p-6 text-center">
        <div className="max-w-md rounded-3xl border border-black/5 bg-white p-8 shadow-sm">
          <AlertCircle size={32} className="mx-auto text-rose-500" />
          <h2 className="mt-3 text-base font-bold text-[#111315]">Tidak Dapat Membuka Editor</h2>
          <p className="mt-1.5 text-xs text-neutral-600">{loadError}</p>
          <Link
            to={getAppRoutes().pages}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-5 py-2 text-xs font-bold text-white"
          >
            <ArrowLeft size={14} /> Kembali ke Daftar Halaman
          </Link>
        </div>
      </div>
    )
  }

  const canvasMaxWidth =
    device === 'mobile' ? '390px' : device === 'tablet' ? '768px' : '100%'
  const safeCustomCss = sanitizeCustomCss(settings?.customCss)

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-dvh flex-col overflow-hidden bg-[#ECEFF4] text-[#111315]">
        {/* ═════════ TOP TOOLBAR ═════════ */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-black/[0.06] bg-white px-3 shadow-[0_1px_6px_rgba(0,0,0,0.03)] sm:px-4">
          {/* Left: Back + Title + Status */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to={getAppRoutes().pages}
              title="Kembali ke Daftar Halaman"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-700 transition hover:bg-neutral-100"
            >
              <ArrowLeft size={15} />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <input
                  value={title}
                  onChange={(e) => setMetaInfo({ title: e.target.value })}
                  aria-label="Judul halaman"
                  className="w-32 truncate rounded-md px-1.5 py-0.5 text-xs font-bold text-[#111315] hover:bg-neutral-100 focus:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] sm:w-48"
                />
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-block ${
                    status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-700'
                      : 'bg-[#1E7AD2]/15 text-[#1E7AD2]'
                  }`}
                >
                  {status === 'published' ? 'Tayang' : 'Draf'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 px-1.5 text-[10px] text-neutral-400">
                <span className="truncate">/p/{slug}</span>
                <span>·</span>
                <span>
                  {saving ? 'Menyimpan…' : dirty ? 'Belum disimpan' : 'Tersimpan'}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Undo/Redo + Device Switcher + Zoom + Fullscreen */}
          <div className="hidden items-center gap-1.5 xl:flex">
            <div className="flex items-center rounded-full border border-neutral-200 bg-[#F6F8FB] p-0.5">
              <button
                type="button"
                disabled={past.length === 0}
                onClick={undo}
                title="Undo (Ctrl/Cmd+Z)"
                className="rounded-full p-1.5 text-neutral-700 transition hover:bg-white disabled:opacity-35"
              >
                <Undo2 size={14} />
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={redo}
                title="Redo (Ctrl/Cmd+Shift+Z)"
                className="rounded-full p-1.5 text-neutral-700 transition hover:bg-white disabled:opacity-35"
              >
                <Redo2 size={14} />
              </button>
            </div>

            {/* Device Switcher */}
            <div className="flex items-center rounded-full border border-neutral-200 bg-[#F6F8FB] p-0.5">
              {(
                [
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'HP', icon: Smartphone },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDevice(d.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    device === d.id
                      ? 'bg-[#111315] text-white shadow-2xs'
                      : 'text-neutral-600 hover:text-[#111315]'
                  }`}
                >
                  <d.icon size={13} />
                  <span>{d.label}</span>
                </button>
              ))}
            </div>

            {/* Zoom */}
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value) as 75 | 90 | 100)}
              aria-label="Zoom kanvas"
              className="rounded-full border border-neutral-200 bg-[#F6F8FB] px-2.5 py-1 text-[11px] font-semibold text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]"
            >
              <option value={100}>100%</option>
              <option value={90}>90%</option>
              <option value={75}>75%</option>
            </select>

            <button
              type="button"
              onClick={() => setFullscreen(!fullscreen)}
              title={fullscreen ? 'Tampilkan Panel Samping' : 'Layar Penuh Kanvas'}
              className={`rounded-full border p-1.5 transition ${
                fullscreen
                  ? 'border-[#111315] bg-[#111315] text-white'
                  : 'border-neutral-200 bg-[#F6F8FB] text-neutral-700 hover:bg-neutral-200/70'
              }`}
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>

          {/* Right: Templates, Media, Settings/Revisions, Preview, Save, Publish */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTplModalMode({ open: true, kind: 'page' })}
              title="Pustaka Template"
              className="hidden items-center gap-1 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 md:inline-flex"
            >
              <FolderHeart size={13} className="text-[#1E7AD2]" />
              Template
            </button>

            <button
              type="button"
              onClick={() =>
                setSaveTplTarget({
                  kind: 'page',
                  content: doc,
                  defaultName: `Template ${title}`,
                })
              }
              title="Simpan Halaman sebagai Template"
              className="hidden rounded-full border border-neutral-200 p-1.5 text-neutral-700 hover:bg-neutral-50 lg:inline-flex"
            >
              <BookmarkPlus size={14} />
            </button>

            <button
              type="button"
              onClick={() => setMediaCallback(() => () => {})}
              title="Pustaka Media"
              className="hidden rounded-full border border-neutral-200 p-1.5 text-neutral-700 hover:bg-neutral-50 lg:inline-flex"
            >
              <ImageIcon size={14} />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="SEO, Pengaturan Halaman & Riwayat Revisi"
              className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              <Settings size={13} />
              <span className="hidden sm:inline">SEO & Revisi</span>
            </button>

            <a
              href={publicUrl(`/p/${slug}?preview=1`)}
              target="_blank"
              rel="noreferrer"
              title="Pratinjau di tab baru"
              className="hidden items-center gap-1 rounded-full border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 sm:inline-flex"
            >
              <ExternalLink size={13} />
              Pratinjau
            </a>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveDraft({ snapshotLabel: 'Simpan Manual' })}
              className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-[#F6F8FB] px-3 py-1.5 text-xs font-bold text-[#111315] hover:bg-neutral-200/70 disabled:opacity-50"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              <span className="hidden sm:inline">Simpan</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-xs font-extrabold text-[#111315] shadow-2xs transition hover:brightness-95 disabled:opacity-50"
            >
              <Globe size={13} />
              <span>{status === 'published' ? 'Perbarui Tayang' : 'Tayangkan'}</span>
            </button>
          </div>
        </header>

        {/* TOAST BANNER */}
        {toast && (
          <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-lg ${
                toast.tone === 'warn'
                  ? 'bg-rose-600 text-white'
                  : toast.tone === 'ok'
                    ? 'bg-[#111315] text-[#D9F95F]'
                    : 'bg-[#1E7AD2] text-white'
              }`}
            >
              {toast.tone === 'ok' ? <Check size={13} /> : <AlertCircle size={13} />}
              {toast.text}
            </div>
          </div>
        )}

        {/* ═════════ 3-PANEL BODY ═════════ */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* LEFT PANEL: WIDGET LIBRARY + NAVIGATOR */}
          {!fullscreen && (
            <aside
              className={`w-full shrink-0 flex-col border-r border-black/[0.06] bg-white lg:flex lg:w-72 ${
                mobilePane === 'elements' ? 'flex' : 'hidden'
              }`}
            >
              {/* Tabs */}
              <div className="grid grid-cols-2 border-b border-neutral-100 p-1.5">
                <button
                  type="button"
                  onClick={() => setLeftTab('elements')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    leftTab === 'elements'
                      ? 'bg-[#D9F95F] text-[#111315]'
                      : 'text-neutral-500 hover:text-[#111315]'
                  }`}
                >
                  <PanelsTopLeft size={13} />
                  Elemen
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('navigator')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    leftTab === 'navigator'
                      ? 'bg-[#D9F95F] text-[#111315]'
                      : 'text-neutral-500 hover:text-[#111315]'
                  }`}
                >
                  <Layers size={13} />
                  Navigator
                </button>
              </div>

              {leftTab === 'elements' ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="p-3">
                    <div className="relative">
                      <Search
                        size={13}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
                      />
                      <input
                        value={widgetQuery}
                        onChange={(e) => setWidgetQuery(e.target.value)}
                        placeholder="Cari elemen (Judul, Form, Harga...)"
                        className="w-full rounded-xl border border-neutral-200 bg-[#F6F8FB] py-2 pr-3 pl-8 text-xs outline-none focus:border-[#1E7AD2] focus:bg-white"
                      />
                    </div>
                    <p className="mt-2 text-[10px] text-neutral-400">
                      Tarik elemen ke kolom kanvas, atau klik langsung untuk menambahkan.
                    </p>
                  </div>

                  <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-24 lg:pb-6">
                    {(['basic', 'content', 'interactive', 'saisfi'] as const).map((cat) => {
                      const items = groupedCatalog[cat]
                      if (items.length === 0) return null
                      return (
                        <div key={cat}>
                          <p className="mb-2 text-[10px] font-extrabold tracking-wider text-neutral-400 uppercase">
                            {WIDGET_CATEGORY_LABELS[cat]}
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {items.map((meta) => (
                              <CatalogWidgetCard
                                key={meta.type}
                                meta={meta}
                                onQuickInsert={() => handleQuickInsertWidget(meta.type)}
                              />
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <NavigatorTree
                  sections={doc.sections}
                  selection={selection}
                  onSelect={(sel) => {
                    select(sel)
                    setMobilePane('canvas')
                    setEditSheet(true)
                  }}
                  commitDoc={commitDoc}
                  moveSection={moveSection}
                />
              )}
            </aside>
          )}

          {/* CENTER PANEL: LIVE WYSIWYG CANVAS */}
          <main
            onClick={() => {
              select(null)
              setEditSheet(false)
            }}
            className={`min-w-0 flex-1 overflow-y-auto p-3 sm:p-6 ${
              mobilePane === 'canvas' ? 'block' : 'hidden lg:block'
            } ${
              mobilePane === 'canvas' && editSheet && selection
                ? 'pb-[64dvh] lg:pb-10'
                : 'pb-24 lg:pb-10'
            }`}
          >
            {/* Mobile compact device & template bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 shadow-2xs xl:hidden"
            >
              <div className="flex items-center gap-1">
                <button type="button" disabled={past.length === 0} onClick={undo} className="rounded-lg p-1.5 disabled:opacity-35">
                  <Undo2 size={14} />
                </button>
                <button type="button" disabled={future.length === 0} onClick={redo} className="rounded-lg p-1.5 disabled:opacity-35">
                  <Redo2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setTplModalMode({ open: true, kind: 'page' })}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-2.5 py-1 text-[10px] font-bold text-[#1E7AD2] md:hidden"
                >
                  <FolderHeart size={12} /> Template
                </button>
              </div>
              <div className="flex items-center gap-1">
                {(['desktop', 'tablet', 'mobile'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDevice(d)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      device === d ? 'bg-[#111315] text-white' : 'text-neutral-500'
                    }`}
                  >
                    {d === 'desktop' ? 'Desktop' : d === 'tablet' ? 'Tablet' : 'HP'}
                  </button>
                ))}
              </div>
            </div>

            {/* Scaled Viewport Frame */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-auto transition-all duration-200"
              style={{
                maxWidth: canvasMaxWidth,
                transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                transformOrigin: 'top center',
              }}
            >
              <div
                className="min-h-[72dvh] overflow-hidden rounded-2xl border border-black/[0.08] bg-[var(--pb-bg)] text-[var(--pb-ink)] shadow-[0_12px_40px_rgba(17,19,21,0.08)]"
                style={{ ...BUILDER_ROOT_CSS_VARS, fontFamily: 'var(--pb-font-sans)' }}
              >
                {safeCustomCss && <style>{safeCustomCss}</style>}

                {doc.sections.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9F95F] text-[#111315]">
                      <Plus size={26} />
                    </div>
                    <h3 className="mt-4 text-base font-bold">Kanvas Masih Kosong</h3>
                    <p className="mt-1 max-w-md text-xs text-neutral-500">
                      Tambahkan section kolom baru atau sisipkan blok siap pakai (Hero, Fitur, Harga, FAQ, Form) untuk mulai mendesain halaman.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => addSection(1)}
                        className="rounded-full bg-[#111315] px-4 py-2 text-xs font-bold text-white hover:bg-neutral-800"
                      >
                        + Section 1 Kolom
                      </button>
                      <button
                        type="button"
                        onClick={() => addSection(2)}
                        className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-[#111315] hover:bg-neutral-50"
                      >
                        + Section 2 Kolom
                      </button>
                      <button
                        type="button"
                        onClick={() => setTplModalMode({ open: true, kind: 'section' })}
                        className="rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-extrabold text-[#111315] hover:brightness-95"
                      >
                        + Sisipkan Template Blok
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {doc.sections.map((sec, secIdx) => (
                      <CanvasSectionBlock
                        key={sec.id}
                        sec={sec}
                        secIdx={secIdx}
                        totalSections={doc.sections.length}
                        device={device}
                        pageSlug={slug}
                        selection={selection}
                        overTargetId={overTargetId}
                        onSelect={handleCanvasSelect}
                        onMoveSectionUp={() => {
                          if (secIdx > 0) moveSection(sec.id, doc.sections[secIdx - 1].id)
                        }}
                        onMoveSectionDown={() => {
                          if (secIdx < doc.sections.length - 1) moveSection(sec.id, doc.sections[secIdx + 1].id)
                        }}
                        onSetColumns={(n) => setSectionColumns(sec.id, n)}
                        onDuplicateSection={() => duplicateSection(sec.id)}
                        onDeleteSection={() => removeSection(sec.id)}
                        onSaveSectionTemplate={() =>
                          setSaveTplTarget({
                            kind: 'section',
                            content: sec,
                            defaultName: `Blok ${sec.name}`,
                          })
                        }
                        onAddSectionAfter={(cols) => addSection(cols, sec.id)}
                        onInsertBlockAfter={() =>
                          setTplModalMode({ open: true, kind: 'section', afterSectionId: sec.id })
                        }
                        onFocusElementsForColumn={(colId) => {
                          select({ kind: 'column', sectionId: sec.id, columnId: colId })
                          setLeftTab('elements')
                          setMobilePane('elements')
                        }}
                        onMoveWidgetOrder={(colId, widId, dir) => {
                          const col = sec.columns.find((c) => c.id === colId)
                          if (!col) return
                          const cur = col.widgets.findIndex((w) => w.id === widId)
                          if (cur === -1) return
                          const next = dir === 'up' ? cur - 1 : cur + 1
                          if (next < 0 || next >= col.widgets.length) return
                          moveWidget(widId, sec.id, colId, next)
                        }}
                        onDuplicateWidget={duplicateWidget}
                        onCopyWidget={copySelectedWidget}
                        onDeleteWidget={removeWidget}
                      />
                    ))}
                  </div>
                )}

                {/* Bottom Add Section Bar */}
                {doc.sections.length > 0 && (
                  <div className="border-t border-dashed border-neutral-300 bg-white/80 p-5 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500">Tambah Baris / Section Baru</p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                      {[
                        { n: 1, label: '1 Kolom', icon: Square },
                        { n: 2, label: '2 Kolom', icon: Columns2 },
                        { n: 3, label: '3 Kolom', icon: Columns3 },
                        { n: 4, label: '4 Kolom', icon: Columns4 },
                      ].map((item) => (
                        <button
                          key={item.n}
                          type="button"
                          onClick={() => addSection(item.n)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#1E7AD2] hover:text-[#1E7AD2]"
                        >
                          <item.icon size={13} />
                          {item.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setTplModalMode({ open: true, kind: 'section' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-1.5 text-xs font-extrabold text-[#111315] hover:brightness-95"
                      >
                        <FolderHeart size={13} />
                        + Template Blok
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>

          {/* RIGHT PANEL: INSPECTOR PROPERTIES (Desktop sidebar + Mobile slide-up sheet like Invitation Builder) */}
          {!fullscreen && (
            <aside
              className={`shrink-0 flex-col border-l border-black/[0.06] bg-white lg:flex lg:w-80 ${
                mobilePane === 'inspector'
                  ? 'flex w-full'
                  : mobilePane === 'canvas' && editSheet && selection
                    ? 'fixed inset-x-0 bottom-0 z-40 flex max-h-[58dvh] w-full rounded-t-[24px] border-t border-l-0 border-black/10 shadow-[0_-10px_32px_rgba(0,0,0,0.22)] lg:static lg:max-h-none lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-none'
                    : 'hidden'
              }`}
            >
              {/* Drag-handle pill indicator on mobile bottom sheet */}
              {mobilePane === 'canvas' && editSheet && selection && (
                <div className="flex justify-center pt-2 pb-0.5 lg:hidden">
                  <span className="h-1 w-10 rounded-full bg-neutral-300" />
                </div>
              )}

              <div className="hidden items-center justify-between border-b border-neutral-100 px-4 py-3 lg:flex">
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal size={14} className="text-[#1E7AD2]" />
                  <span className="text-xs font-bold">Properti Elemen</span>
                </div>
                <span className="rounded-full bg-[#F6F8FB] px-2 py-0.5 text-[10px] font-semibold text-neutral-500 uppercase">
                  {device}
                </span>
              </div>
              <div
                className={`min-h-0 flex-1 overflow-y-auto ${
                  mobilePane === 'inspector' ? 'pb-24 lg:pb-6' : 'pb-4 lg:pb-6'
                }`}
              >
                <InspectorPanel
                  onOpenMedia={(cb) => setMediaCallback(() => cb)}
                  onCloseMobileSheet={
                    mobilePane === 'canvas' ? () => setEditSheet(false) : undefined
                  }
                  onOpenElementsForSection={(sectionId, columnId) => {
                    if (columnId) {
                      select({ kind: 'column', sectionId, columnId })
                    } else {
                      select({ kind: 'section', sectionId })
                    }
                    setEditSheet(false)
                    setLeftTab('elements')
                    setMobilePane('elements')
                  }}
                  onSaveSectionAsTemplate={(sec) =>
                    setSaveTplTarget({
                      kind: 'section',
                      content: sec,
                      defaultName: `Blok ${sec.name}`,
                    })
                  }
                />
              </div>
            </aside>
          )}
        </div>

        {/* FLOATING iOS-STYLE MOBILE BOTTOM PANEL SWITCHER (< lg) */}
        <nav
          aria-label="Navigasi page builder mobile"
          className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4 lg:hidden"
        >
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 p-1.5 shadow-[0_12px_36px_-6px_rgba(0,0,0,0.22),0_4px_12px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xl">
            {(
              [
                { id: 'elements', label: 'Elemen & Layer', icon: PanelsTopLeft },
                { id: 'canvas', label: 'Kanvas', icon: Monitor },
                { id: 'inspector', label: 'Pengaturan', icon: SlidersHorizontal },
              ] as const
            ).map((item) => {
              const active = mobilePane === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setMobilePane(item.id)
                    if (item.id !== 'canvas') setEditSheet(false)
                  }}
                  className={`flex h-12 w-16 items-center justify-center rounded-full transition-all duration-200 ${
                    active
                      ? 'bg-[#D9F95F] text-[#111315] shadow-sm'
                      : 'text-neutral-500 hover:bg-neutral-100/80'
                  }`}
                >
                  <item.icon size={20} strokeWidth={active ? 2.25 : 2} />
                </button>
              )
            })}
          </div>
        </nav>

        {/* DRAG OVERLAY */}
        <DragOverlay>
          {activeDrag ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E7AD2] bg-[#111315] px-4 py-2 text-xs font-bold text-[#D9F95F] shadow-xl">
              <GripVertical size={13} />
              <span>{activeDrag.label}</span>
            </div>
          ) : null}
        </DragOverlay>

        {/* MODAL: MEDIA LIBRARY */}
        {mediaCallback && (
          <MediaLibraryModal
            onPick={(url) => {
              mediaCallback(url)
              setMediaCallback(null)
            }}
            onClose={() => setMediaCallback(null)}
          />
        )}

        {/* MODAL: TEMPLATE LIBRARY */}
        {tplModalMode.open && (
          <TemplateLibraryModal
            initialKind={tplModalMode.kind}
            onApplyPage={(newDoc, _tplName, tplSettings) => {
              replaceDoc({ sections: (newDoc.sections ?? []).map((s) => reIdSection(s)) })
              if (tplSettings) {
                patchSettings(tplSettings)
              }
              setTplModalMode({ open: false, kind: 'page' })
              showToast('Template halaman diterapkan ke kanvas', 'ok')
            }}
            onInsertSection={(sec) => {
              insertSectionTemplate(sec, tplModalMode.afterSectionId)
              setTplModalMode({ open: false, kind: 'section' })
              showToast('Blok template disisipkan', 'ok')
            }}
            onClose={() => setTplModalMode({ open: false, kind: 'page' })}
          />
        )}

        {/* MODAL: SAVE AS TEMPLATE */}
        {saveTplTarget && (
          <SaveTemplateModal
            kind={saveTplTarget.kind}
            defaultName={saveTplTarget.defaultName}
            content={saveTplTarget.content}
            onSaved={() => showToast('Berhasil disimpan ke Pustaka Template!', 'ok')}
            onClose={() => setSaveTplTarget(null)}
          />
        )}

        {/* MODAL: PAGE SEO, SETTINGS & REVISIONS */}
        {settingsOpen && (
          <PageSettingsAndRevisionsModal
            status={status}
            seo={seo}
            settings={settings}
            revisions={revisions}
            patchSeo={patchSeo}
            patchSettings={patchSettings}
            onOpenMedia={(cb) => setMediaCallback(() => cb)}
            onRestoreRevision={(rev) => {
              replaceDoc(rev.data)
              setSettingsOpen(false)
              showToast(`Revisi "${rev.label}" dipulihkan ke kanvas`, 'ok')
            }}
            onUnpublish={handleUnpublish}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </DndContext>
  )
}

/* ──────────────────────────────────────────────────────────
   DRAGGABLE CATALOG WIDGET CARD
   ────────────────────────────────────────────────────────── */
function CatalogWidgetCard({
  meta,
  onQuickInsert,
}: {
  meta: WidgetMeta
  onQuickInsert: () => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `catalog:${meta.type}`,
    data: { kind: 'catalog-widget', widgetType: meta.type },
  })
  const Icon = meta.icon

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onQuickInsert}
      {...listeners}
      {...attributes}
      className={`group flex cursor-grab flex-col items-center justify-center gap-1.5 rounded-2xl border border-neutral-200/90 bg-[#F6F8FB] p-3 text-center transition hover:border-[#1E7AD2] hover:bg-white active:cursor-grabbing ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#111315] shadow-2xs transition group-hover:bg-[#D9F95F]">
        <Icon size={16} />
      </div>
      <span className="line-clamp-1 text-[11px] font-semibold text-neutral-700 group-hover:text-[#111315]">
        {meta.name}
      </span>
    </button>
  )
}

/* ──────────────────────────────────────────────────────────
   CANVAS SECTION, DROPPABLE COLUMNS & WIDGET SLOTS
   ────────────────────────────────────────────────────────── */
function CanvasSectionBlock({
  sec,
  secIdx,
  totalSections,
  device,
  pageSlug,
  selection,
  overTargetId,
  onSelect,
  onMoveSectionUp,
  onMoveSectionDown,
  onSetColumns,
  onDuplicateSection,
  onDeleteSection,
  onSaveSectionTemplate,
  onAddSectionAfter,
  onInsertBlockAfter,
  onFocusElementsForColumn,
  onMoveWidgetOrder,
  onDuplicateWidget,
  onCopyWidget,
  onDeleteWidget,
}: {
  sec: BuilderSection
  secIdx: number
  totalSections: number
  device: DeviceMode
  pageSlug: string
  selection: ReturnType<typeof usePageBuilderStore.getState>['selection']
  overTargetId: string | null
  onSelect: (sel: ReturnType<typeof usePageBuilderStore.getState>['selection']) => void
  onMoveSectionUp: () => void
  onMoveSectionDown: () => void
  onSetColumns: (n: number) => void
  onDuplicateSection: () => void
  onDeleteSection: () => void
  onSaveSectionTemplate: () => void
  onAddSectionAfter: (cols: number) => void
  onInsertBlockAfter: () => void
  onFocusElementsForColumn: (colId: string) => void
  onMoveWidgetOrder: (colId: string, widId: string, dir: 'up' | 'down') => void
  onDuplicateWidget: (widId: string) => void
  onCopyWidget: (widId: string) => void
  onDeleteWidget: (widId: string) => void
}) {
  const isSelected = selection?.kind === 'section' && selection.sectionId === sec.id
  const padY = resolveResponsive(sec.advanced.paddingY, device, 56)
  const padX = resolveResponsive(sec.advanced.paddingX, device, 20)
  const stackMobile = device === 'mobile'

  const { setNodeRef: setDropSecRef, isOver: isSecOver } = useDroppable({
    id: `sec-drop:${sec.id}`,
    data: { kind: 'section-drop', sectionId: sec.id },
  })

  const {
    attributes: dragSecAttrs,
    listeners: dragSecListeners,
    setNodeRef: setDragSecRef,
  } = useDraggable({
    id: `sec-drag:${sec.id}`,
    disabled: Boolean(sec.locked),
    data: { kind: 'canvas-section', sectionId: sec.id, label: sec.name },
  })

  const hiddenOnCurrentDevice = Boolean(sec.hidden || sec.advanced.hideOn?.[device])

  return (
    <div
      ref={setDropSecRef}
      onClick={(e) => {
        e.stopPropagation()
        onSelect({ kind: 'section', sectionId: sec.id })
      }}
      className={`group/sec relative transition ${
        isSelected
          ? 'ring-2 ring-[#1E7AD2] ring-inset'
          : 'hover:ring-1 hover:ring-[#1E7AD2]/50 hover:ring-inset'
      } ${isSecOver ? 'outline-2 outline-dashed outline-[#D9F95F]' : ''} ${
        hiddenOnCurrentDevice ? 'opacity-45 grayscale' : ''
      }`}
    >
      {/* Floating Section Quick Toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#111315] px-2.5 py-1 text-[10px] font-bold text-white shadow-md transition ${
          isSelected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/sec:pointer-events-auto group-hover/sec:opacity-100'
        }`}
      >
        <button
          ref={setDragSecRef}
          type="button"
          title="Geser urutan section"
          {...dragSecListeners}
          {...dragSecAttrs}
          className="cursor-grab rounded p-0.5 text-[#D9F95F] active:cursor-grabbing"
        >
          <GripVertical size={12} />
        </button>
        <span className="max-w-28 truncate px-1">{sec.name}</span>
        {sec.locked && <Lock size={11} className="text-amber-400" />}

        <span className="hidden mx-0.5 h-3 w-px bg-white/20 sm:inline-block" />
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onSetColumns(n)}
            title={`${n} Kolom`}
            className={`hidden rounded px-1.5 py-0.5 sm:inline-block ${
              sec.columns.length === n ? 'bg-[#D9F95F] text-[#111315]' : 'text-zinc-300 hover:text-white'
            }`}
          >
            {n}K
          </button>
        ))}

        <span className="mx-0.5 h-3 w-px bg-white/20" />
        <button type="button" disabled={secIdx === 0} onClick={onMoveSectionUp} title="Naikkan" className="p-0.5 hover:text-[#D9F95F] disabled:opacity-30">
          <ArrowUp size={12} />
        </button>
        <button type="button" disabled={secIdx === totalSections - 1} onClick={onMoveSectionDown} title="Turunkan" className="p-0.5 hover:text-[#D9F95F] disabled:opacity-30">
          <ArrowDown size={12} />
        </button>
        <button type="button" onClick={onSaveSectionTemplate} title="Simpan Blok sebagai Template" className="p-0.5 hover:text-[#D9F95F]">
          <BookmarkPlus size={12} />
        </button>
        <button type="button" onClick={onDuplicateSection} title="Duplikat Section" className="p-0.5 hover:text-[#D9F95F]">
          <Copy size={12} />
        </button>
        <button type="button" onClick={onDeleteSection} title="Hapus Section" className="p-0.5 text-rose-400 hover:text-rose-300">
          <Trash2 size={12} />
        </button>
      </div>

      {/* Actual Section Visual */}
      <section
        id={sec.advanced.htmlId || undefined}
        className={`relative overflow-hidden ${sec.advanced.cssClass || ''}`.trim()}
        style={{
          ...sectionBackgroundStyle(sec),
          minHeight: sec.layout.minHeight ? `${sec.layout.minHeight}px` : undefined,
        }}
      >
        {sec.background.kind === 'image' && (sec.background.overlayOpacity ?? 0) > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: sec.background.overlayColor || '#111315',
              opacity: Math.min(0.95, Math.max(0, sec.background.overlayOpacity ?? 0)),
            }}
          />
        )}

        <ShapeDivider kind={sec.layout.shapeTop} flip />

        <div
          className="relative z-10 mx-auto w-full"
          style={{
            maxWidth: sec.layout.contentWidth === 'boxed' ? `${sec.layout.maxWidth || 1120}px` : '100%',
            paddingTop: `${padY}px`,
            paddingBottom: `${padY}px`,
            paddingLeft: `${padX}px`,
            paddingRight: `${padX}px`,
          }}
        >
          <div
            className={`flex ${
              stackMobile
                ? sec.layout.reverseOnMobile
                  ? 'flex-col-reverse'
                  : 'flex-col'
                : 'flex-col md:flex-row'
            }`}
            style={{
              gap: `${sec.layout.gap ?? 24}px`,
              alignItems:
                sec.layout.verticalAlign === 'center'
                  ? 'center'
                  : sec.layout.verticalAlign === 'end'
                    ? 'flex-end'
                    : 'stretch',
            }}
          >
            {sec.columns.map((col) => (
              <CanvasColumnDropZone
                key={col.id}
                sec={sec}
                col={col}
                stackMobile={stackMobile}
                device={device}
                pageSlug={pageSlug}
                selection={selection}
                overTargetId={overTargetId}
                onSelect={onSelect}
                onFocusElements={() => onFocusElementsForColumn(col.id)}
                onMoveWidgetOrder={(widId, dir) => onMoveWidgetOrder(col.id, widId, dir)}
                onDuplicateWidget={onDuplicateWidget}
                onCopyWidget={onCopyWidget}
                onDeleteWidget={onDeleteWidget}
              />
            ))}
          </div>
        </div>

        <ShapeDivider kind={sec.layout.shapeBottom} />
      </section>

      {/* Subtle Insert Between Sections Trigger */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex items-center justify-center gap-1.5 py-1 transition ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover/sec:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => onAddSectionAfter(1)}
          className="rounded-full bg-[#111315] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs hover:bg-neutral-800"
        >
          + Section
        </button>
        <button
          type="button"
          onClick={onInsertBlockAfter}
          className="rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315] shadow-xs hover:brightness-95"
        >
          + Blok Template
        </button>
      </div>
    </div>
  )
}

function CanvasColumnDropZone({
  sec,
  col,
  stackMobile,
  device,
  pageSlug,
  selection,
  overTargetId,
  onSelect,
  onFocusElements,
  onMoveWidgetOrder,
  onDuplicateWidget,
  onCopyWidget,
  onDeleteWidget,
}: {
  sec: BuilderSection
  col: BuilderColumn
  stackMobile: boolean
  device: DeviceMode
  pageSlug: string
  selection: ReturnType<typeof usePageBuilderStore.getState>['selection']
  overTargetId: string | null
  onSelect: (sel: ReturnType<typeof usePageBuilderStore.getState>['selection']) => void
  onFocusElements: () => void
  onMoveWidgetOrder: (widId: string, dir: 'up' | 'down') => void
  onDuplicateWidget: (widId: string) => void
  onCopyWidget: (widId: string) => void
  onDeleteWidget: (widId: string) => void
}) {
  const dropId = `col-drop:${sec.id}:${col.id}`
  const { setNodeRef, isOver } = useDroppable({
    id: dropId,
    data: { kind: 'column-drop', sectionId: sec.id, columnId: col.id },
  })

  const isColSelected =
    selection?.kind === 'column' &&
    selection.sectionId === sec.id &&
    selection.columnId === col.id

  return (
    <div
      ref={setNodeRef}
      onClick={(e) => {
        e.stopPropagation()
        onSelect({ kind: 'column', sectionId: sec.id, columnId: col.id })
      }}
      className={`flex min-h-[64px] min-w-0 flex-col rounded-xl transition ${
        isOver || overTargetId === dropId
          ? 'bg-[#D9F95F]/20 ring-2 ring-[#1E7AD2] ring-dashed'
          : isColSelected
            ? 'ring-2 ring-[#3DA2EC]'
            : 'hover:ring-1 hover:ring-neutral-300/70 hover:ring-dashed'
      }`}
      style={{
        flex: stackMobile
          ? '1 1 100%'
          : `0 0 calc(${col.widthPct}% - ${((sec.columns.length - 1) * (sec.layout.gap ?? 24)) / sec.columns.length}px)`,
        gap: `${col.gap ?? 16}px`,
        backgroundColor: col.bgColor,
        borderRadius: col.borderRadius,
        borderWidth: col.borderWidth ? `${col.borderWidth}px` : undefined,
        borderStyle: col.borderWidth ? 'solid' : undefined,
        borderColor: col.borderColor,
        padding: col.padding ? `${col.padding}px` : '4px',
      }}
    >
      {col.widgets.length === 0 ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onFocusElements()
          }}
          className="flex min-h-[84px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-neutral-300/90 bg-white/50 p-4 text-xs font-semibold text-neutral-500 transition hover:border-[#1E7AD2] hover:bg-white hover:text-[#1E7AD2]"
        >
          <Plus size={16} />
          <span>{isOver ? 'Lepaskan Elemen di Sini' : `${col.name} · Klik atau Tarik Elemen`}</span>
        </button>
      ) : (
        col.widgets.map((w, wIdx) => (
          <CanvasWidgetItem
            key={w.id}
            secId={sec.id}
            colId={col.id}
            widget={w}
            index={wIdx}
            totalInCol={col.widgets.length}
            device={device}
            pageSlug={pageSlug}
            isSelected={selection?.kind === 'widget' && selection.widgetId === w.id}
            onSelect={() =>
              onSelect({
                kind: 'widget',
                sectionId: sec.id,
                columnId: col.id,
                widgetId: w.id,
              })
            }
            onMoveUp={() => onMoveWidgetOrder(w.id, 'up')}
            onMoveDown={() => onMoveWidgetOrder(w.id, 'down')}
            onDuplicate={() => onDuplicateWidget(w.id)}
            onCopy={() => {
              onSelect({
                kind: 'widget',
                sectionId: sec.id,
                columnId: col.id,
                widgetId: w.id,
              })
              onCopyWidget(w.id)
            }}
            onDelete={() => onDeleteWidget(w.id)}
          />
        ))
      )}
    </div>
  )
}

function CanvasWidgetItem({
  secId,
  colId,
  widget,
  index,
  totalInCol,
  device,
  pageSlug,
  isSelected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onCopy,
  onDelete,
}: {
  secId: string
  colId: string
  widget: BuilderWidget
  index: number
  totalInCol: number
  device: DeviceMode
  pageSlug: string
  isSelected: boolean
  onSelect: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDuplicate: () => void
  onCopy: () => void
  onDelete: () => void
}) {
  const dropSlotId = `wid-drop:${widget.id}`
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: dropSlotId,
    data: {
      kind: 'widget-drop',
      sectionId: secId,
      columnId: colId,
      widgetId: widget.id,
      index,
    },
  })

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: `wid-drag:${widget.id}`,
    disabled: Boolean(widget.locked),
    data: {
      kind: 'canvas-widget',
      widgetId: widget.id,
      label: widget.name,
    },
  })

  const hiddenHere = Boolean(widget.hidden || widget.advanced.hideOn?.[device])

  return (
    <div
      ref={setDropRef}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      className={`group/wid relative rounded-lg transition ${
        isDragging ? 'opacity-35' : ''
      } ${
        isSelected
          ? 'ring-2 ring-[#1E7AD2]'
          : 'hover:ring-1 hover:ring-[#1E7AD2]/60'
      } ${hiddenHere ? 'opacity-40 grayscale' : ''}`}
    >
      {/* Visual Drop Line Indicator */}
      {isOver && (
        <div className="pointer-events-none absolute -top-2 right-0 left-0 z-30 flex items-center">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D9F95F] ring-2 ring-[#1E7AD2]" />
          <span className="h-1 flex-1 rounded-full bg-[#1E7AD2]" />
        </div>
      )}

      {/* Floating Widget Action Pill */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute -top-3 right-2 z-20 flex items-center gap-1 rounded-full bg-[#1E7AD2] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm transition ${
          isSelected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/wid:pointer-events-auto group-hover/wid:opacity-100'
        }`}
      >
        <button
          ref={setDragRef}
          type="button"
          title="Geser posisi elemen"
          {...listeners}
          {...attributes}
          className="cursor-grab p-0.5 text-[#D9F95F] active:cursor-grabbing"
        >
          <GripVertical size={11} />
        </button>
        <span className="max-w-24 truncate">{widget.name}</span>
        {widget.locked && <Lock size={10} />}
        <button type="button" disabled={index === 0} onClick={onMoveUp} title="Naik" className="p-0.5 hover:text-[#D9F95F] disabled:opacity-30">
          <ArrowUp size={11} />
        </button>
        <button type="button" disabled={index === totalInCol - 1} onClick={onMoveDown} title="Turun" className="p-0.5 hover:text-[#D9F95F] disabled:opacity-30">
          <ArrowDown size={11} />
        </button>
        <button type="button" onClick={onCopy} title="Salin (Ctrl+C)" className="p-0.5 hover:text-[#D9F95F]">
          <Copy size={10} />
        </button>
        <button type="button" onClick={onDuplicate} title="Duplikat (Ctrl+D)" className="p-0.5 hover:text-[#D9F95F]">
          <Plus size={11} />
        </button>
        <button type="button" onClick={onDelete} title="Hapus" className="p-0.5 text-rose-200 hover:text-white">
          <Trash2 size={11} />
        </button>
      </div>

      {/* Rendered Widget (if hidden on current device, render a small placeholder badge in editor) */}
      {hiddenHere ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-100/80 px-3 py-2 text-[11px] text-neutral-500">
          <EyeOff size={12} className="mr-1 inline" />
          {widget.name} (Disembunyikan di {device})
        </div>
      ) : (
        <WidgetView widget={widget} device={device} pageSlug={pageSlug} previewMode />
      )}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────
   LEFT PANEL: NAVIGATOR / LAYER TREE
   ────────────────────────────────────────────────────────── */
function NavigatorTree({
  sections,
  selection,
  onSelect,
  commitDoc,
  moveSection,
}: {
  sections: BuilderSection[]
  selection: ReturnType<typeof usePageBuilderStore.getState>['selection']
  onSelect: (sel: ReturnType<typeof usePageBuilderStore.getState>['selection']) => void
  commitDoc: (updater: (d: PageDocument) => void) => void
  moveSection: (fromId: string, toId: string) => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')

  if (sections.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-neutral-400">
        Belum ada struktur layer di halaman ini.
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-2 overflow-y-auto p-3 pb-20 text-xs lg:pb-6">
      {sections.map((sec, sIdx) => {
        const secSelected = selection?.kind === 'section' && selection.sectionId === sec.id
        return (
          <div key={sec.id} className="rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-2">
            <div
              onClick={() => onSelect({ kind: 'section', sectionId: sec.id })}
              className={`flex cursor-pointer items-center justify-between gap-1 rounded-xl px-2 py-1.5 font-bold ${
                secSelected ? 'bg-[#111315] text-white' : 'text-[#111315] hover:bg-white'
              }`}
            >
              {editingId === sec.id ? (
                <input
                  autoFocus
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={() => {
                    commitDoc((d) => {
                      const s = d.sections.find((x) => x.id === sec.id)
                      if (s && draftName.trim()) s.name = draftName.trim()
                    })
                    setEditingId(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                  }}
                  className="w-full rounded bg-white px-1.5 py-0.5 text-xs text-[#111315] outline-none"
                />
              ) : (
                <span
                  onDoubleClick={() => {
                    setEditingId(sec.id)
                    setDraftName(sec.name)
                  }}
                  className="truncate"
                  title="Klik 2x untuk ganti nama"
                >
                  {sec.name}
                </span>
              )}

              <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  disabled={sIdx === 0}
                  onClick={() => sIdx > 0 && moveSection(sec.id, sections[sIdx - 1].id)}
                  className="rounded p-1 opacity-70 hover:opacity-100 disabled:opacity-25"
                >
                  <ArrowUp size={11} />
                </button>
                <button
                  type="button"
                  disabled={sIdx === sections.length - 1}
                  onClick={() => sIdx < sections.length - 1 && moveSection(sec.id, sections[sIdx + 1].id)}
                  className="rounded p-1 opacity-70 hover:opacity-100 disabled:opacity-25"
                >
                  <ArrowDown size={11} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitDoc((d) => {
                      const s = d.sections.find((x) => x.id === sec.id)
                      if (s) s.hidden = !s.hidden
                    })
                  }
                  title={sec.hidden ? 'Tampilkan' : 'Sembunyikan'}
                  className="rounded p-1 opacity-70 hover:opacity-100"
                >
                  {sec.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitDoc((d) => {
                      const s = d.sections.find((x) => x.id === sec.id)
                      if (s) s.locked = !s.locked
                    })
                  }
                  title={sec.locked ? 'Buka Kunci' : 'Kunci Section'}
                  className="rounded p-1 opacity-70 hover:opacity-100"
                >
                  {sec.locked ? <Lock size={11} /> : <Unlock size={11} />}
                </button>
              </div>
            </div>

            {/* Columns & Widgets */}
            <div className="mt-1.5 space-y-1 pl-2">
              {sec.columns.map((col) => (
                <div key={col.id} className="border-l border-neutral-300 pl-2">
                  <button
                    type="button"
                    onClick={() => onSelect({ kind: 'column', sectionId: sec.id, columnId: col.id })}
                    className={`w-full rounded-lg px-2 py-1 text-left text-[11px] font-semibold ${
                      selection?.kind === 'column' && selection.columnId === col.id
                        ? 'bg-[#1E7AD2]/15 text-[#1E7AD2]'
                        : 'text-neutral-600 hover:bg-white'
                    }`}
                  >
                    {col.name} ({Math.round(col.widthPct)}%)
                  </button>

                  <div className="mt-0.5 space-y-0.5 pl-2">
                    {col.widgets.map((w) => {
                      const wSelected = selection?.kind === 'widget' && selection.widgetId === w.id
                      return (
                        <div
                          key={w.id}
                          onClick={() =>
                            onSelect({
                              kind: 'widget',
                              sectionId: sec.id,
                              columnId: col.id,
                              widgetId: w.id,
                            })
                          }
                          className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-[11px] ${
                            wSelected
                              ? 'bg-[#D9F95F] font-bold text-[#111315]'
                              : 'text-neutral-600 hover:bg-white'
                          }`}
                        >
                          {editingId === w.id ? (
                            <input
                              autoFocus
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              onBlur={() => {
                                commitDoc((d) => {
                                  for (const s of d.sections) {
                                    for (const c of s.columns) {
                                      const target = c.widgets.find((x) => x.id === w.id)
                                      if (target && draftName.trim()) target.name = draftName.trim()
                                    }
                                  }
                                })
                                setEditingId(null)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                              }}
                              className="w-full rounded bg-white px-1 py-0.5 text-[11px] text-[#111315] outline-none"
                            />
                          ) : (
                            <span
                              onDoubleClick={() => {
                                setEditingId(w.id)
                                setDraftName(w.name)
                              }}
                              className="truncate"
                            >
                              {w.name}
                            </span>
                          )}

                          <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() =>
                                commitDoc((d) => {
                                  for (const s of d.sections) {
                                    for (const c of s.columns) {
                                      const target = c.widgets.find((x) => x.id === w.id)
                                      if (target) target.hidden = !target.hidden
                                    }
                                  }
                                })
                              }
                              className="p-0.5 opacity-65 hover:opacity-100"
                            >
                              {w.hidden ? <EyeOff size={10} /> : <Eye size={10} />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                commitDoc((d) => {
                                  for (const s of d.sections) {
                                    for (const c of s.columns) {
                                      const target = c.widgets.find((x) => x.id === w.id)
                                      if (target) target.locked = !target.locked
                                    }
                                  }
                                })
                              }
                              className="p-0.5 opacity-65 hover:opacity-100"
                            >
                              {w.locked ? <Lock size={10} /> : <Unlock size={10} />}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────
   MODAL: SEO, PAGE SETTINGS & REVISION HISTORY
   ────────────────────────────────────────────────────────── */
function PageSettingsAndRevisionsModal({
  status,
  seo,
  settings,
  revisions,
  patchSeo,
  patchSettings,
  onOpenMedia,
  onRestoreRevision,
  onUnpublish,
  onClose,
}: {
  status: 'draft' | 'published' | 'archived'
  seo: ReturnType<typeof usePageBuilderStore.getState>['seo']
  settings: ReturnType<typeof usePageBuilderStore.getState>['settings']
  revisions: PageRevision[]
  patchSeo: (patch: Partial<ReturnType<typeof usePageBuilderStore.getState>['seo']>) => void
  patchSettings: (patch: Partial<ReturnType<typeof usePageBuilderStore.getState>['settings']>) => void
  onOpenMedia: (cb: (url: string) => void) => void
  onRestoreRevision: (rev: PageRevision) => void
  onUnpublish: () => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<'seo' | 'display' | 'revisions'>('seo')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col rounded-[28px] bg-white p-6 text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <span className="inline-block rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
              Pengaturan Halaman
            </span>
            <h3 className="mt-1 text-base font-bold">SEO, Tata Letak & Riwayat Revisi</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100">
            <X size={18} />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-[#F6F8FB] p-1">
          {(
            [
              { id: 'seo', label: 'SEO & Share' },
              { id: 'display', label: 'Header & CSS' },
              { id: 'revisions', label: `Revisi (${revisions.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                tab === t.id ? 'bg-[#111315] text-white' : 'text-neutral-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1 text-xs">
          {tab === 'seo' && (
            <>
              <div>
                <label className="block font-semibold text-neutral-700">Meta Title (Judul Google & WhatsApp)</label>
                <input
                  value={seo.metaTitle ?? ''}
                  onChange={(e) => patchSeo({ metaTitle: e.target.value })}
                  placeholder="Judul halaman di tab browser & mesin pencari"
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:border-[#1E7AD2]"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700">Meta Description</label>
                <textarea
                  rows={3}
                  value={seo.metaDescription ?? ''}
                  onChange={(e) => patchSeo({ metaDescription: e.target.value })}
                  placeholder="Ringkasan menarik halaman (maks. 160 karakter disarankan)"
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:border-[#1E7AD2]"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700">Gambar Open Graph (Thumbnail WhatsApp)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={seo.ogImage ?? ''}
                    onChange={(e) => patchSeo({ ogImage: e.target.value })}
                    placeholder="https://... atau pilih dari Pustaka Media"
                    className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:border-[#1E7AD2]"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenMedia((url) => patchSeo({ ogImage: url }))}
                    className="rounded-xl bg-[#D9F95F] px-3 py-2 font-bold text-[#111315]"
                  >
                    Pilih
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-3">
                <div>
                  <span className="block font-bold text-[#111315]">Sembunyikan dari Mesin Pencari (noindex)</span>
                  <span className="text-[11px] text-neutral-500">Aktifkan untuk halaman internal atau privat</span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(seo.noindex)}
                  onChange={(e) => patchSeo({ noindex: e.target.checked })}
                  className="h-4 w-4 accent-[#111315]"
                />
              </label>
            </>
          )}

          {tab === 'display' && (
            <>
              <label className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-3">
                <div>
                  <span className="block font-bold">Tampilkan Header SAISFI Bawaan</span>
                  <span className="text-[11px] text-neutral-500">Matikan jika Anda memakai widget Navbar sendiri di kanvas</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showHeader !== false}
                  onChange={(e) => patchSettings({ showHeader: e.target.checked })}
                  className="h-4 w-4 accent-[#111315]"
                />
              </label>

              <label className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-3">
                <div>
                  <span className="block font-bold">Tampilkan Footer Bawaan</span>
                  <span className="text-[11px] text-neutral-500">Matikan untuk halaman landing penuh tanpa footer standar</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showFooter !== false}
                  onChange={(e) => patchSettings({ showFooter: e.target.checked })}
                  className="h-4 w-4 accent-[#111315]"
                />
              </label>

              <div>
                <label className="block font-semibold text-neutral-700">Custom CSS Khusus Halaman Ini</label>
                <textarea
                  rows={5}
                  value={settings.customCss ?? ''}
                  onChange={(e) => patchSettings({ customCss: e.target.value })}
                  placeholder=".promo-card { backdrop-filter: blur(8px); }"
                  className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#111315] p-3 font-mono text-[11px] text-[#D9F95F] outline-none"
                />
                <p className="mt-1 text-[10px] text-neutral-400">
                  Disanitasi otomatis untuk mencegah injeksi skrip berbahaya.
                </p>
              </div>

              {status === 'published' && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5">
                  <p className="font-bold text-rose-800">Tarik Publikasi (Unpublish)</p>
                  <p className="mt-0.5 text-[11px] text-rose-700">
                    Mengubah status kembali menjadi Draf tanpa menghapus isi desain Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onUnpublish()
                      onClose()
                    }}
                    className="mt-2.5 rounded-full bg-rose-600 px-4 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    Jadikan Draf
                  </button>
                </div>
              )}
            </>
          )}

          {tab === 'revisions' && (
            <div className="space-y-2">
              {revisions.length === 0 ? (
                <div className="py-10 text-center text-neutral-400">
                  <History size={24} className="mx-auto mb-2 opacity-50" />
                  Riwayat revisi akan muncul setiap kali Anda menekan Simpan atau Tayangkan.
                </div>
              ) : (
                revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-3"
                  >
                    <div>
                      <p className="font-bold text-[#111315]">{rev.label}</p>
                      <p className="text-[11px] text-neutral-500">
                        {new Date(rev.savedAt).toLocaleString('id-ID')} · {rev.data?.sections?.length ?? 0} section
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestoreRevision(rev)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-[11px] font-bold text-[#111315] hover:brightness-95"
                    >
                      <RotateCcw size={12} /> Pulihkan
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#111315] px-5 py-2 text-xs font-bold text-white"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  )
}
