import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import clsx from 'clsx'
import {
  ArrowLeft,
  Check,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Layers,
  Plus,
  QrCode,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react'
import InvitationRenderer from '@/components/InvitationRenderer'
import PhoneFrame from '@/components/PhoneFrame'
import { PlanBadge, PlanLockBanner } from '@/components/PlanGateNotice'
import UpgradePlanModal from '@/components/UpgradePlanModal'
import { getPlan } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import { validateInvitationSlug } from '@/lib/slug'
import { FONT_BODY_OPTIONS, FONT_HEADING_OPTIONS } from '@/lib/theme'
import { ColorField, DateField, SelectField, TextAreaField, TextField } from '@/sections/fields/Fields'
import { ImageField } from '@/sections/fields/ImageField'
import { sectionRegistry, sectionTypeList } from '@/sections/registry'
import { useBuilder } from '@/stores/builderStore'
import type { InvitationRow, TemplateRow } from '@/types/db'
import { MetaSchema, SectionSchema, ThemeSchema, type Section } from '@/types/sections'

type RightTab = 'section' | 'theme' | 'template' | 'seo'
type MobilePane = 'sections' | 'preview' | 'editor'

export default function BuilderPage() {
  const { id } = useParams<{ id: string }>()
  const {
    draft,
    selectedId,
    dirty,
    saving,
    load,
    add,
    patchProps,
    patchTheme,
    patchMeta,
    patchDraft,
    applyTemplate,
    setSaving,
    markSaved,
  } = useBuilder()

  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [rightTab, setRightTab] = useState<RightTab>('section')
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview')
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [publishing, setPublishing] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    Promise.all([
      supabase.from('invitations').select('*').eq('id', id).single(),
      supabase.from('templates').select('*').eq('is_active', true).order('sort_order'),
    ]).then(([invRes, tplRes]) => {
      if (invRes.error || !invRes.data) {
        setLoadError(invRes.error?.message || 'Undangan tidak ditemukan')
        setLoading(false)
        return
      }
      const row = invRes.data as InvitationRow
      const rawSections = Array.isArray(row.sections) ? (row.sections as unknown[]) : []
      const sections = rawSections.flatMap((s) => {
        const parsed = SectionSchema.safeParse(s)
        return parsed.success ? [parsed.data] : []
      })
      const theme = ThemeSchema.parse(row.theme)
      const meta = MetaSchema.parse(row.meta ?? {})

      load({
        id: row.id,
        slug: row.slug,
        title: row.title,
        template_id: row.template_id,
        theme,
        sections,
        meta,
        wa_message_template: row.wa_message_template,
        is_published: row.is_published,
        event_date: row.event_date,
        plan_code: row.plan_code ?? 'free',
        revision_used: row.revision_used ?? 0,
        revision_limit: row.revision_limit ?? null,
        has_published_once: row.has_published_once ?? false,
        auto_scroll: row.auto_scroll ?? false,
        auto_scroll_speed: row.auto_scroll_speed ?? 'slow',
        qr_checkin_enabled: row.qr_checkin_enabled ?? false,
      })

      if (!tplRes.error && tplRes.data) {
        setTemplates(tplRes.data as TemplateRow[])
      }
      setLoading(false)
    })
  }, [id, load])

  // Autosave debounce 1500ms
  useEffect(() => {
    if (!draft || !dirty) return
    const slugErr = validateInvitationSlug(draft.slug)
    if (slugErr) {
      setSaveError(slugErr)
      return
    }
    setSaveError(null)
    const t = setTimeout(async () => {
      setSaving(true)
      const { error } = await supabase
        .from('invitations')
        .update({
          title: draft.title,
          template_id: draft.template_id,
          theme: draft.theme,
          sections: draft.sections,
          meta: draft.meta,
          wa_message_template: draft.wa_message_template,
          event_date: draft.event_date,
          slug: draft.slug,
          auto_scroll: draft.auto_scroll,
          auto_scroll_speed: draft.auto_scroll_speed,
          qr_checkin_enabled: draft.qr_checkin_enabled,
        })
        .eq('id', draft.id)

      if (error) {
        setSaving(false)
        setSaveError(
          error.code === '23505'
            ? `Slug "${draft.slug}" sudah digunakan oleh undangan lain.`
            : error.message,
        )
      } else {
        setSaveError(null)
        markSaved()
      }
    }, 1500)

    return () => clearTimeout(t)
  }, [draft, dirty, setSaving, markSaved])

  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-neutral-500">Memuat builder…</div>
  }
  if (loadError || !draft) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-red-600">{loadError || 'Gagal memuat undangan'}</p>
        <Link to="/admin/invitations" className="mt-4 inline-block text-xs underline">
          Kembali ke daftar undangan
        </Link>
      </div>
    )
  }

  const selectedSection = draft.sections.find((s) => s.id === selectedId) ?? null
  const SelectedDef = selectedSection ? sectionRegistry[selectedSection.type] : null
  const currentPlan = getPlan(draft.plan_code)

  async function handlePublishClick() {
    if (!draft) return
    if (draft.plan_code === 'free') {
      setShowUpgradeModal(true)
      return
    }
    setPublishing(true)
    setSaveError(null)
    if (draft.is_published) {
      const { error } = await supabase
        .from('invitations')
        .update({ is_published: false })
        .eq('id', draft.id)
      setPublishing(false)
      if (error) return setSaveError(error.message)
      patchDraft({ is_published: false })
      markSaved()
      return
    }
    const { data: res, error } = await supabase.rpc('publish_invitation_revision', {
      p_invitation_id: draft.id,
    })
    setPublishing(false)
    if (error) return setSaveError(error.message)
    const row = res as {
      is_published: boolean
      revision_used: number
      revision_limit: number | null
      has_published_once: boolean
    }
    patchDraft({
      is_published: row.is_published,
      revision_used: row.revision_used,
      revision_limit: row.revision_limit,
      has_published_once: row.has_published_once,
    })
    markSaved()
  }

  return (
    <div className="flex h-dvh flex-col bg-neutral-100 text-neutral-900">
      {/* Bar Atas */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/invitations"
            className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100"
            aria-label="Kembali"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-sm font-semibold text-neutral-900">{draft.title}</h1>
            <p className="text-[11px] text-neutral-500">
              {saveError ? (
                <span className="text-red-600">{saveError}</span>
              ) : saving ? (
                'Menyimpan…'
              ) : dirty ? (
                'Belum disimpan'
              ) : (
                'Semua perubahan tersimpan'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Crown size={13} />
            {currentPlan.name}
            {draft.revision_limit !== null && (
              <span className="ml-1 font-normal text-[10px]">
                ({draft.revision_used}/{draft.revision_limit} rev)
              </span>
            )}
          </button>

          <Link
            to={`/admin/invitations/${draft.id}/guests`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Users size={14} /> Tamu
          </Link>

          <Link
            to={`/admin/invitations/${draft.id}/checkin`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            title="QR Code Check-in Tamu"
          >
            <QrCode size={14} /> Check-in
          </Link>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublishClick}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-60 ${
              draft.is_published
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-neutral-900 text-white hover:bg-neutral-800'
            }`}
          >
            <Globe size={14} />
            {draft.plan_code === 'free'
              ? 'Pilih Paket & Publish'
              : draft.is_published
                ? 'Dipublikasikan'
                : 'Publikasikan'}
          </button>

          {draft.is_published && (
            <a
              href={`/${draft.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-neutral-300 bg-white p-1.5 text-neutral-700 hover:bg-neutral-50"
              title="Buka undangan publik"
            >
              <ExternalLink size={15} />
            </a>
          )}
        </div>
      </header>

      {/* Switcher panel untuk layar kecil (< lg) */}
      <div className="grid grid-cols-3 border-b border-neutral-200 bg-white text-xs font-medium lg:hidden">
        {(
          [
            ['sections', 'Section', Layers],
            ['preview', 'Preview', Eye],
            ['editor', 'Properti', SlidersHorizontal],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMobilePane(key)}
            className={clsx(
              'flex items-center justify-center gap-1.5 py-2.5',
              mobilePane === key ? 'border-b-2 border-neutral-900 text-neutral-900' : 'text-neutral-500',
            )}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Tiga Panel */}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[270px_1fr_340px]">
        {/* KIRI: Daftar Section */}
        <aside
          className={clsx(
            'flex min-h-0 flex-col border-r border-neutral-200 bg-white',
            mobilePane === 'sections' ? 'flex' : 'hidden lg:flex',
          )}
        >
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600">Daftar Section</span>
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
            >
              <Plus size={13} /> Tambah
            </button>
          </div>

          {showAddMenu && (
            <div className="border-b border-neutral-200 bg-neutral-50 p-3">
              <p className="mb-2 text-[11px] font-medium text-neutral-500">Pilih section untuk ditambahkan:</p>
              <div className="grid grid-cols-2 gap-1.5">
                {sectionTypeList.map((def) => {
                  const disabled = Boolean(def.singleton && draft.sections.some((s) => s.type === def.type))
                  return (
                    <button
                      key={def.type}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        add(def.type)
                        setRightTab('section')
                        setShowAddMenu(false)
                      }}
                      className="flex items-center justify-between gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <def.icon size={13} className="shrink-0" />
                        <span className="truncate">{def.label}</span>
                      </span>
                      {def.requiredPlan && <PlanBadge required={def.requiredPlan} />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <SectionList
              onPick={() => {
                setRightTab('section')
                if (mobilePane === 'sections') setMobilePane('editor')
              }}
            />
          </div>
        </aside>

        {/* TENGAH: Preview HP */}
        <main
          className={clsx(
            'min-h-0 overflow-y-auto bg-neutral-200/70 p-4 sm:p-6',
            mobilePane === 'preview' ? 'block' : 'hidden lg:block',
          )}
        >
          <PhoneFrame>
            <InvitationRenderer
              templateId={draft.template_id}
              theme={draft.theme}
              sections={draft.sections}
              coupleTitle={draft.title}
              guestName="Nama Tamu"
              preview
            />
          </PhoneFrame>
        </main>

        {/* KANAN: Editor Properti */}
        <aside
          className={clsx(
            'flex min-h-0 flex-col border-l border-neutral-200 bg-white',
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex',
          )}
        >
          <div className="grid grid-cols-4 border-b border-neutral-200 text-xs font-medium">
            {(
              [
                ['section', 'Section'],
                ['theme', 'Tema'],
                ['template', 'Template'],
                ['seo', 'SEO/WA'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={clsx(
                  'py-3 text-center transition',
                  rightTab === key
                    ? 'border-b-2 border-neutral-900 font-semibold text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-800',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {rightTab === 'section' && (
              <>
                {selectedSection && SelectedDef ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-neutral-100 pb-2">
                      <SelectedDef.icon size={16} className="text-neutral-600" />
                      <h2 className="text-sm font-semibold">{SelectedDef.label}</h2>
                    </div>
                    <SelectedDef.Editor
                      props={selectedSection.props as never}
                      onChange={(patch) => patchProps(selectedSection.id, patch)}
                    />
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs text-neutral-500">
                    Pilih section di panel kiri untuk mengedit isinya.
                  </p>
                )}
              </>
            )}

            {rightTab === 'theme' && (
              <div className="space-y-4">
                {/* Fitur Global: Auto Scroll & QR Check-in */}
                <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3">
                  <p className="text-xs font-semibold text-neutral-800">Fitur Interaktif Undangan</p>
                  {!currentPlan.autoScroll && (
                    <PlanLockBanner
                      required="gold"
                      featureName="Auto Scroll Undangan"
                      onUpgrade={() => setShowUpgradeModal(true)}
                    />
                  )}
                  <label className="flex items-center justify-between gap-2 text-xs text-neutral-700">
                    <span>Aktifkan Auto Scroll Otomatis (Gold+)</span>
                    <input
                      type="checkbox"
                      checked={draft.auto_scroll}
                      onChange={(e) => patchDraft({ auto_scroll: e.target.checked })}
                      className="h-4 w-4 rounded border-neutral-300"
                    />
                  </label>
                  {draft.auto_scroll && (
                    <SelectField
                      label="Kecepatan Auto Scroll"
                      value={draft.auto_scroll_speed}
                      onChange={(auto_scroll_speed) => patchDraft({ auto_scroll_speed })}
                      options={[
                        { value: 'slow', label: 'Pelan & Lembut' },
                        { value: 'medium', label: 'Sedang' },
                      ]}
                    />
                  )}

                  <hr className="border-neutral-200" />
                  {!currentPlan.qrCheckin && (
                    <PlanLockBanner
                      required="platinum"
                      featureName="QR Code Check-in Tamu"
                      onUpgrade={() => setShowUpgradeModal(true)}
                    />
                  )}
                  <label className="flex items-center justify-between gap-2 text-xs text-neutral-700">
                    <span>Tampilkan E-Pass QR di Undangan Tamu (Platinum)</span>
                    <input
                      type="checkbox"
                      checked={draft.qr_checkin_enabled}
                      onChange={(e) => patchDraft({ qr_checkin_enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-neutral-300"
                    />
                  </label>
                  <Link
                    to={`/admin/invitations/${draft.id}/checkin`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    <QrCode size={13} /> Buka Halaman Scanner Check-in
                  </Link>
                </div>

                {!currentPlan.customColor && (
                  <PlanLockBanner
                    required="platinum"
                    featureName="Custom Warna & Style Font Bebas"
                    onUpgrade={() => setShowUpgradeModal(true)}
                  />
                )}

                <ColorField
                  label="Warna Utama (Primary)"
                  value={draft.theme.primary}
                  onChange={(primary) => patchTheme({ primary })}
                />
                <ColorField
                  label="Warna Sekunder (Secondary)"
                  value={draft.theme.secondary}
                  onChange={(secondary) => patchTheme({ secondary })}
                />
                <ColorField
                  label="Latar Halaman (Background)"
                  value={draft.theme.background}
                  onChange={(background) => patchTheme({ background })}
                />
                <ColorField
                  label="Latar Kartu (Surface)"
                  value={draft.theme.surface}
                  onChange={(surface) => patchTheme({ surface })}
                />
                <ColorField
                  label="Warna Teks"
                  value={draft.theme.text}
                  onChange={(text) => patchTheme({ text })}
                />
                <SelectField
                  label="Font Judul"
                  value={draft.theme.fontHeading}
                  onChange={(fontHeading) => patchTheme({ fontHeading })}
                  options={FONT_HEADING_OPTIONS.map((f) => ({ value: f, label: f }))}
                />
                <SelectField
                  label="Font Isi"
                  value={draft.theme.fontBody}
                  onChange={(fontBody) => patchTheme({ fontBody })}
                  options={FONT_BODY_OPTIONS.map((f) => ({ value: f, label: f }))}
                />
                <SelectField
                  label="Lengkungan Sudut (Radius)"
                  value={draft.theme.radius}
                  onChange={(radius) => patchTheme({ radius })}
                  options={[
                    { value: 'none', label: 'Tajam (None)' },
                    { value: 'sm', label: 'Kecil (SM)' },
                    { value: 'md', label: 'Sedang (MD)' },
                    { value: 'lg', label: 'Besar (LG)' },
                    { value: 'full', label: 'Bulat Penuh (Full)' },
                  ]}
                />
                <SelectField
                  label="Ornamen Pemisah"
                  value={draft.theme.ornament}
                  onChange={(ornament) => patchTheme({ ornament })}
                  options={[
                    { value: 'none', label: 'Tanpa Ornamen' },
                    { value: 'floral', label: 'Floral' },
                    { value: 'wave', label: 'Gelombang' },
                    { value: 'geometric', label: 'Geometris' },
                  ]}
                />
              </div>
            )}

            {rightTab === 'template' && (
              <div className="space-y-3">
                <p className="text-xs text-neutral-500">
                  Mengganti template akan mengubah gaya dan tema warna, sementara isi konten Anda tetap aman.
                </p>
                {templates.map((tpl) => {
                  const active = tpl.id === draft.template_id
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        if (active) return
                        if (window.confirm(`Terapkan template "${tpl.name}"? Tema akan diganti, isi section tetap.`)) {
                          applyTemplate(tpl)
                        }
                      }}
                      className={clsx(
                        'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition',
                        active ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-400',
                      )}
                    >
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-black/10"
                        style={{ backgroundColor: tpl.default_theme.background, color: tpl.default_theme.primary }}
                      >
                        <span className="text-sm font-bold">Aa</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{tpl.name}</p>
                        {tpl.description && <p className="truncate text-xs text-neutral-500">{tpl.description}</p>}
                      </div>
                      {active && <Check size={16} className="text-neutral-900" />}
                    </button>
                  )
                })}
              </div>
            )}

            {rightTab === 'seo' && (
              <div className="space-y-4">
                <TextField
                  label="Judul Undangan (Nama Pasangan)"
                  value={draft.title}
                  onChange={(title) => patchDraft({ title })}
                />
                <TextField
                  label="Slug URL"
                  value={draft.slug}
                  onChange={(slug) => patchDraft({ slug: slug.toLowerCase().trim() })}
                  hint={`URL publik: ${window.location.origin}/${draft.slug}`}
                />
                <DateField
                  label="Tanggal Utama Acara (opsional)"
                  mode="datetime"
                  value={draft.event_date ?? ''}
                  onChange={(event_date) => patchDraft({ event_date })}
                />

                <hr className="border-neutral-200" />
                <p className="text-xs font-semibold text-neutral-700">Preview Link WhatsApp (Open Graph)</p>
                <TextField
                  label="OG Title"
                  value={draft.meta.ogTitle}
                  onChange={(ogTitle) => patchMeta({ ogTitle })}
                  placeholder={`Undangan Pernikahan ${draft.title}`}
                />
                <TextAreaField
                  label="OG Description"
                  value={draft.meta.ogDescription}
                  onChange={(ogDescription) => patchMeta({ ogDescription })}
                  rows={2}
                  placeholder="Anda diundang ke acara pernikahan kami."
                />
                <ImageField
                  label="OG Image"
                  value={draft.meta.ogImage}
                  onChange={(ogImage) => patchMeta({ ogImage })}
                  hint="Disarankan ukuran 1200×630 piksel (< 300 KB) agar preview WhatsApp tampil penuh."
                />

                <hr className="border-neutral-200" />
                <TextAreaField
                  label="Template Pesan WhatsApp"
                  value={draft.wa_message_template}
                  onChange={(wa_message_template) => patchDraft({ wa_message_template })}
                  rows={5}
                  hint="Placeholder tersedia: {nama}, {link}, {pasangan}"
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      {showUpgradeModal && (
        <UpgradePlanModal
          invitationId={draft.id}
          invitationTitle={draft.title}
          invitationSlug={draft.slug}
          currentPlan={draft.plan_code}
          onClose={() => setShowUpgradeModal(false)}
        />
      )}
    </div>
  )
}

function SectionList({ onPick }: { onPick: () => void }) {
  const { draft, selectedId, select, reorder, toggle, remove } = useBuilder()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
  )
  if (!draft) return null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={(e) => {
        if (e.over && e.active.id !== e.over.id) {
          reorder(String(e.active.id), String(e.over.id))
        }
      }}
    >
      <SortableContext items={draft.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {draft.sections.map((s) => (
            <SortableRow
              key={s.id}
              section={s}
              active={s.id === selectedId}
              onSelect={() => {
                select(s.id)
                onPick()
              }}
              onToggle={() => toggle(s.id)}
              onRemove={() => remove(s.id)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}

function SortableRow({
  section,
  active,
  onSelect,
  onToggle,
  onRemove,
}: {
  section: Section
  active: boolean
  onSelect: () => void
  onToggle: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id })
  const def = sectionRegistry[section.type]
  if (!def) return null

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={clsx(
        'flex items-center gap-1.5 rounded-lg border bg-white px-2 py-2 text-xs transition',
        active ? 'border-neutral-900 bg-neutral-50 font-semibold' : 'border-neutral-200 hover:border-neutral-300',
        !section.visible && 'opacity-55',
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
        aria-label="Geser urutan"
      >
        <GripVertical size={14} />
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={onSelect}
      >
        <def.icon size={14} className="shrink-0 text-neutral-500" />
        <span className="truncate">{def.label}</span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
        title={section.visible ? 'Sembunyikan' : 'Tampilkan'}
        aria-label={section.visible ? 'Sembunyikan' : 'Tampilkan'}
      >
        {section.visible ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="rounded p-1 text-red-500 hover:bg-red-50"
        title="Hapus section"
        aria-label="Hapus"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
