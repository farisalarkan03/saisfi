import { useEffect, useRef, useState } from 'react'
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
  MessageCircle,
  Moon,
  MoreVertical,
  Palette,
  Plus,
  QrCode,
  Redo2,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react'
import InvitationRenderer from '@/components/InvitationRenderer'
import PhoneFrame from '@/components/PhoneFrame'
import { PlanBadge, PlanLockBanner } from '@/components/PlanGateNotice'
import { detectPremiumUsage, planCovers, type PremiumUse } from '@/lib/premiumUsage'
import UpgradePlanModal from '@/components/UpgradePlanModal'
import PaymentSuccessModal, { type PaymentReceipt } from '@/components/PaymentSuccess'
import HelpChat from '@/components/helpchat/HelpChat'
import { BUILDER_CHAT_TREE } from '@/components/helpchat/builderChatTree'
import SpotlightTour, { type TourStep } from '@/components/helpchat/SpotlightTour'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { useProfile } from '@/hooks/useProfile'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { normalizeMusicProps } from '@/lib/musicPresets'
import { generateAndUploadCoverOgImage, isAutoCoverOgUrl } from '@/lib/ogCover'
import { getPlan, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import { buildSlugSuggestions, validateInvitationSlug, withShortCode } from '@/lib/slug'
import { FONT_BODY_OPTIONS, FONT_HEADING_OPTIONS } from '@/lib/theme'
import { ColorField, DateField, SelectField, TextAreaField, TextField } from '@/sections/fields/Fields'
import { ImageField } from '@/sections/fields/ImageField'
import { sectionRegistry, sectionTypeList } from '@/sections/registry'
import { useBuilder } from '@/stores/builderStore'
import type { InvitationRow, TemplateRow } from '@/types/db'
import { MetaSchema, SectionSchema, ThemeSchema, type Section } from '@/types/sections'

type RightTab = 'section' | 'theme' | 'template' | 'seo'
type MobilePane = 'sections' | 'preview' | 'design'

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
    select,
    add,
    patchProps,
    patchTheme,
    patchMeta,
    patchDraft,
    applyTemplate,
    setSaving,
    markSaved,
    undo,
    redo,
    past,
    future,
  } = useBuilder()

  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [rightTab, setRightTab] = useState<RightTab>('section')
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview')
  const [publishReview, setPublishReview] = useState<PremiumUse[] | null>(null)
  const [updatedFlash, setUpdatedFlash] = useState(false)
  const [editSheet, setEditSheet] = useState(false)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showMobileActions, setShowMobileActions] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [helpMounted, setHelpMounted] = useState(false)
  const [showTour, setShowTour] = useState(false)

  // Buka bantuan otomatis sekali untuk user baru yang pertama kali masuk builder.
  useEffect(() => {
    if (!draft) return
    const key = 'saisfi_builder_help_seen'
    if (!sessionStorage.getItem(key)) {
      setHelpMounted(true)
      setShowHelp(true)
      sessionStorage.setItem(key, '1')
    }
  }, [draft?.id])

  const openHelp = () => {
    setHelpMounted(true)
    setShowHelp(true)
  }

  const handleTourStep = (index: number) => {
    if (index === 0) {
      // Tunjukkan daftar section (desktop: panel kiri; mobile: tab Section)
      setMobilePane('sections')
      setEditSheet(false)
      setRightTab('section')
    } else if (index === 1) {
      // Tunjukkan editor (desktop: panel kanan; mobile: sheet editor)
      setRightTab('section')
      if (window.innerWidth < 1024) {
        setMobilePane('preview')
        setEditSheet(true)
      } else {
        // pastikan tidak dalam mode tab 'sections' mobile-state yang aneh; desktop pakai panel kanan
        setMobilePane('preview')
        setEditSheet(false)
      }
    } else if (index === 2) {
      // Fokus ke preview saja
      setMobilePane('preview')
      setEditSheet(false)
    } else {
      setMobilePane('preview')
      setEditSheet(false)
    }
  }

  const startTour = () => {
    setShowHelp(false)
    setShowTour(true)
    handleTourStep(0)
  }

  const builderTourSteps: TourStep[] = [
    {
      target: ['[data-tour="builder-sections"]', '[data-tour="builder-mobile-nav-sections"]'],
      title: 'Pilih bagian (Section)',
      body: 'Panel ini berisi daftar section undangan (Cover, Couple, Acara, Galeri, dll). Klik salah satu section untuk mulai mengedit isinya.',
      placement: 'right',
    },
    {
      target: ['[data-tour="builder-editor-aside"]', '[data-tour="builder-editor-panel"]', '[data-tour="builder-mobile-edit"]'],
      title: 'Edit isi undangan',
      body: 'Di panel ini kamu ubah teks, foto, dan detail section yang dipilih. Perubahan tersimpan otomatis.',
      placement: 'left',
    },
    {
      target: '[data-tour="builder-preview"]',
      title: 'Preview langsung',
      body: 'Hasil edit langsung tampil di preview HP ini, jadi kamu bisa cek tampilannya sebelum dibagikan.',
      placement: 'right',
    },
    {
      target: ['[data-tour="builder-actions"]', '[data-tour="builder-mobile-actions"]'],
      title: 'Simpan & Publikasikan',
      body: 'Kalau sudah siap, tekan Publikasikan/Perbarui. Setelah tayang, bagikan link dari menu Tamu/QR Check-in.',
      placement: 'bottom',
    },
  ]
  const [publishing, setPublishing] = useState(false)
  const [generatingOg, setGeneratingOg] = useState(false)
  const autoOgInitForIdRef = useRef<string | null>(null)
  const [paymentBanner, setPaymentBanner] = useState<{ kind: 'pending' | 'paid'; text: string } | null>(null)
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceipt | null>(null)

  // Pintasan keyboard undo/redo (field teks tetap memakai undo bawaan browser)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return
      const k = e.key.toLowerCase()
      if (k !== 'z' && k !== 'y') return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      e.preventDefault()
      if (k === 'y' || e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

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
        .select('payment_status, plan_code, amount_idr, discount_idr, referral_code')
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
        setPaymentBanner(null)
        setPaymentReceipt({
          orderId,
          planName: getPlan(plan).name,
          amount: ord.amount_idr,
          discount: ord.discount_idr ?? 0,
          referralCode: ord.referral_code ?? null,
          invitationId: id,
          invitationTitle: draft?.title,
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
        if (!parsed.success) return []
        const sec = parsed.data
        return [sec.type === 'music' ? { ...sec, props: normalizeMusicProps(sec.props) } : sec]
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

  // Buat gambar OG otomatis dari halaman cover pertama bila undangan belum memiliki OG Image
  useEffect(() => {
    if (!draft || loading) return
    if (autoOgInitForIdRef.current === draft.id) return
    autoOgInitForIdRef.current = draft.id
    if (draft.meta.ogImage.trim()) return

    let cancelled = false
    setGeneratingOg(true)
    generateAndUploadCoverOgImage({
      templateId: draft.template_id,
      theme: draft.theme,
      sections: draft.sections,
      title: draft.title,
    })
      .then((url) => {
        if (cancelled) return
        const cur = useBuilder.getState().draft
        if (cur && cur.id === draft.id && !cur.meta.ogImage.trim()) {
          patchMeta({ ogImage: url })
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setGeneratingOg(false)
      })

    return () => {
      cancelled = true
    }
  }, [draft?.id, loading, patchMeta])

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
      const saveVersion = useBuilder.getState().version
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
        markSaved(saveVersion)
      }
    }, 1500)

    return () => clearTimeout(t)
  }, [draft, dirty, setSaving, markSaved])

  if (loading) {
    return (
      <div className={`flex min-h-dvh items-center justify-center text-sm ${dark ? 'bg-[#0F1014] text-zinc-400' : 'bg-[#F6F8FB] text-neutral-500'}`}>
        Memuat Page Builder SAISFI…
      </div>
    )
  }
  const routes = getAppRoutes()
  if (loadError || !draft) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FB] p-8 text-center">
        <p className="text-sm text-rose-600">{loadError || 'Gagal memuat undangan'}</p>
        <Link
          to={isSuperAdmin ? routes.superadmin : routes.invitations}
          className="mt-4 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    )
  }

  const isEditingOthers = Boolean(isSuperAdmin && profile?.id && ownerId && ownerId !== profile.id)
  const backPath = isEditingOthers ? routes.superadmin : routes.invitations

  const selectedSection = draft.sections.find((s) => s.id === selectedId) ?? null
  const SelectedDef = selectedSection ? sectionRegistry[selectedSection.type] : null
  const currentPlan = getPlan(draft.plan_code)

  function handlePublishClick() {
    if (!draft) return
    if (draft.plan_code === 'free' && !isSuperAdmin) {
      setShowUpgradeModal(true)
      return
    }
    if (draft.is_published) {
      void handleUpdateLive()
      return
    }
    const used = detectPremiumUsage(draft)
    if (used.length > 0) {
      setPublishReview(used)
      return
    }
    void doPublishToggle()
  }

  // Tunggu autosave selesai agar snapshot tayang memakai data terbaru
  async function waitSaved() {
    for (let i = 0; i < 30; i++) {
      const st = useBuilder.getState()
      if (!st.dirty && !st.saving) return
      await new Promise((r) => setTimeout(r, 200))
    }
  }

  /**
   * Sinkronkan OG Image dari tampilan halaman pertama (gerbang cover) jika pengguna belum
   * memasang OG Image kustom manual (atau jika dipaksa lewat tombol "Ambil dari Halaman Cover").
   */
  async function syncCoverOgImage(force = false): Promise<string | null> {
    const cur = useBuilder.getState().draft
    if (!cur) return null
    if (!force && !isAutoCoverOgUrl(cur.meta.ogImage)) return null

    setGeneratingOg(true)
    try {
      const url = await generateAndUploadCoverOgImage({
        templateId: cur.template_id,
        theme: cur.theme,
        sections: cur.sections,
        title: cur.title,
        previousOgImage: cur.meta.ogImage,
      })
      const latest = useBuilder.getState().draft
      if (!latest || latest.id !== cur.id) return url

      const nextMeta = { ...latest.meta, ogImage: url }
      const saveVer = useBuilder.getState().version
      const { error } = await supabase
        .from('invitations')
        .update({ meta: nextMeta })
        .eq('id', latest.id)

      patchMeta({ ogImage: url })
      if (!error) {
        markSaved(saveVer + 1)
      }
      return url
    } finally {
      setGeneratingOg(false)
    }
  }

  // Tombol "Perbarui": menerapkan editan terbaru ke undangan yang sudah tayang
  async function handleUpdateLive() {
    if (!draft) return
    if (draft.plan_code === 'silver') {
      const left = draft.revision_limit !== null ? draft.revision_limit - draft.revision_used : null
      if (left !== null && !isSuperAdmin) {
        if (left <= 0) {
          setSaveError('Kuota revisi Silver sudah habis. Upgrade ke Gold atau Platinum untuk revisi tanpa batas.')
          return
        }
        if (!window.confirm(`Perbarui undangan yang sudah tayang? Ini memakai 1 kuota revisi (sisa ${left} dari ${draft.revision_limit}).`)) return
      }
      if (!(await handleRepublishRevision())) return
    } else {
      // Gold/Platinum: editan otomatis tayang, pastikan sudah tersimpan & OG cover ikut diperbarui
      setPublishing(true)
      try {
        await waitSaved()
        await syncCoverOgImage(false).catch(() => null)
      } finally {
        setPublishing(false)
      }
    }
    setUpdatedFlash(true)
    setTimeout(() => setUpdatedFlash(false), 2200)
  }

  function handleTakeDown() {
    if (!window.confirm('Tarik undangan dari publik dan jadikan draft? Link undangan tidak akan bisa dibuka tamu sampai dipublikasikan lagi.')) return
    void doPublishToggle()
  }

  async function doPublishToggle() {
    if (!draft) return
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
    await waitSaved()
    await syncCoverOgImage(false).catch(() => null)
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

  async function handleRepublishRevision(): Promise<boolean> {
    if (!draft) return false
    setPublishing(true)
    setSaveError(null)
    await waitSaved()
    await syncCoverOgImage(false).catch(() => null)
    const { data: res, error } = await supabase.rpc('publish_invitation_revision', {
      p_invitation_id: draft.id,
    })
    setPublishing(false)
    if (error) {
      setSaveError(error.message)
      return false
    }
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
    return true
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

  const shellBg = dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F6F8FB] text-[#111315]'
  const cardBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const pillBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
  const subSurface = dark ? 'bg-[#111217]' : 'bg-[#F6F8FB]'

  return (
    <div className={`flex h-dvh flex-col transition-colors duration-200 ${dark ? 'dash-dark' : ''} ${shellBg}`}>
      {/* TOP FLOATING FINEXY BAR */}
      <header className="shrink-0 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
        <div className={`flex items-center justify-between gap-2 rounded-2xl px-2.5 py-2 lg:rounded-full lg:px-3 ${pillBg}`}>
          {/* Kiri: Tombol kembali + judul + status simpan */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <Link
              to={backPath}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition lg:h-8 lg:w-8 ${subSurface} hover:bg-emerald-600 hover:text-white`}
              aria-label="Kembali"
            >
              <ArrowLeft size={16} />
            </Link>
            <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315] sm:flex">
              <Heart size={14} className="fill-[#111315]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-bold leading-tight">{draft.title}</h1>
                {isEditingOthers && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 md:inline-flex">
                    <ShieldCheck size={11} /> Terima Beres
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-neutral-500">
                <span
                  className={clsx(
                    'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
                    saveError ? 'bg-rose-500' : saving || dirty ? 'bg-amber-500' : 'bg-emerald-500',
                  )}
                />
                <span className="truncate">
                  {saveError ? (
                    <span className="text-rose-600">{saveError}</span>
                  ) : saving ? (
                    'Menyimpan…'
                  ) : dirty ? (
                    'Belum tersimpan…'
                  ) : (
                    'Tersimpan otomatis'
                  )}
                </span>
              </p>
            </div>
          </div>

          {/* Kanan Mobile (< lg): 1 tombol utama + menu titik tiga agar tidak bertumpuk */}
          <div data-tour="builder-mobile-actions" className="flex shrink-0 items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition disabled:opacity-30 ${subSurface}`}
              aria-label="Urungkan"
            >
              <Undo2 size={16} />
            </button>
            {future.length > 0 && (
              <button
                type="button"
                onClick={redo}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition ${subSurface}`}
                aria-label="Ulangi"
              >
                <Redo2 size={16} />
              </button>
            )}
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishClick}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-white shadow-xs transition disabled:opacity-60 ${
                draft.is_published
                  ? 'bg-[#1E7AD2] hover:bg-[#1A6BB8]'
                  : 'bg-[#D9F95F] !text-[#111315] hover:brightness-95'
              }`}
            >
              {draft.is_published ? (
                <RefreshCw size={13} className={clsx('shrink-0', publishing && 'animate-spin')} />
              ) : (
                <Globe size={13} className="shrink-0" />
              )}
              <span>
                {draft.is_published ? (updatedFlash ? 'Tayang ✓' : 'Perbarui') : 'Publish'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowMobileActions(true)}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${subSurface}`}
              aria-label="Menu lainnya"
              title="Menu lainnya"
            >
              <MoreVertical size={16} />
            </button>
          </div>

          {/* Kanan Desktop (lg+): Semua aksi dalam 1 baris */}
          <div data-tour="builder-actions" className="hidden shrink-0 items-center gap-1.5 lg:flex">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              title="Urungkan (Ctrl+Z)"
              className={`flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30 ${subSurface}`}
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              title="Ulangi (Ctrl+Shift+Z)"
              className={`flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30 ${subSurface}`}
            >
              <Redo2 size={14} />
            </button>
            <button
              type="button"
              onClick={openHelp}
              title="Chat Help"
              aria-label="Buka Chat Help"
              className={`flex h-8 w-8 items-center justify-center rounded-full ${subSurface}`}
            >
              <MessageCircle size={14} />
            </button>
            <button
              type="button"
              onClick={() => setDark(!dark)}
              title={dark ? 'Mode Terang' : 'Mode Gelap'}
              className={`flex h-8 w-8 items-center justify-center rounded-full ${subSurface}`}
            >
              {dark ? <Sun size={14} className="text-[#D9F95F]" /> : <Moon size={14} />}
            </button>

            {isSuperAdmin ? (
              <select
                value={draft.plan_code}
                onChange={(e) => handleSuperAdminPlanChange(e.target.value as PlanCode)}
                title="Ubah paket undangan (Super Admin)"
                className="rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]"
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
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/20"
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
              to={routes.invitationGuests(draft.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${subSurface} hover:opacity-80`}
            >
              <Users size={13} /> Tamu
            </Link>

            <Link
              to={routes.invitationCheckin(draft.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${subSurface} hover:opacity-80`}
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
                  ? 'bg-[#1E7AD2] hover:bg-[#1A6BB8]'
                  : 'bg-[#D9F95F] !text-[#111315] hover:brightness-95'
              }`}
            >
              {draft.is_published ? (
                <RefreshCw size={13} className={clsx(publishing && 'animate-spin')} />
              ) : (
                <Globe size={13} />
              )}
              {draft.is_published
                ? updatedFlash
                  ? 'Tayang ✓'
                  : draft.plan_code === 'silver' && draft.revision_limit !== null
                    ? `Perbarui (${draft.revision_used}/${draft.revision_limit})`
                    : 'Perbarui'
                : draft.plan_code === 'free' && !isSuperAdmin
                  ? 'Pilih Paket & Publish'
                  : 'Publikasikan'}
            </button>

            {draft.is_published && (
              <button
                type="button"
                onClick={handleTakeDown}
                disabled={publishing}
                title="Tarik dari publik (jadikan draft)"
                className={`flex h-8 w-8 items-center justify-center rounded-full ${subSurface} hover:bg-rose-500/15 hover:text-rose-600`}
              >
                <EyeOff size={14} />
              </button>
            )}

            {draft.is_published && (
              <a
                href={publicUrl(`/invite/${draft.slug}`)}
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

      {/* Tiga Panel Bento Finexy */}
      <div className="grid min-h-0 flex-1 gap-3 p-2.5 sm:gap-4 sm:p-4 lg:grid-cols-[285px_1fr_360px]">
        {/* KIRI: Daftar Section */}
        <aside
          data-tour="builder-sections"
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
              className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-600"
            >
              <Plus size={13} /> Tambah
            </button>
          </div>

          {showAddMenu && (
            <div className={`border-b p-3 ${dark ? 'border-white/10 bg-[#111217]' : 'border-neutral-100 bg-[#F6F8FB]'}`}>
              <p className="mb-2 text-[11px] font-medium text-neutral-500">Pilih section untuk ditambahkan:</p>
              <div className="grid max-h-[45dvh] grid-cols-2 gap-1.5 overflow-y-auto lg:max-h-none lg:grid-cols-1">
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
                        setEditSheet(true)
                        setMobilePane('preview')
                      }}
                      className={`flex min-h-11 items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs transition disabled:opacity-40 lg:min-h-0 ${
                        dark
                          ? 'border-white/10 bg-[#181A20] text-zinc-200 hover:border-emerald-600'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:border-emerald-600'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <def.icon size={13} className="shrink-0 text-emerald-600" />
                        <span className="truncate font-medium">{def.label}</span>
                      </span>
                      {def.requiredPlan && <PlanBadge required={def.requiredPlan} />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-24 lg:pb-3">
            <SectionList
              dark={dark}
              onPick={() => {
                setRightTab('section')
                setEditSheet(true)
                setMobilePane('preview')
              }}
            />
          </div>
        </aside>

        {/* TENGAH: Preview HP */}
        <main
          data-tour="builder-preview"
          className={clsx(
            'min-h-0 overflow-y-auto rounded-[20px] p-2 pb-24 sm:rounded-[24px] sm:p-6 sm:pb-24 lg:pb-6',
            dark ? 'bg-[#14161B] border border-white/[0.05]' : 'bg-[#EAECEF]/70 border border-black/[0.03]',
            mobilePane === 'preview' ? 'block' : 'hidden lg:block',
            mobilePane === 'preview' && editSheet && 'pb-[58dvh] sm:pb-[58dvh] lg:pb-6',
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
              selectedSectionId={rightTab === 'section' ? selectedId : null}
              onSectionClick={(sid) => {
                select(sid)
                setRightTab('section')
                setEditSheet(true)
              }}
            />
          </PhoneFrame>
        </main>

        {/* KANAN: Editor Properti */}
        <aside
          data-tour="builder-editor-aside"
          className={clsx(
            'flex min-h-0 flex-col overflow-hidden rounded-[24px]',
            cardBg,
            mobilePane === 'design'
              ? 'flex'
              : editSheet && rightTab === 'section'
                ? 'fixed inset-x-0 bottom-0 z-40 flex max-h-[55dvh] rounded-b-none border-b-0 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] lg:static lg:max-h-none lg:rounded-b-[24px] lg:border-b lg:shadow-none'
                : 'hidden lg:flex',
          )}
        >
          <div className={`border-b p-2 sm:p-2.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
            <div
              className={clsx(
                'grid-cols-4 gap-1 rounded-full p-1 text-[11px] font-medium sm:text-xs',
                mobilePane !== 'design' ? 'hidden lg:grid' : 'grid',
                subSurface,
              )}
            >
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
                    'min-h-10 truncate rounded-full px-1 py-2 text-center transition sm:py-1.5 lg:min-h-0',
                    key === 'section' && 'hidden lg:block',
                    rightTab === key
                      ? dark
                        ? 'bg-white font-semibold text-neutral-900 shadow-xs'
                        : 'bg-[#111315] font-semibold text-white shadow-xs'
                      : 'text-neutral-500 hover:text-emerald-600',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

          </div>

          <div className="builder-editor min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white p-3 pb-24 text-neutral-900 sm:p-4 sm:pb-24 lg:pb-4">
            {rightTab === 'section' && (
              <>
                {selectedSection && SelectedDef ? (
                  <div className="space-y-4">
                    <div data-tour="builder-editor-panel" className="sticky -top-3 z-10 -mx-3 -mt-3 flex items-center justify-between border-b border-neutral-100 bg-white px-3 py-2.5 sm:-top-4 sm:-mx-4 sm:-mt-4 sm:px-4 lg:static lg:mx-0 lg:mt-0 lg:px-0 lg:pt-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600">
                          <SelectedDef.icon size={14} />
                        </span>
                        <h2 className="text-sm font-bold">{SelectedDef.label}</h2>
                      </div>
                      <div className="flex items-center gap-2">
                        {SelectedDef.requiredPlan && <PlanBadge required={SelectedDef.requiredPlan} />}
                        <button
                          type="button"
                          onClick={() => setEditSheet(false)}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 lg:hidden"
                          aria-label="Tutup editor"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                    <SelectedDef.Editor
                      props={selectedSection.props as never}
                      onChange={(patch) => patchProps(selectedSection.id, patch)}
                    />
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-neutral-500">
                    <p>Pilih section untuk mengedit isinya.</p>
                    <button
                      type="button"
                      onClick={() => setEditSheet(false)}
                      className="mt-3 rounded-full bg-[#111315] px-4 py-2 font-semibold text-white lg:hidden"
                    >
                      Tutup
                    </button>
                  </div>
                )}
              </>
            )}

            {rightTab === 'theme' && (
              <div className="space-y-4">
                <div className="space-y-3 rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-3.5">
                  <p className="text-xs font-bold text-neutral-800">Fitur Interaktif Undangan</p>
                  {!currentPlan.autoScroll && (
                    <PlanLockBanner
                      required="gold"
                      featureName="Auto Scroll Undangan"
                    />
                  )}
                  <label className="flex items-center justify-between gap-2 text-xs text-neutral-700">
                    <span>Aktifkan Auto Scroll Otomatis (Gold+)</span>
                    <input
                      type="checkbox"
                      checked={draft.auto_scroll}
                      onChange={(e) => patchDraft({ auto_scroll: e.target.checked })}
                      className="h-4 w-4 rounded accent-emerald-600"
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
                    />
                  )}
                  <label className="flex items-center justify-between gap-2 text-xs text-neutral-700">
                    <span>Tampilkan E-Pass QR di Undangan Tamu (Platinum)</span>
                    <input
                      type="checkbox"
                      checked={draft.qr_checkin_enabled}
                      onChange={(e) => patchDraft({ qr_checkin_enabled: e.target.checked })}
                      className="h-4 w-4 rounded accent-emerald-600"
                    />
                  </label>
                  <Link
                    to={`/admin/invitations/${draft.id}/checkin`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#111315] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    <QrCode size={13} /> Buka Scanner Check-in
                  </Link>
                </div>

                {!currentPlan.customColor && (
                  <PlanLockBanner
                    required="platinum"
                    featureName="Custom Warna & Style Font Bebas"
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
                        active ? 'border-emerald-600 bg-emerald-500/5' : 'border-neutral-200 hover:border-neutral-400',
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
                      {active && <Check size={16} className="text-emerald-600" />}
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
                <div className="space-y-1.5">
                  <TextField
                    label="Slug URL"
                    value={draft.slug}
                    onChange={(slug) => patchDraft({ slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                    hint={`URL publik: ${publicUrl(`/invite/${draft.slug}`)}`}
                  />
                  {saveError?.includes('sudah digunakan') && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800">
                      <p className="font-semibold">{saveError}</p>
                      <p className="mt-1 text-rose-700">Klik salah satu variasi unik di bawah:</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {buildSlugSuggestions(draft.title || draft.slug).map((alt) => (
                          <button
                            key={alt}
                            type="button"
                            onClick={() => patchDraft({ slug: alt })}
                            className="rounded-full border border-rose-300 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-neutral-800 hover:bg-[#D9F95F]"
                          >
                            /{alt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => patchDraft({ slug: withShortCode(draft.title || draft.slug) })}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    + Buat variasi slug unik otomatis
                  </button>
                </div>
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
                  placeholder={`Dengan penuh suka cita, kami mengundang Anda ke acara pernikahan ${draft.title}.`}
                />
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600">
                      {isAutoCoverOgUrl(draft.meta.ogImage)
                        ? 'Otomatis memakai tangkapan Halaman Pertama (Cover)'
                        : 'Menggunakan OG Image kustom'}
                    </span>
                    <button
                      type="button"
                      disabled={generatingOg}
                      onClick={() => {
                        setSaveError(null)
                        void syncCoverOgImage(true).catch((e: unknown) =>
                          setSaveError(e instanceof Error ? e.message : 'Gagal membuat gambar OG dari cover'),
                        )
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 transition hover:bg-neutral-200 disabled:opacity-50"
                    >
                      <RefreshCw size={11} className={generatingOg ? 'animate-spin' : ''} />
                      {generatingOg ? 'Membuat…' : 'Ambil dari Halaman Cover'}
                    </button>
                  </div>
                  <ImageField
                    label="OG Image"
                    value={draft.meta.ogImage}
                    onChange={(ogImage) => patchMeta({ ogImage })}
                    hint="Default: tangkapan utuh halaman pertama (gerbang cover) undangan. Diperbarui otomatis setiap klik Publikasikan/Perbarui, atau unggah gambar sendiri jika ingin kustom."
                  />
                </div>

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

      {/* Floating iOS-style Bottom Navigation Bar khusus Mobile (< lg) */}
      <nav
        aria-label="Navigasi builder mobile"
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4 lg:hidden"
      >
        <div
          data-tour="builder-mobile-nav"
          className={clsx(
            'pointer-events-auto flex items-center gap-1.5 rounded-full border p-1.5 backdrop-blur-xl',
            dark
              ? 'border-white/15 bg-[#181A20]/85 shadow-[0_12px_36px_-6px_rgba(0,0,0,0.55),0_4px_12px_-2px_rgba(0,0,0,0.3)]'
              : 'border-black/[0.08] bg-white/85 shadow-[0_12px_36px_-6px_rgba(0,0,0,0.22),0_4px_12px_-2px_rgba(0,0,0,0.08)]',
          )}
        >
          {(
            [
              ['sections', 'Section', Layers],
              ['preview', 'Preview', Eye],
              ['design', 'Desain', Palette],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = mobilePane === key
            return (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                data-tour={key === 'sections' ? 'builder-mobile-nav-sections' : key === 'design' ? 'builder-mobile-nav-design' : 'builder-mobile-nav-preview'}
                onClick={() => {
                  setMobilePane(key)
                  if (key !== 'design') setEditSheet(false)
                  if (key === 'design' && rightTab === 'section') setRightTab('theme')
                }}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'flex h-12 w-16 items-center justify-center rounded-full transition-all duration-200',
                  active
                    ? 'bg-[#D9F95F] text-[#111315] shadow-sm'
                    : dark
                      ? 'text-zinc-400 hover:bg-white/10'
                      : 'text-neutral-500 hover:bg-neutral-100/80',
                )}
              >
                <Icon size={20} strokeWidth={active ? 2.25 : 2} />
              </button>
            )
          })}
        </div>
      </nav>

      {/* Bottom Sheet Menu Aksi Mobile (< lg) */}
      {showMobileActions && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden"
          onClick={() => setShowMobileActions(false)}
        >
          <div
            className={`w-full rounded-t-[24px] p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl ${
              dark ? 'bg-[#181A20] text-zinc-100' : 'bg-white text-neutral-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold">Menu Undangan</p>
              <button
                type="button"
                onClick={() => setShowMobileActions(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${subSurface}`}
                aria-label="Tutup menu"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {isSuperAdmin ? (
                <label className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}>
                  <span className="flex items-center gap-2 text-emerald-600">
                    <Crown size={15} /> Paket Undangan
                  </span>
                  <select
                    value={draft.plan_code}
                    onChange={(e) => {
                      handleSuperAdminPlanChange(e.target.value as PlanCode)
                      setShowMobileActions(false)
                    }}
                    className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-900"
                  >
                    <option value="free">Free (Uji Coba)</option>
                    <option value="silver">Silver (50k)</option>
                    <option value="gold">Gold (100k)</option>
                    <option value="platinum">Platinum (150k)</option>
                  </select>
                </label>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false)
                    setShowUpgradeModal(true)
                  }}
                  className="flex w-full items-center justify-between rounded-2xl bg-emerald-500/12 px-3.5 py-3 text-xs font-semibold text-emerald-600"
                >
                  <span className="flex items-center gap-2">
                    <Crown size={15} />
                    Paket: {currentPlan.name}
                    {draft.revision_limit !== null && ` (${draft.revision_used}/${draft.revision_limit} revisi)`}
                  </span>
                  <span className="underline">Upgrade</span>
                </button>
              )}

              <Link
                to={`/admin/invitations/${draft.id}/guests`}
                onClick={() => setShowMobileActions(false)}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
              >
                <Users size={15} className="text-emerald-600" /> Kelola Daftar Tamu &amp; Sebar WA
              </Link>

              <Link
                to={`/admin/invitations/${draft.id}/checkin`}
                onClick={() => setShowMobileActions(false)}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
              >
                <QrCode size={15} className="text-emerald-600" /> QR Code Check-in Tamu
              </Link>

              {draft.is_published && (
                <a
                  href={publicUrl(`/invite/${draft.slug}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowMobileActions(false)}
                  className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
                >
                  <ExternalLink size={15} className="text-emerald-600" /> Buka Halaman Undangan Publik
                </a>
              )}

              {draft.is_published && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false)
                    handleTakeDown()
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
                >
                  <EyeOff size={15} className="text-rose-500" /> Tarik dari Publik (Jadikan Draft)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setDark(!dark)
                  setShowMobileActions(false)
                }}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
              >
                {dark ? <Sun size={15} className="text-[#D9F95F]" /> : <Moon size={15} />}
                {dark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              </button>

              <button
                type="button"
                onClick={() => { setShowMobileActions(false); openHelp() }}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-semibold ${subSurface}`}
              >
                <MessageCircle size={15} className="text-[#0A74DA]" /> Chat Help
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false)
                    handleDeleteInvitation()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-2xl bg-rose-500/12 px-3.5 py-3 text-xs font-semibold text-rose-600"
                >
                  <Trash2 size={15} /> Hapus Undangan (Super Admin)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {publishReview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
          onClick={() => setPublishReview(null)}
        >
          <div
            className={`w-full max-w-md rounded-t-[24px] p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-[24px] ${
              dark ? 'bg-[#181A20] text-zinc-100' : 'bg-white text-neutral-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <p className="text-sm font-bold">Fitur premium yang dipakai</p>
              <button
                type="button"
                onClick={() => setPublishReview(null)}
                className={`flex h-9 w-9 items-center justify-center rounded-full ${subSurface}`}
                aria-label="Tutup"
              >
                <X size={16} />
              </button>
            </div>
            <p className="mb-3 text-[11px] text-neutral-500">
              Paket undangan saat ini: <b>{currentPlan.name}</b>
            </p>
            <ul className="max-h-[45dvh] space-y-1.5 overflow-y-auto">
              {publishReview.map((u) => {
                const ok = planCovers(draft.plan_code, u.required)
                return (
                  <li
                    key={u.label}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${subSurface}`}
                  >
                    <span className="min-w-0 flex-1 font-medium">{u.label}</span>
                    <PlanBadge required={u.required} />
                    <span className={ok ? 'text-emerald-600' : 'text-rose-500'}>
                      {ok ? <Check size={14} /> : <X size={14} />}
                    </span>
                  </li>
                )
              })}
            </ul>
            {publishReview.some((u) => !planCovers(draft.plan_code, u.required)) && (
              <p className="mt-3 rounded-xl bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600">
                Fitur bertanda silang belum aktif di undangan publik dengan paket saat ini. Upgrade untuk mengaktifkannya.
              </p>
            )}
            <div className="mt-4 flex gap-2">
              {publishReview.some((u) => !planCovers(draft.plan_code, u.required)) && (
                <button
                  type="button"
                  onClick={() => {
                    setPublishReview(null)
                    setShowUpgradeModal(true)
                  }}
                  className={`h-11 flex-1 rounded-full text-xs font-semibold ${subSurface}`}
                >
                  Upgrade Paket
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPublishReview(null)
                  void doPublishToggle()
                }}
                className="h-11 flex-1 rounded-full bg-[#D9F95F] text-xs font-bold text-[#111315]"
              >
                Lanjut Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {showUpgradeModal && (
        <UpgradePlanModal
          invitationId={draft.id}
          invitationTitle={draft.title}
          invitationSlug={draft.slug}
          currentPlan={draft.plan_code}
          usedFeatures={detectPremiumUsage(draft)}
          onClose={() => setShowUpgradeModal(false)}
          onPaid={(plan) => {
            patchDraft({ plan_code: plan, revision_limit: plan === 'silver' ? 3 : null })
            markSaved()
          }}
        />
      )}

      {paymentReceipt && (
        <PaymentSuccessModal receipt={paymentReceipt} onClose={() => setPaymentReceipt(null)} />
      )}

      {helpMounted && (
        <HelpChat
          mode="embedded"
          tree={BUILDER_CHAT_TREE}
          startKey="start"
          storageKey="saisfi_builder_help_seen"
          autoOpen={false}
          teaserText={null}
          title="SAISFI"
          titleAccent="Bantuan"
          whatsappMessage="Halo Admin SAISFI, saya butuh bantuan saat membuat undangan di builder."
          open={showHelp}
          onOpenChange={setShowHelp}
          onStartTour={startTour}
        />
      )}

      <SpotlightTour
        steps={builderTourSteps}
        open={showTour}
        onClose={() => setShowTour(false)}
        onStepChange={(i) => handleTourStep(i)}
      />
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
          ? 'border-emerald-600 bg-emerald-500/10 font-semibold'
          : dark
            ? 'border-white/10 bg-[#111217] hover:border-white/25'
            : 'border-neutral-200/80 bg-[#F6F8FB] hover:border-neutral-300',
        !section.visible && 'opacity-50',
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded-lg p-2.5 text-neutral-400 hover:text-neutral-700 lg:p-1"
        aria-label="Geser urutan"
      >
        <GripVertical size={15} />
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left lg:py-0"
        onClick={onSelect}
      >
        <def.icon size={15} className={active ? 'shrink-0 text-emerald-600' : 'shrink-0 text-neutral-500'} />
        <span className="truncate">{def.label}</span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="rounded-full p-2.5 text-neutral-500 hover:bg-black/5 lg:p-1"
        title={section.visible ? 'Sembunyikan' : 'Tampilkan'}
        aria-label={section.visible ? 'Sembunyikan' : 'Tampilkan'}
      >
        {section.visible ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`Hapus section "${def.label}"?`)) onRemove()
        }}
        className="rounded-full p-2.5 text-rose-500 hover:bg-rose-500/10 lg:p-1"
        title="Hapus section"
        aria-label="Hapus"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
