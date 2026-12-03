import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
  Heart,
  Layers,
  Moon,
  Plus,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Users,
} from 'lucide-react'
import InvitationRenderer from '@/components/InvitationRenderer'
import PhoneFrame from '@/components/PhoneFrame'
import { PlanBadge, PlanLockBanner } from '@/components/PlanGateNotice'
import UpgradePlanModal from '@/components/UpgradePlanModal'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { useProfile } from '@/hooks/useProfile'
import { getPlan, type PlanCode } from '@/lib/plans'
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
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { profile, isSuperAdmin } = useProfile()
  const { dark, setDark } = useDashboardTheme()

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

  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [rightTab, setRightTab] = useState<RightTab>('section')
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview')
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [paymentBanner, setPaymentBanner] = useState<{ kind: 'pending' | 'paid'; text: string } | null>(null)

  // Cek status pembayaran otomatis saat kembali dari Fintar Checkout (?payment=return&order=...)
  useEffect(() => {
    const paymentFlag = searchParams.get('payment')
    const orderId = searchParams.get('order')
    if (paymentFlag !== 'return' || !orderId || !id) return

    let active = true
    let attempts = 0
    setPaymentBanner({ kind: 'pending', text: 'Memverifikasi pembayaran Fintar Anda…' })

    const checkStatus = async () => {
      attempts += 1
      const { data: ord } = await supabase
        .from('orders')
        .select('payment_status, plan_code')
        .eq('id', orderId)
        .maybeSingle()

      if (!active) return
      if (ord?.payment_status === 'paid') {
        const plan = ord.plan_code as PlanCode
        patchDraft({
          plan_code: plan,
          revision_limit: plan === 'silver' ? 3 : null,
        })
        markSaved()
        setPaymentBanner({
          kind: 'paid',
          text: `Pembayaran Fintar berhasil! Paket ${getPlan(plan).name} sudah aktif pada undangan ini.`,
        })
        searchParams.delete('payment')
        searchParams.delete('order')
        setSearchParams(searchParams, { replace: true })
        return
      }
      if (attempts < 6) {
        setTimeout(checkStatus, 2500)
      } else {
        setPaymentBanner({
          kind: 'pending',
          text: 'Pembayaran sedang diproses oleh Fintar. Muat ulang halaman dalam beberapa saat jika paket belum berubah.',
        })
      }
    }

    checkStatus()
    return () => {
      active = false
    }
  }, [searchParams, id])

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
      setOwnerId(row.owner_id)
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
    return (
      <div className={`flex min-h-dvh items-center justify-center text-sm ${dark ? 'bg-[#0F1014] text-zinc-400' : 'bg-[#F4F5F7] text-neutral-500'}`}>
        Memuat Page Builder SAISFI…
      </div>
    )
  }
  if (loadError || !draft) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F4F5F7] p-8 text-center">
        <p className="text-sm text-rose-600">{loadError || 'Gagal memuat undangan'}</p>
        <Link
          to={isSuperAdmin ? '/superadmin' : '/admin/invitations'}
          className="mt-4 rounded-full bg-[#18181B] px-4 py-2 text-xs font-semibold text-white"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    )
  }

  const isEditingOthers = Boolean(isSuperAdmin && profile?.id && ownerId && ownerId !== profile.id)
  const backPath = isEditingOthers ? '/superadmin' : '/admin/invitations'

  const selectedSection = draft.sections.find((s) => s.id === selectedId) ?? null
  const SelectedDef = selectedSection ? sectionRegistry[selectedSection.type] : null
  const currentPlan = getPlan(draft.plan_code)

  async function handlePublishClick() {
    if (!draft) return
    if (draft.plan_code === 'free' && !isSuperAdmin) {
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

  async function handleSuperAdminPlanChange(nextPlan: PlanCode) {
    if (!draft) return
    setSaveError(null)
    const { error } = await supabase.rpc('superadmin_activate_invitation_plan', {
      p_invitation_id: draft.id,
      p_plan_code: nextPlan,
      p_order_id: null,
    })
    if (error) return setSaveError(error.message)
    patchDraft({
      plan_code: nextPlan,
      revision_limit: nextPlan === 'silver' ? 3 : null,
    })
    markSaved()
  }

  async function handleDeleteInvitation() {
    if (!draft) return
    if (!window.confirm(`Hapus permanen undangan "${draft.title}" beserta seluruh tamu & ucapannya?`)) return
    const { error } = isSuperAdmin
      ? await supabase.rpc('superadmin_delete_invitation', { p_invitation_id: draft.id })
      : await supabase.from('invitations').delete().eq('id', draft.id)
    if (error) return setSaveError(error.message)
    navigate(backPath, { replace: true })
  }

  const shellBg = dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F4F5F7] text-[#18181B]'
  const cardBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const pillBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
  const subSurface = dark ? 'bg-[#111217]' : 'bg-[#F7F7F9]'

  return (
    <div className={`flex h-dvh flex-col transition-colors duration-200 ${shellBg}`}>
      {/* TOP FLOATING FINEXY BAR */}
      <header className="shrink-0 px-3 pt-3 sm:px-4">
        <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-full px-3 py-2 ${pillBg}`}>
          <div className="flex items-center gap-2.5">
            <Link
              to={backPath}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${subSurface} hover:bg-[#FF5A2C] hover:text-white`}
              aria-label="Kembali"
            >
              <ArrowLeft size={15} />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B3D] to-[#E9451E] text-white">
              <Heart size={14} className="fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="max-w-[160px] truncate text-sm font-bold sm:max-w-[240px]">{draft.title}</h1>
                {isEditingOthers && (
                  <span className="hidden items-center gap-1 rounded-full bg-[#FF5A2C]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF5A2C] sm:inline-flex">
                    <ShieldCheck size={11} /> Terima Beres (Super Admin)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500">
                {saveError ? (
                  <span className="text-rose-600">{saveError}</span>
                ) : saving ? (
                  'Menyimpan perubahan…'
                ) : dirty ? (
                  'Menunggu simpan…'
                ) : (
                  'Tersimpan otomatis'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Light / Dark quick pill */}
            <button
              type="button"
              onClick={() => setDark(!dark)}
              title={dark ? 'Mode Terang' : 'Mode Gelap'}
              className={`hidden h-8 w-8 items-center justify-center rounded-full sm:flex ${subSurface}`}
            >
              {dark ? <Sun size={14} className="text-[#FF7A52]" /> : <Moon size={14} />}
            </button>

            {/* Plan Switcher (SuperAdmin langsung ubah paket, Customer buka modal upgrade) */}
            {isSuperAdmin ? (
              <select
                value={draft.plan_code}
                onChange={(e) => handleSuperAdminPlanChange(e.target.value as PlanCode)}
                title="Ubah paket undangan (Super Admin)"
                className="rounded-full bg-[#FF5A2C]/15 px-3 py-1.5 text-xs font-semibold text-[#FF5A2C] focus:outline-none"
              >
                <option value="free">Free (Uji Coba)</option>
                <option value="silver">Silver (50k)</option>
                <option value="gold">Gold (100k)</option>
                <option value="platinum">Platinum (150k)</option>
              </select>
            ) : (
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#FF5A2C]/12 px-3 py-1.5 text-xs font-semibold text-[#FF5A2C] hover:bg-[#FF5A2C]/20"
              >
                <Crown size={13} />
                {currentPlan.name}
                {draft.revision_limit !== null && (
                  <span className="ml-0.5 text-[10px] font-normal">
                    ({draft.revision_used}/{draft.revision_limit})
                  </span>
                )}
              </button>
            )}

            <Link
              to={`/admin/invitations/${draft.id}/guests`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${subSurface} hover:opacity-80`}
            >
              <Users size={13} /> Tamu
            </Link>

            <Link
              to={`/admin/invitations/${draft.id}/checkin`}
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:inline-flex ${subSurface} hover:opacity-80`}
              title="QR Code Check-in Tamu"
            >
              <QrCode size={13} /> Check-in
            </Link>

            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishClick}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition disabled:opacity-60 ${
                draft.is_published
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-gradient-to-r from-[#FF6B3D] to-[#E9451E] hover:brightness-105'
              }`}
            >
              <Globe size={13} />
              {draft.plan_code === 'free' && !isSuperAdmin
                ? 'Pilih Paket & Publish'
                : draft.is_published
                  ? 'Publik'
                  : 'Publikasikan'}
            </button>

            {draft.is_published && (
              <a
                href={`/${draft.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex h-8 w-8 items-center justify-center rounded-full ${subSurface}`}
                title="Buka undangan publik"
              >
                <ExternalLink size={14} />
              </a>
            )}

            {isSuperAdmin && (
              <button
                type="button"
                onClick={handleDeleteInvitation}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 hover:bg-rose-500 hover:text-white"
                title="Hapus undangan (Super Admin)"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Banner Konfirmasi Pembayaran Fintar */}
      {paymentBanner && (
        <div className="px-3 pt-2.5 sm:px-4">
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs font-medium ${
              paymentBanner.kind === 'paid'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <span>{paymentBanner.text}</span>
            <button
              type="button"
              onClick={() => setPaymentBanner(null)}
              className="text-[11px] font-semibold underline"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Switcher panel untuk layar kecil (< lg) */}
      <div className="px-3 pt-2.5 lg:hidden">
        <div className={`grid grid-cols-3 rounded-full p-1 text-xs font-medium ${pillBg}`}>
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
                'flex items-center justify-center gap-1.5 rounded-full py-2 transition',
                mobilePane === key
                  ? 'bg-[#18181B] text-white'
                  : 'text-neutral-500',
              )}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tiga Panel Bento Finexy */}
      <div className="grid min-h-0 flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[285px_1fr_360px]">
        {/* KIRI: Daftar Section */}
        <aside
          className={clsx(
            'flex min-h-0 flex-col overflow-hidden rounded-[24px]',
            cardBg,
            mobilePane === 'sections' ? 'flex' : 'hidden lg:flex',
          )}
        >
          <div className={`flex items-center justify-between border-b px-4 py-3.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">Daftar Section</span>
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#FF5A2C]"
            >
              <Plus size={13} /> Tambah
            </button>
          </div>

          {showAddMenu && (
            <div className={`border-b p-3 ${dark ? 'border-white/10 bg-[#111217]' : 'border-neutral-100 bg-[#F8F8FA]'}`}>
              <p className="mb-2 text-[11px] font-medium text-neutral-500">Pilih section untuk ditambahkan:</p>
              <div className="grid grid-cols-1 gap-1.5">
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
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs transition disabled:opacity-40 ${
                        dark
                          ? 'border-white/10 bg-[#181A20] text-zinc-200 hover:border-[#FF5A2C]'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#FF5A2C]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <def.icon size={13} className="shrink-0 text-[#FF5A2C]" />
                        <span className="truncate font-medium">{def.label}</span>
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
              dark={dark}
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
            'min-h-0 overflow-y-auto rounded-[24px] p-4 sm:p-6',
            dark ? 'bg-[#14161B] border border-white/[0.05]' : 'bg-[#EAECEF]/70 border border-black/[0.03]',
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
              planCode={draft.plan_code}
              autoScroll={draft.auto_scroll}
              autoScrollSpeed={draft.auto_scroll_speed}
              qrCheckinEnabled={draft.qr_checkin_enabled}
              preview
            />
          </PhoneFrame>
        </main>

        {/* KANAN: Editor Properti */}
        <aside
          className={clsx(
            'flex min-h-0 flex-col overflow-hidden rounded-[24px]',
            cardBg,
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex',
          )}
        >
          <div className={`border-b p-2.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
            <div className={`grid grid-cols-4 gap-1 rounded-full p-1 text-xs font-medium ${subSurface}`}>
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
                    'rounded-full py-1.5 text-center transition',
                    rightTab === key
                      ? dark
                        ? 'bg-white font-semibold text-neutral-900 shadow-xs'
                        : 'bg-[#18181B] font-semibold text-white shadow-xs'
                      : 'text-neutral-500 hover:text-[#FF5A2C]',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto bg-white p-4 text-neutral-900">
            {rightTab === 'section' && (
              <>
                {selectedSection && SelectedDef ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5A2C]/12 text-[#FF5A2C]">
                          <SelectedDef.icon size={14} />
                        </span>
                        <h2 className="text-sm font-bold">{SelectedDef.label}</h2>
                      </div>
                      {SelectedDef.requiredPlan && <PlanBadge required={SelectedDef.requiredPlan} />}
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
                <div className="space-y-3 rounded-2xl border border-neutral-200 bg-[#F8F8FA] p-3.5">
                  <p className="text-xs font-bold text-neutral-800">Fitur Interaktif Undangan</p>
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
                      className="h-4 w-4 rounded accent-[#FF5A2C]"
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
                      className="h-4 w-4 rounded accent-[#FF5A2C]"
                    />
                  </label>
                  <Link
                    to={`/admin/invitations/${draft.id}/checkin`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#18181B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#FF5A2C]"
                  >
                    <QrCode size={13} /> Buka Scanner Check-in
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
                        'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition',
                        active ? 'border-[#FF5A2C] bg-[#FF5A2C]/5' : 'border-neutral-200 hover:border-neutral-400',
                      )}
                    >
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-black/10"
                        style={{ backgroundColor: tpl.default_theme.background, color: tpl.default_theme.primary }}
                      >
                        <span className="text-sm font-bold">Aa</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{tpl.name}</p>
                        {tpl.description && <p className="truncate text-xs text-neutral-500">{tpl.description}</p>}
                      </div>
                      {active && <Check size={16} className="text-[#FF5A2C]" />}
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
                <p className="text-xs font-bold text-neutral-800">Preview Link WhatsApp (Open Graph)</p>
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

function SectionList({ dark, onPick }: { dark: boolean; onPick: () => void }) {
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
              dark={dark}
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
  dark,
  active,
  onSelect,
  onToggle,
  onRemove,
}: {
  section: Section
  dark: boolean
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
        'flex items-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-xs transition',
        active
          ? 'border-[#FF5A2C] bg-[#FF5A2C]/10 font-semibold'
          : dark
            ? 'border-white/10 bg-[#111217] hover:border-white/25'
            : 'border-neutral-200/80 bg-[#F8F8FA] hover:border-neutral-300',
        !section.visible && 'opacity-50',
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded p-1 text-neutral-400 hover:text-neutral-700"
        aria-label="Geser urutan"
      >
        <GripVertical size={14} />
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={onSelect}
      >
        <def.icon size={14} className={active ? 'shrink-0 text-[#FF5A2C]' : 'shrink-0 text-neutral-500'} />
        <span className="truncate">{def.label}</span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="rounded-full p-1 text-neutral-500 hover:bg-black/5"
        title={section.visible ? 'Sembunyikan' : 'Tampilkan'}
        aria-label={section.visible ? 'Sembunyikan' : 'Tampilkan'}
      >
        {section.visible ? <Eye size={13} /> : <EyeOff size={13} />}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-1 text-rose-500 hover:bg-rose-500/10"
        title="Hapus section"
        aria-label="Hapus"
      >
        <Trash2 size={13} />
      </button>
    </div>
  )
}
