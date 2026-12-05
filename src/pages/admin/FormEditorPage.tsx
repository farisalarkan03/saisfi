import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Database,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Monitor,
  Save,
  Smartphone,
} from 'lucide-react'
import FormBuilderStudio from '@/components/formBuilder/FormBuilderStudio'
import type { CustomFormRow } from '@/formBuilder/types'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { slugifyText } from '@/lib/slug'
import { supabase } from '@/lib/supabase'

export default function FormEditorPage() {
  const { id } = useParams<{ id: string }>()
  const { dark } = useDashboardTheme()
  const routes = getAppRoutes()

  const [form, setForm] = useState<CustomFormRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop')
  const [previewOpen, setPreviewOpen] = useState(false)

  const loadForm = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('custom_forms')
      .select('*')
      .eq('id', id)
      .single()

    if (err || !data) {
      setError('Formulir tidak ditemukan atau Anda tidak memiliki akses.')
      setLoading(false)
      return
    }
    setForm(data as CustomFormRow)
    setLoading(false)
  }, [id])

  useEffect(() => {
    loadForm()
  }, [loadForm])

  async function saveFormMeta(nextForm: CustomFormRow, notice = 'Perubahan formulir tersimpan.') {
    setSaving(true)
    setError(null)
    const cleanSlug = slugifyText(nextForm.slug) || nextForm.slug
    const { data, error: err } = await supabase
      .from('custom_forms')
      .update({
        title: nextForm.title.trim() || 'Formulir Tanpa Judul',
        slug: cleanSlug,
        description: nextForm.description,
        status: nextForm.status,
        fields: nextForm.fields,
        settings: nextForm.settings,
      })
      .eq('id', nextForm.id)
      .select()
      .single()

    setSaving(false)
    if (err) {
      setError(err.message.includes('duplicate') ? 'Slug sudah dipakai formulir lain.' : err.message)
      return false
    }
    setForm(data as CustomFormRow)
    setSaveMsg(notice)
    setTimeout(() => setSaveMsg(null), 2200)
    return true
  }

  if (loading) {
    return (
      <div className={`flex h-dvh items-center justify-center ${dark ? 'bg-[#0F1014]' : 'bg-[#F6F8FB]'}`}>
        <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
      </div>
    )
  }

  if (!form) {
    return (
      <div
        className={`flex h-dvh flex-col items-center justify-center px-4 text-center ${
          dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F6F8FB] text-[#111315]'
        }`}
      >
        <p className="text-sm font-semibold text-rose-600">{error || 'Formulir tidak ditemukan.'}</p>
        <Link
          to={routes.forms}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft size={13} /> Kembali ke Daftar Form
        </Link>
      </div>
    )
  }

  const publicFormLink = publicUrl(`/f/${form.slug}`)

  return (
    <div
      className={`flex h-dvh flex-col overflow-hidden ${
        dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F6F8FB] text-[#111315]'
      }`}
    >
      {/* TOP EDITOR HEADER BAR (mirip PageEditorPage) */}
      <header
        className={`flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-5 ${
          dark ? 'border-white/[0.08] bg-[#181A20]' : 'border-neutral-200/90 bg-white'
        }`}
      >
        {/* Left: Back + Title + Status */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            to={routes.formWorkspace(form.id)}
            title="Kembali ke Database & Pengaturan"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
              dark
                ? 'border-white/10 text-zinc-300 hover:bg-white/10'
                : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            <ArrowLeft size={15} />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold tracking-tight">{form.title}</h1>
              <span
                className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-block ${
                  form.status === 'published'
                    ? 'bg-emerald-100 text-emerald-700'
                    : form.status === 'closed'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-neutral-200 text-neutral-700'
                }`}
              >
                {form.status === 'published' ? 'Aktif' : form.status === 'closed' ? 'Ditutup' : 'Draf'}
              </span>
            </div>
            <p className={`truncate font-mono text-[11px] ${dark ? 'text-zinc-400' : 'text-neutral-500'}`}>
              /f/{form.slug}
              {saveMsg && (
                <span className="ml-2 font-sans font-semibold text-emerald-600">
                  · {saveMsg}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Center: Viewport Switcher */}
        <div
          className={`hidden items-center rounded-full border p-0.5 md:flex ${
            dark ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-[#F6F8FB]'
          }`}
        >
          <button
            type="button"
            onClick={() => setViewportMode('desktop')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              viewportMode === 'desktop'
                ? 'bg-[#111315] text-white shadow-xs'
                : dark
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <Monitor size={13} /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('mobile')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              viewportMode === 'mobile'
                ? 'bg-[#111315] text-white shadow-xs'
                : dark
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <Smartphone size={13} /> HP
          </button>
        </div>

        {/* Right: Database, Preview, Simpan, Tayangkan/Buka */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            to={routes.formWorkspace(form.id)}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
              dark
                ? 'border-white/10 text-zinc-200 hover:bg-white/10'
                : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <Database size={13} /> Database
          </Link>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
              dark
                ? 'border-white/10 text-zinc-200 hover:bg-white/10'
                : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <Eye size={13} /> Pratinjau
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => saveFormMeta(form)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${
              dark
                ? 'border-white/15 bg-white/[0.06] text-white hover:bg-white/10'
                : 'border-neutral-200 bg-white text-[#111315] hover:bg-neutral-50'
            }`}
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            <span>Simpan</span>
          </button>

          {form.status === 'published' ? (
            <a
              href={publicFormLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-xs font-bold text-[#111315] shadow-xs hover:brightness-95"
            >
              <ExternalLink size={13} /> <span className="hidden sm:inline">Buka Form</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => saveFormMeta({ ...form, status: 'published' }, 'Formulir dipublikasikan!')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-xs font-bold text-[#111315] shadow-xs hover:brightness-95 disabled:opacity-60"
            >
              <Globe size={13} /> Tayangkan
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {saveMsg && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 lg:bottom-6">
          <div className="flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white shadow-lg">
            <Check size={13} className="text-[#D9F95F]" /> {saveMsg}
          </div>
        </div>
      )}

      {/* FULL-SCREEN 3-COLUMN STUDIO */}
      <FormBuilderStudio
        form={form}
        onChange={setForm}
        onSave={(next) => saveFormMeta(next)}
        saving={saving}
        dark={dark}
        fullScreen
        viewportMode={viewportMode}
        onViewportModeChange={setViewportMode}
        previewOpen={previewOpen}
        onPreviewOpenChange={setPreviewOpen}
      />
    </div>
  )
}
