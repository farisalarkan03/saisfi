import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import AdminLayout from '@/components/AdminLayout'
import { FORM_PRESETS, type CustomFormRow, type FormPreset } from '@/formBuilder/types'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { slugifyText } from '@/lib/slug'
import { supabase } from '@/lib/supabase'

export default function FormsListPage() {
  const navigate = useNavigate()
  const { dark } = useDashboardTheme()
  const routes = getAppRoutes()

  const [forms, setForms] = useState<CustomFormRow[]>([])
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState(false)
  const [search, setSearch] = useState('')
  const [creatingId, setCreatingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setDbError(false)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    let query = supabase.from('custom_forms').select('*').order('updated_at', { ascending: false })
    if (user) query = query.eq('owner_id', user.id)

    const { data, error } = await query
    if (error) {
      setDbError(true)
      setForms([])
    } else {
      setForms((data ?? []) as CustomFormRow[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function createFromPreset(preset: FormPreset) {
    setCreatingId(preset.id)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setCreatingId(null)
      return
    }

    const baseSlug = slugifyText(preset.title) || 'form'
    const slug = `${baseSlug}-${nanoid(5).toLowerCase()}`

    const { data, error } = await supabase
      .from('custom_forms')
      .insert({
        owner_id: user.id,
        title: preset.title,
        slug,
        description: preset.formDescription,
        status: 'published',
        fields: preset.fields,
        settings: preset.settings,
      })
      .select()
      .single()

    setCreatingId(null)
    if (error) {
      setDbError(true)
      return
    }
    navigate(routes.formEditor((data as CustomFormRow).id))
  }

  async function deleteForm(form: CustomFormRow) {
    if (!window.confirm(`Hapus formulir "${form.title}" beserta seluruh data respons spreadsheet-nya?`)) return
    const { error } = await supabase.from('custom_forms').delete().eq('id', form.id)
    if (!error) {
      setForms((prev) => prev.filter((f) => f.id !== form.id))
    }
  }

  function copyLink(form: CustomFormRow) {
    navigator.clipboard.writeText(publicUrl(`/f/${form.slug}`))
    setCopiedId(form.id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return forms
    return forms.filter(
      (f) => f.title.toLowerCase().includes(q) || f.slug.toLowerCase().includes(q),
    )
  }, [forms, search])

  const totalSubmissions = forms.reduce((acc, f) => acc + (f.submission_count || 0), 0)
  const publishedCount = forms.filter((f) => f.status === 'published').length

  const cardSurface = dark
    ? 'bg-[#181A20] border border-white/[0.07] text-zinc-100'
    : 'bg-white border border-black/[0.04] text-[#111315] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const subSurface = dark ? 'bg-white/[0.05] text-zinc-200' : 'bg-[#F6F8FB] text-neutral-700'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'

  return (
    <AdminLayout
      actions={
        <button
          type="button"
          onClick={() => createFromPreset(FORM_PRESETS[0])}
          disabled={creatingId !== null}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3.5 py-2 text-xs font-bold text-[#111315] shadow-xs transition hover:brightness-95 disabled:opacity-60 sm:px-4"
        >
          {creatingId === 'blank' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Buat Form Baru
        </button>
      }
    >
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${dark ? 'text-white' : 'text-[#111315]'}`}>
            Form Builder &amp; Database
          </h1>
          <p className={`mt-1 text-xs sm:text-sm ${mutedText}`}>
            Susun formulir online, kelola respons dalam tampilan mirip Google Sheet, &amp; sinkronkan otomatis ke Google Sheets.
          </p>
        </div>
      </div>

      {/* KPI PILLS */}
      <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Total Formulir', val: forms.length, badge: 'Form' },
          { label: 'Aktif / Publik', val: publishedCount, badge: 'Live' },
          { label: 'Total Baris Data', val: totalSubmissions, badge: 'Rows' },
        ].map((k) => (
          <div key={k.label} className={`rounded-[24px] p-4 sm:p-5 ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-medium sm:text-xs ${mutedText}`}>{k.label}</span>
              <span className="rounded-full bg-[#D9F95F] px-2 py-0.5 text-[10px] font-bold text-[#111315]">
                {k.badge}
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{k.val}</p>
          </div>
        ))}
      </div>

      {dbError && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold">Database Form Builder Belum Diaktifkan</p>
          <p className="mt-1">
            Jalankan file migrasi <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/migrations/0019_form_builder.sql</code> di Supabase SQL Editor untuk menyimpan formulir dan tabel respons.
          </p>
        </div>
      )}

      {/* TEMPLATE CEPAT */}
      <div className={`mt-5 rounded-[28px] p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
            <Sparkles size={11} /> Mulai Cepat
          </span>
          <h2 className="text-sm font-bold sm:text-base">Pilih Template Formulir</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FORM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={creatingId !== null}
              onClick={() => createFromPreset(preset)}
              className={`group flex flex-col justify-between rounded-2xl p-4 text-left transition hover:-translate-y-0.5 ${subSurface} border border-transparent hover:border-[#1E7AD2]/40`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{preset.name}</span>
                  {creatingId === preset.id ? (
                    <Loader2 size={14} className="animate-spin text-[#1E7AD2]" />
                  ) : (
                    <Plus size={14} className="text-[#1E7AD2] opacity-70 group-hover:opacity-100" />
                  )}
                </div>
                <p className={`mt-1.5 text-[11px] leading-relaxed ${mutedText}`}>{preset.description}</p>
              </div>
              <p className="mt-3 text-[10px] font-semibold text-[#1E7AD2]">
                {preset.fields.length} field siap pakai →
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* DAFTAR FORMULIR */}
      <div className={`mt-5 rounded-[28px] p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold sm:text-lg">Formulir &amp; Database Saya</h2>
          <div className="relative w-full sm:w-64">
            <Search size={14} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama form atau slug…"
              className={`w-full rounded-full py-2 pr-3 pl-9 text-xs focus:outline-none ${subSurface}`}
            />
          </div>
        </div>

        {loading ? (
          <div className={`py-12 text-center text-xs ${mutedText}`}>Memuat daftar formulir…</div>
        ) : filtered.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-neutral-300/60 p-10 text-center">
            <FileSpreadsheet size={28} className="mx-auto text-[#1E7AD2]" />
            <p className="mt-2 text-sm font-semibold">Belum ada formulir</p>
            <p className={`mt-1 text-xs ${mutedText}`}>
              Pilih salah satu template di atas untuk langsung membuat form + spreadsheet-nya.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((form) => (
              <div
                key={form.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  dark ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200/80 bg-[#FAFBFC]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold">{form.title}</h3>
                      <p className={`mt-0.5 truncate font-mono text-[11px] ${mutedText}`}>/f/{form.slug}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        form.status === 'published'
                          ? 'bg-emerald-100 text-emerald-700'
                          : form.status === 'closed'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {form.status === 'published' ? 'Aktif' : form.status === 'closed' ? 'Tutup' : 'Draft'}
                    </span>
                  </div>

                  <div className={`mt-3 flex flex-wrap items-center gap-2 text-[11px] ${mutedText}`}>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2.5 py-0.5 font-medium">
                      <Database size={11} /> {form.submission_count} baris data
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2.5 py-0.5 font-medium">
                      {form.fields?.length ?? 0} kolom
                    </span>
                    {form.settings?.autoSyncSheet && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <Globe size={10} /> Google Sheet Sync
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-3">
                  <Link
                    to={routes.formEditor(form.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111315] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E7AD2]"
                  >
                    <Pencil size={12} /> Edit Form
                  </Link>
                  <Link
                    to={routes.formWorkspace(form.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ${subSurface} hover:opacity-80`}
                  >
                    <Database size={12} /> Database
                  </Link>
                  <button
                    type="button"
                    onClick={() => copyLink(form)}
                    title="Salin link formulir publik"
                    className={`rounded-full p-2 ${subSurface} hover:opacity-80`}
                  >
                    {copiedId === form.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  </button>
                  <a
                    href={publicUrl(`/f/${form.slug}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka formulir publik"
                    className={`rounded-full p-2 ${subSurface} hover:opacity-80`}
                  >
                    <ExternalLink size={13} />
                  </a>
                  <button
                    type="button"
                    onClick={() => deleteForm(form)}
                    title="Hapus formulir"
                    className="rounded-full bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
