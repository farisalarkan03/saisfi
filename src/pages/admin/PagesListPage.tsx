import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Blocks,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FolderHeart,
  Inbox,
  LayoutTemplate,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { useProfile } from '@/hooks/useProfile'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { slugifyText } from '@/lib/slug'
import { neutralizeSpreadsheetCell } from '@/lib/safeUrl'
import { supabase } from '@/lib/supabase'
import { BUILTIN_PAGE_TEMPLATES } from '@/pageBuilder/presets'
import PageRenderer from '@/pageBuilder/PageRenderer'
import { createEmptySection, reIdSection } from '@/pageBuilder/store'
import TemplateLibraryModal, { SaveTemplateModal } from '@/pageBuilder/TemplateLibraryModal'
import type { BuilderPageRow, BuilderTemplateRecord, PageDocument } from '@/pageBuilder/types'

interface SubmissionRow {
  id: string
  page_id: string
  widget_id: string
  form_name: string
  payload: Record<string, unknown>
  created_at: string
}

function cloneFreshDoc(doc: PageDocument): PageDocument {
  return {
    sections: (doc.sections ?? []).map((s) => reIdSection(s)),
  }
}

export default function PagesListPage() {
  const navigate = useNavigate()
  const { dark } = useDashboardTheme()
  const { isSuperAdmin } = useProfile()

  const [pages, setPages] = useState<BuilderPageRow[]>([])
  const [subCounts, setSubCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Modals
  const [createOpen, setCreateOpen] = useState(false)
  const [tplLibraryOpen, setTplLibraryOpen] = useState(false)
  const [quickPreviewTpl, setQuickPreviewTpl] = useState<BuilderTemplateRecord | null>(null)
  const [creatingTplId, setCreatingTplId] = useState<string | null>(null)
  const [renameTarget, setRenameTarget] = useState<BuilderPageRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BuilderPageRow | null>(null)
  const [saveTplTarget, setSaveTplTarget] = useState<BuilderPageRow | null>(null)
  const [submissionsTarget, setSubmissionsTarget] = useState<BuilderPageRow | null>(null)

  const loadPages = useCallback(async () => {
    setLoading(true)
    setDbError(null)
    const { data, error } = await supabase
      .from('builder_pages')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) {
      setDbError(error.message)
      setLoading(false)
      return
    }

    const list = (data ?? []) as BuilderPageRow[]
    setPages(list)

    if (list.length > 0) {
      const { data: subs } = await supabase
        .from('builder_form_submissions')
        .select('id, page_id')
        .in(
          'page_id',
          list.map((p) => p.id),
        )
      const counts: Record<string, number> = {}
      for (const row of subs ?? []) {
        const pid = String((row as { page_id: string }).page_id)
        counts[pid] = (counts[pid] ?? 0) + 1
      }
      setSubCounts(counts)
    } else {
      setSubCounts({})
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadPages()
  }, [loadPages])

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase()
    return pages.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (!q) return true
      return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    })
  }, [pages, search, statusFilter])

  const stats = useMemo(() => {
    const published = pages.filter((p) => p.status === 'published').length
    const draft = pages.filter((p) => p.status === 'draft').length
    const totalSubs = Object.values(subCounts).reduce((a, b) => a + b, 0)
    return { total: pages.length, published, draft, totalSubs }
  }, [pages, subCounts])

  async function ensureUniquePageSlug(rawSlug: string, excludeId?: string): Promise<string> {
    let base = slugifyText(rawSlug)
    if (base.length < 2) base = `halaman-${Math.random().toString(36).slice(2, 6)}`
    base = base.slice(0, 72).replace(/-+$/g, '')

    const { data } = await supabase
      .from('builder_pages')
      .select('id, slug')
      .ilike('slug', `${base}%`)

    const taken = new Set(
      (data ?? [])
        .filter((r: { id: string; slug: string }) => r.id !== excludeId)
        .map((r: { id: string; slug: string }) => r.slug.toLowerCase()),
    )
    if (!taken.has(base)) return base
    for (let i = 2; i <= 99; i++) {
      const candidate = `${base}-${i}`
      if (!taken.has(candidate)) return candidate
    }
    return `${base}-${Math.random().toString(36).slice(2, 6)}`
  }

  async function handleDuplicate(page: BuilderPageRow) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    const nextSlug = await ensureUniquePageSlug(`${page.slug}-salinan`)
    const clonedDoc = cloneFreshDoc(page.draft_data ?? { sections: [] })

    const { data, error } = await supabase
      .from('builder_pages')
      .insert({
        owner_id: user.id,
        title: `${page.title} (Salinan)`,
        slug: nextSlug,
        status: 'draft',
        draft_data: clonedDoc,
        seo: page.seo ?? {},
        settings: page.settings ?? { showHeader: true, showFooter: true, customCss: '' },
      })
      .select('*')
      .single()

    if (!error && data) {
      await loadPages()
    }
  }

  async function handleToggleArchive(page: BuilderPageRow) {
    const nextStatus = page.status === 'archived' ? 'draft' : 'archived'
    const { error } = await supabase
      .from('builder_pages')
      .update({ status: nextStatus })
      .eq('id', page.id)
    if (!error) await loadPages()
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    const { error } = await supabase.from('builder_pages').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null)
    if (!error) await loadPages()
  }

  function copyPublicUrl(page: BuilderPageRow) {
    const url = publicUrl(`/p/${page.slug}`)
    navigator.clipboard.writeText(url)
    setCopiedId(page.id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  async function handleQuickUseTemplate(tpl: BuilderTemplateRecord) {
    if (!('sections' in tpl.content)) return
    setCreatingTplId(tpl.id)
    setDbError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Sesi login tidak ditemukan, silakan login ulang.')

      const slug = await ensureUniquePageSlug(tpl.name)
      const { data, error } = await supabase
        .from('builder_pages')
        .insert({
          owner_id: user.id,
          title: tpl.name,
          slug,
          status: 'draft',
          draft_data: cloneFreshDoc(tpl.content as PageDocument),
          seo: { metaTitle: tpl.name },
          settings: {
            showHeader: tpl.defaultSettings?.showHeader ?? true,
            showFooter: tpl.defaultSettings?.showFooter ?? true,
            customCss: tpl.defaultSettings?.customCss ?? '',
          },
        })
        .select('*')
        .single()

      if (error) throw error
      if (data) {
        navigate(getAppRoutes().pageEditor((data as BuilderPageRow).id))
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Gagal membuat halaman dari template')
    } finally {
      setCreatingTplId(null)
    }
  }

  const cardSurface = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.05] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'

  return (
    <AdminLayout
      title="Visual Page Builder"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTplLibraryOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              dark
                ? 'border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <FolderHeart size={14} className="text-[#1E7AD2]" />
            Pustaka Template
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-bold text-[#111315] shadow-xs transition hover:brightness-95"
          >
            <Plus size={14} />
            Buat Halaman
          </button>
        </div>
      }
    >
      {/* METRICS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: 'Total Halaman', val: stats.total, accent: 'bg-[#D9F95F] text-[#111315]' },
          { label: 'Tayang Publik', val: stats.published, accent: 'bg-emerald-500/15 text-emerald-600' },
          { label: 'Draf Tersimpan', val: stats.draft, accent: 'bg-[#1E7AD2]/15 text-[#1E7AD2]' },
          { label: 'Respons Form Masuk', val: stats.totalSubs, accent: 'bg-amber-500/15 text-amber-600' },
        ].map((item) => (
          <div key={item.label} className={`rounded-3xl p-4 sm:p-5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-medium ${mutedText}`}>{item.label}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${item.accent}`}>Aktif</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{item.val}</p>
          </div>
        ))}
      </div>

      {/* DB MIGRATION WARNING IF NEEDED */}
      {dbError && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold">Perhatian Penyimpanan Database Page Builder</p>
          <p className="mt-1">
            Pastikan file migrasi <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/migrations/0017_visual_page_builder.sql</code> sudah dijalankan di Supabase SQL Editor untuk menyimpan halaman &amp; template.
          </p>
        </div>
      )}

      {/* FEATURED 3 READY-TO-USE PAGE TEMPLATES */}
      <div className={`mt-5 rounded-[28px] p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
              Template Siap Pakai
            </span>
            <h2 className={`mt-1.5 text-base font-bold sm:text-lg ${dark ? 'text-white' : 'text-[#111315]'}`}>
              Pilih Template Halaman &amp; Mulai Edit
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setTplLibraryOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              dark
                ? 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                : 'border-neutral-200 bg-[#F6F8FB] text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <LayoutTemplate size={13} className="text-[#1E7AD2]" />
            Semua Template ({BUILTIN_PAGE_TEMPLATES.length})
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {BUILTIN_PAGE_TEMPLATES.slice(0, 3).map((tpl) => (
            <div
              key={tpl.id}
              className={`flex flex-col justify-between rounded-3xl border p-4 transition hover:-translate-y-0.5 ${
                dark
                  ? 'border-white/10 bg-white/[0.03] text-zinc-100'
                  : 'border-neutral-200/80 bg-[#F9FAFC] text-[#111315]'
              }`}
            >
              <div>
                <div className="relative h-40 overflow-hidden rounded-2xl border border-black/5 bg-white">
                  {tpl.thumbnail_url && (
                    <img
                      src={tpl.thumbnail_url}
                      alt={tpl.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-[#111315]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#D9F95F] backdrop-blur-xs">
                    {tpl.category}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold">{tpl.name}</h3>
                <p className={`mt-1 line-clamp-2 text-xs leading-relaxed ${mutedText}`}>{tpl.description}</p>
              </div>

              <div className="mt-4 flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickPreviewTpl(tpl)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    dark
                      ? 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <Eye size={13} /> Preview
                </button>
                <button
                  type="button"
                  disabled={creatingTplId === tpl.id}
                  onClick={() => handleQuickUseTemplate(tpl)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-extrabold text-[#111315] transition hover:brightness-95 disabled:opacity-50"
                >
                  {creatingTplId === tpl.id ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                  Pakai Template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className={`mt-5 flex flex-col justify-between gap-3 rounded-3xl p-4 sm:flex-row sm:items-center ${cardSurface}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'published', label: 'Tayang' },
              { id: 'draft', label: 'Draf' },
              { id: 'archived', label: 'Arsip' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-[#111315] text-white dark:bg-[#D9F95F] dark:text-[#111315]'
                  : `${mutedText} hover:bg-neutral-100 dark:hover:bg-white/5`
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau slug halaman..."
            className={`w-full rounded-full border py-2 pr-4 pl-9 text-xs outline-none transition ${
              dark
                ? 'border-white/10 bg-white/5 text-white focus:border-[#D9F95F]'
                : 'border-neutral-200 bg-[#F6F8FB] text-[#111315] focus:border-[#1E7AD2] focus:bg-white'
            }`}
          />
        </div>
      </div>

      {/* PAGES GRID / LIST */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={26} className="animate-spin text-[#1E7AD2]" />
        </div>
      ) : filteredPages.length === 0 ? (
        <div className={`mt-5 rounded-[28px] p-12 text-center ${cardSurface}`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9F95F] text-[#111315]">
            <Blocks size={26} />
          </div>
          <h3 className="mt-4 text-lg font-bold">Belum Ada Halaman Custom</h3>
          <p className={`mx-auto mt-1.5 max-w-md text-xs leading-relaxed ${mutedText}`}>
            Mulai dari kanvas kosong atau pilih template siap pakai untuk membuat halaman produk, kelas/jasa, maupun acara webinar dalam hitungan menit.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#D9F95F] px-5 py-2.5 text-xs font-extrabold text-[#111315] hover:brightness-95"
            >
              <Plus size={15} />
              Buat Halaman Pertama
            </button>
            <button
              type="button"
              onClick={() => setTplLibraryOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              <LayoutTemplate size={14} className="text-[#1E7AD2]" />
              Lihat Template Siap Pakai
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPages.map((page) => {
            const subCount = subCounts[page.id] ?? 0
            const sectionCount = page.draft_data?.sections?.length ?? 0
            return (
              <div
                key={page.id}
                className={`group flex flex-col justify-between rounded-[28px] p-5 transition hover:-translate-y-0.5 ${cardSurface}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        page.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : page.status === 'archived'
                            ? 'bg-neutral-500/15 text-neutral-500'
                            : 'bg-[#1E7AD2]/15 text-[#1E7AD2]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          page.status === 'published'
                            ? 'bg-emerald-500'
                            : page.status === 'archived'
                              ? 'bg-neutral-400'
                              : 'bg-[#1E7AD2]'
                        }`}
                      />
                      {page.status === 'published' ? 'Tayang Publik' : page.status === 'archived' ? 'Diarsipkan' : 'Draf'}
                    </span>

                    <span className={`text-[11px] ${mutedText}`}>
                      {sectionCount} section · {new Date(page.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-base font-bold">{page.title}</h3>

                  <div className="mt-1.5 flex items-center gap-1.5">
                    <code
                      className={`truncate rounded-lg px-2 py-1 text-[11px] ${
                        dark ? 'bg-white/5 text-zinc-300' : 'bg-[#F6F8FB] text-neutral-600'
                      }`}
                    >
                      /p/{page.slug}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyPublicUrl(page)}
                      title="Salin link halaman"
                      className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#111315] dark:hover:bg-white/10"
                    >
                      {copiedId === page.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    </button>
                    <a
                      href={publicUrl(page.status === 'published' ? `/p/${page.slug}` : `/p/${page.slug}?preview=1`)}
                      target="_blank"
                      rel="noreferrer"
                      title={page.status === 'published' ? 'Buka halaman publik' : 'Pratinjau draf'}
                      className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#1E7AD2] dark:hover:bg-white/10"
                    >
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>

                <div className="mt-5 border-t border-neutral-200/60 pt-4 dark:border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/admin/pages/${page.id}/editor`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-extrabold text-[#111315] transition hover:brightness-95"
                    >
                      <Blocks size={14} />
                      Edit Visual
                      <ArrowUpRight size={13} />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setSubmissionsTarget(page)}
                      title="Lihat data kiriman form"
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                        dark
                          ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <Inbox size={13} className="text-[#1E7AD2]" />
                      <span>{subCount}</span>
                    </button>
                  </div>

                  {/* Quick secondary icon bar */}
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setRenameTarget(page)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition hover:bg-neutral-100 dark:hover:bg-white/10 ${mutedText}`}
                      >
                        <Pencil size={12} /> Nama/Slug
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(page)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition hover:bg-neutral-100 dark:hover:bg-white/10 ${mutedText}`}
                      >
                        <Copy size={12} /> Duplikat
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaveTplTarget(page)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition hover:bg-neutral-100 dark:hover:bg-white/10 ${mutedText}`}
                      >
                        <BookmarkPlus size={12} /> Template
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(page)}
                        title={page.status === 'archived' ? 'Pulihkan ke Draf' : 'Arsipkan'}
                        className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-amber-600 dark:hover:bg-white/10"
                      >
                        {page.status === 'archived' ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(page)}
                        title="Hapus halaman"
                        className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL: BUAT HALAMAN BARU */}
      {createOpen && (
        <CreatePageModal
          existingPages={pages}
          ensureUniquePageSlug={ensureUniquePageSlug}
          isSuperAdmin={isSuperAdmin}
          onCreated={(newPageId) => {
            setCreateOpen(false)
            navigate(getAppRoutes().pageEditor(newPageId))
          }}
          onClose={() => setCreateOpen(false)}
        />
      )}

      {/* MODAL: PUSTAKA TEMPLATE (BUAT HALAMAN LANGSUNG DARI TEMPLATE) */}
      {tplLibraryOpen && (
        <TemplateLibraryModal
          initialKind="page"
          onApplyPage={async (doc, tplName, tplSettings) => {
            const {
              data: { user },
            } = await supabase.auth.getUser()
            if (!user) return
            const slug = await ensureUniquePageSlug(tplName)
            const { data, error } = await supabase
              .from('builder_pages')
              .insert({
                owner_id: user.id,
                title: tplName,
                slug,
                status: 'draft',
                draft_data: cloneFreshDoc(doc),
                seo: { metaTitle: tplName },
                settings: {
                  showHeader: tplSettings?.showHeader ?? true,
                  showFooter: tplSettings?.showFooter ?? true,
                  customCss: tplSettings?.customCss ?? '',
                },
              })
              .select('*')
              .single()
            setTplLibraryOpen(false)
            if (error) {
              setDbError(error.message)
              return
            }
            if (data) {
              navigate(getAppRoutes().pageEditor((data as BuilderPageRow).id))
            }
          }}
          onClose={() => setTplLibraryOpen(false)}
        />
      )}

      {/* MODAL: PRATINJAU PENUH TEMPLATE */}
      {quickPreviewTpl && 'sections' in quickPreviewTpl.content && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-5">
          <div className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white text-[#111315] shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-3.5">
              <div>
                <span className="rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
                  {quickPreviewTpl.category}
                </span>
                <span className="ml-2 text-sm font-bold">{quickPreviewTpl.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={creatingTplId === quickPreviewTpl.id}
                  onClick={() => {
                    const picked = quickPreviewTpl
                    setQuickPreviewTpl(null)
                    handleQuickUseTemplate(picked)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-1.5 text-xs font-extrabold text-[#111315] hover:brightness-95"
                >
                  Pakai Template Ini
                </button>
                <button
                  type="button"
                  onClick={() => setQuickPreviewTpl(null)}
                  className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#E9EEF5] p-3 sm:p-6">
              <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl">
                <PageRenderer
                  doc={quickPreviewTpl.content as PageDocument}
                  settings={{
                    showHeader: quickPreviewTpl.defaultSettings?.showHeader ?? false,
                    showFooter: quickPreviewTpl.defaultSettings?.showFooter ?? false,
                  }}
                  previewMode
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UBAH NAMA & SLUG */}
      {renameTarget && (
        <RenamePageModal
          page={renameTarget}
          ensureUniquePageSlug={ensureUniquePageSlug}
          onSaved={async () => {
            setRenameTarget(null)
            await loadPages()
          }}
          onClose={() => setRenameTarget(null)}
        />
      )}

      {/* MODAL: SIMPAN HALAMAN SEBAGAI TEMPLATE */}
      {saveTplTarget && (
        <SaveTemplateModal
          kind="page"
          defaultName={`Template ${saveTplTarget.title}`}
          content={saveTplTarget.draft_data}
          onClose={() => setSaveTplTarget(null)}
        />
      )}

      {/* MODAL: KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-[#111315] shadow-2xl">
            <h3 className="text-base font-bold">Hapus Halaman "{deleteTarget.title}"?</h3>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Tindakan ini permanen. URL <code className="rounded bg-neutral-100 px-1.5 py-0.5">/p/{deleteTarget.slug}</code> beserta seluruh riwayat revisi dan data kiriman form di dalamnya akan ikut terhapus.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DATA KIRIMAN FORM */}
      {submissionsTarget && (
        <FormSubmissionsModal
          page={submissionsTarget}
          onClose={() => {
            setSubmissionsTarget(null)
            loadPages()
          }}
        />
      )}
    </AdminLayout>
  )
}

function CreatePageModal({
  existingPages,
  ensureUniquePageSlug,
  onCreated,
  onClose,
}: {
  existingPages: BuilderPageRow[]
  ensureUniquePageSlug: (raw: string) => Promise<string>
  isSuperAdmin: boolean
  onCreated: (pageId: string) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState('')
  const [customSlug, setCustomSlug] = useState('')
  const [mode, setMode] = useState<'blank' | 'template' | 'duplicate'>('template')
  const [selectedTplId, setSelectedTplId] = useState<string>(BUILTIN_PAGE_TEMPLATES[0]?.id ?? '')
  const [duplicateFromId, setDuplicateFromId] = useState<string>(existingPages[0]?.id ?? '')
  const [savedTemplates, setSavedTemplates] = useState<BuilderTemplateRecord[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('builder_templates')
      .select('*')
      .eq('kind', 'page')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setSavedTemplates(data as BuilderTemplateRecord[])
      })
  }, [])

  const allTemplates = useMemo(
    () => [...BUILTIN_PAGE_TEMPLATES, ...savedTemplates],
    [savedTemplates],
  )

  async function handleCreate() {
    if (!title.trim()) {
      setError('Judul halaman wajib diisi')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Sesi login tidak ditemukan')

      const finalSlug = await ensureUniquePageSlug(customSlug.trim() || title.trim())
      let initialDoc: PageDocument = { sections: [createEmptySection(1)] }
      let initialSettings = { showHeader: true, showFooter: true, customCss: '' }

      if (mode === 'template') {
        const picked = allTemplates.find((t) => t.id === selectedTplId)
        if (picked && 'sections' in picked.content) {
          initialDoc = cloneFreshDoc(picked.content as PageDocument)
          if (picked.defaultSettings) {
            initialSettings = {
              showHeader: picked.defaultSettings.showHeader ?? true,
              showFooter: picked.defaultSettings.showFooter ?? true,
              customCss: picked.defaultSettings.customCss ?? '',
            }
          }
        }
      } else if (mode === 'duplicate') {
        const src = existingPages.find((p) => p.id === duplicateFromId)
        if (src?.draft_data) {
          initialDoc = cloneFreshDoc(src.draft_data)
        }
        if (src?.settings) {
          initialSettings = {
            showHeader: src.settings.showHeader ?? true,
            showFooter: src.settings.showFooter ?? true,
            customCss: src.settings.customCss ?? '',
          }
        }
      }

      const { data, error: err } = await supabase
        .from('builder_pages')
        .insert({
          owner_id: user.id,
          title: title.trim(),
          slug: finalSlug,
          status: 'draft',
          draft_data: initialDoc,
          seo: { metaTitle: title.trim() },
          settings: initialSettings,
        })
        .select('*')
        .single()

      if (err) throw err
      onCreated((data as BuilderPageRow).id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat halaman baru')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white p-6 text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-block rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
              Visual Page Builder
            </span>
            <h3 className="mt-1.5 text-lg font-bold">Buat Halaman Baru</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700">Judul Halaman *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kelas Intensif UI/UX Batch 5"
              className="mt-1 w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#1E7AD2]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700">
              Slug URL <span className="font-normal text-neutral-400">(otomatis unik jika dikosongkan)</span>
            </label>
            <div className="mt-1 flex items-center rounded-xl border border-neutral-200 bg-[#F6F8FB] px-3 py-2 text-xs">
              <span className="text-neutral-400">saisfi.my.id/p/</span>
              <input
                value={customSlug}
                onChange={(e) => setCustomSlug(slugifyText(e.target.value))}
                placeholder={slugifyText(title) || 'nama-halaman'}
                className="ml-1 flex-1 bg-transparent font-medium text-[#111315] outline-none"
              />
            </div>
          </div>

          {/* Starting Mode */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700">Mulai Dari</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'template', label: 'Template Siap Pakai' },
                  { id: 'blank', label: 'Kanvas Kosong' },
                  { id: 'duplicate', label: 'Duplikat Halaman' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.id === 'duplicate' && existingPages.length === 0}
                  onClick={() => setMode(opt.id)}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-40 ${
                    mode === opt.id
                      ? 'border-[#111315] bg-[#D9F95F]/35 text-[#111315]'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'template' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-neutral-700">Pilih Template Halaman</label>
              <div className="grid max-h-52 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {allTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTplId(tpl.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      selectedTplId === tpl.id
                        ? 'border-[#1E7AD2] bg-[#1E7AD2]/5 ring-2 ring-[#1E7AD2]/30'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <span className="inline-block rounded-full bg-[#D9F95F] px-2 py-0.5 text-[9px] font-bold text-[#111315]">
                      {tpl.category}
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-[#111315]">{tpl.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-500">{tpl.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'duplicate' && existingPages.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-neutral-700">Pilih Halaman Sumber</label>
              <select
                value={duplicateFromId}
                onChange={(e) => setDuplicateFromId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-xs outline-none focus:border-[#1E7AD2]"
              >
                {existingPages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} (/p/{p.slug})
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-5 py-2 text-xs font-extrabold text-[#111315] hover:brightness-95 disabled:opacity-50"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Buat & Buka Editor
          </button>
        </div>
      </div>
    </div>
  )
}

function RenamePageModal({
  page,
  ensureUniquePageSlug,
  onSaved,
  onClose,
}: {
  page: BuilderPageRow
  ensureUniquePageSlug: (raw: string, excludeId?: string) => Promise<string>
  onSaved: () => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(page.title)
  const [slug, setSlug] = useState(page.slug)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    if (!title.trim()) return setError('Judul tidak boleh kosong')
    setSaving(true)
    setError(null)
    try {
      const uniqueSlug = await ensureUniquePageSlug(slug || title, page.id)
      const { error: err } = await supabase
        .from('builder_pages')
        .update({ title: title.trim(), slug: uniqueSlug })
        .eq('id', page.id)
      if (err) throw err
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui halaman')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-[28px] bg-white p-6 text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Ubah Judul & URL Halaman</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-neutral-400 hover:bg-neutral-100">
            <X size={16} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-700">Judul Halaman</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-[#1E7AD2]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700">Slug URL (/p/...)</label>
            <input
              value={slug}
              onChange={(e) => setSlug(slugifyText(e.target.value))}
              className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-[#1E7AD2]"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-5 py-2 text-xs font-bold text-[#111315]"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Simpan
          </button>
        </div>
      </div>
    </div>
  )
}

function FormSubmissionsModal({ page, onClose }: { page: BuilderPageRow; onClose: () => void }) {
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('builder_form_submissions')
      .select('*')
      .eq('page_id', page.id)
      .order('created_at', { ascending: false })
    setRows((data ?? []) as SubmissionRow[])
    setLoading(false)
  }, [page.id])

  useEffect(() => {
    load()
  }, [load])

  async function deleteRow(id: string) {
    await supabase.from('builder_form_submissions').delete().eq('id', id)
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  function exportCsv() {
    if (rows.length === 0) return
    const allKeys = Array.from(
      new Set(rows.flatMap((r) => Object.keys(r.payload ?? {}))),
    )
    const header = ['Waktu', 'Form', ...allKeys]
    const escapeCell = (v: unknown) =>
      `"${neutralizeSpreadsheetCell(String(v ?? '')).replace(/"/g, '""')}"`
    const csvLines = [
      header.map(escapeCell).join(','),
      ...rows.map((r) =>
        [
          new Date(r.created_at).toLocaleString('id-ID'),
          r.form_name,
          ...allKeys.map((k) => r.payload?.[k] ?? ''),
        ]
          .map(escapeCell)
          .join(','),
      ),
    ]
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `respons-${page.slug}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col rounded-[28px] bg-white p-6 text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
              <FileSpreadsheet size={11} /> Data Kiriman Form
            </span>
            <h3 className="mt-1 text-base font-bold">{page.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            {rows.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                <Download size={13} /> Unduh CSV
              </button>
            )}
            <button type="button" onClick={onClose} className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={22} className="animate-spin text-[#1E7AD2]" />
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500">
              Belum ada pengunjung yang mengisi form di halaman ini.
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((r) => (
                <div key={r.id} className="rounded-2xl border border-neutral-200 bg-[#F6F8FB] p-4">
                  <div className="flex items-center justify-between text-[11px] text-neutral-500">
                    <span className="font-bold text-[#1E7AD2]">{r.form_name}</span>
                    <div className="flex items-center gap-2">
                      <span>{new Date(r.created_at).toLocaleString('id-ID')}</span>
                      <button
                        type="button"
                        onClick={() => deleteRow(r.id)}
                        className="text-neutral-400 hover:text-rose-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {Object.entries(r.payload ?? {}).map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-white px-3 py-2 text-xs">
                        <span className="block text-[10px] font-semibold text-neutral-400">{k}</span>
                        <span className="font-medium text-[#111315]">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
