import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BookmarkPlus,
  Copy,
  Download,
  Eye,
  FolderHeart,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useProfile } from '@/hooks/useProfile'
import { uploadImageWithMeta } from '@/lib/image'
import { supabase } from '@/lib/supabase'
import PageRenderer from './PageRenderer'
import {
  BUILTIN_PAGE_TEMPLATES,
  BUILTIN_SECTION_TEMPLATES,
  downloadTemplateJson,
  parseImportedTemplateJson,
} from './presets'
import type { BuilderSection, BuilderTemplateRecord, PageDocument } from './types'

export function SaveTemplateModal({
  kind,
  defaultName,
  content,
  onSaved,
  onClose,
}: {
  kind: 'page' | 'section'
  defaultName: string
  content: PageDocument | BuilderSection
  onSaved?: () => void
  onClose: () => void
}) {
  const { isSuperAdmin } = useProfile()
  const [name, setName] = useState(defaultName)
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(kind === 'page' ? 'Produk' : 'Hero')
  const [tagsInput, setTagsInput] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [isShared, setIsShared] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    if (!name.trim()) return setError('Nama template wajib diisi')
    setSaving(true)
    setError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Sesi berakhir, silakan login ulang')

      const tags = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)

      const { error: err } = await supabase.from('builder_templates').insert({
        owner_id: user.id,
        name: name.trim(),
        description: description.trim(),
        kind,
        category: category.trim() || 'Umum',
        tags,
        thumbnail_url: thumbnailUrl.trim(),
        is_shared: isSuperAdmin ? isShared : false,
        content,
      })
      if (err) throw err
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan template')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-[28px] bg-white p-6 text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <BookmarkPlus size={16} className="text-[#1E7AD2]" />
            Simpan sebagai Template {kind === 'page' ? 'Halaman' : 'Blok Section'}
          </h3>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold">Nama Template</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Landing Promo Spesial"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-[#1E7AD2] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Kategori</span>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Produk / Jasa / Event / Hero / Harga"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-[#1E7AD2] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Deskripsi Singkat</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan kegunaan template ini…"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-[#1E7AD2] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Tag (pisahkan koma)</span>
            <input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="promo, webinar, minimalis"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-[#1E7AD2] focus:outline-none"
            />
          </label>
          <div className="space-y-1">
            <span className="block font-semibold">Gambar Thumbnail (opsional)</span>
            <div className="flex gap-1.5">
              <input
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="Upload foto atau tempel URL…"
                className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-[#1E7AD2] focus:outline-none"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#D9F95F] px-3 py-2 font-bold text-[#111315] hover:brightness-95">
                {uploadingThumb ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    setUploadingThumb(true)
                    setError(null)
                    try {
                      const res = await uploadImageWithMeta(f, false)
                      setThumbnailUrl(res.url)
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal mengunggah thumbnail')
                    } finally {
                      setUploadingThumb(false)
                      e.target.value = ''
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {isSuperAdmin && (
            <label className="flex items-center gap-2 rounded-xl bg-[#F6F8FB] p-3">
              <input
                type="checkbox"
                checked={isShared}
                onChange={(e) => setIsShared(e.target.checked)}
                className="h-4 w-4 rounded accent-[#1E7AD2]"
              />
              <span>Bagikan sebagai <strong>Template Bersama</strong> (bisa dipakai seluruh pengguna)</span>
            </label>
          )}
        </div>

        {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-5 py-2 text-xs font-bold text-[#111315] hover:brightness-95 disabled:opacity-50"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Simpan Template
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TemplateLibraryModal({
  initialKind = 'page',
  onApplyPage,
  onInsertSection,
  onClose,
}: {
  initialKind?: 'page' | 'section'
  onApplyPage?: (doc: PageDocument, tplName: string, defaultSettings?: BuilderTemplateRecord['defaultSettings']) => void
  onInsertSection?: (sec: BuilderSection) => void
  onClose: () => void
}) {
  const { profile, isSuperAdmin } = useProfile()
  const importRef = useRef<HTMLInputElement>(null)

  const [kindTab, setKindTab] = useState<'page' | 'section'>(initialKind)
  const [scopeFilter, setScopeFilter] = useState<'all' | 'builtin' | 'mine' | 'shared'>('all')
  const [search, setSearch] = useState('')
  const [dbTemplates, setDbTemplates] = useState<BuilderTemplateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [previewTpl, setPreviewTpl] = useState<BuilderTemplateRecord | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('builder_templates')
      .select('*')
      .order('created_at', { ascending: false })
    if (!err && data) {
      setDbTemplates(data as BuilderTemplateRecord[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  async function handleImportFile(file?: File | null) {
    if (!file) return
    setError(null)
    try {
      const text = await file.text()
      const parsed = parseImportedTemplateJson(text)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { error: err } = await supabase.from('builder_templates').insert({
          owner_id: user.id,
          name: parsed.name,
          description: parsed.description,
          kind: parsed.kind,
          category: parsed.category,
          tags: parsed.tags,
          thumbnail_url: '',
          is_shared: false,
          content: parsed.content,
        })
        if (err) throw err
        setKindTab(parsed.kind)
        await loadTemplates()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor file template JSON')
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  async function duplicateDbTemplate(tpl: BuilderTemplateRecord) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    const { error: err } = await supabase.from('builder_templates').insert({
      owner_id: user.id,
      name: `${tpl.name} (Salinan)`,
      description: tpl.description,
      kind: tpl.kind,
      category: tpl.category,
      tags: tpl.tags,
      thumbnail_url: tpl.thumbnail_url,
      is_shared: false,
      content: tpl.content,
    })
    if (err) return setError(err.message)
    loadTemplates()
  }

  async function deleteDbTemplate(tpl: BuilderTemplateRecord) {
    if (tpl.builtin) return
    if (!window.confirm(`Hapus template "${tpl.name}"?`)) return
    const { error: err } = await supabase.from('builder_templates').delete().eq('id', tpl.id)
    if (err) return setError(err.message)
    setDbTemplates((prev) => prev.filter((x) => x.id !== tpl.id))
  }

  const builtins = kindTab === 'page' ? BUILTIN_PAGE_TEMPLATES : BUILTIN_SECTION_TEMPLATES
  const allForKind = [...builtins, ...dbTemplates.filter((t) => t.kind === kindTab)]

  const q = search.trim().toLowerCase()
  const filtered = allForKind.filter((t) => {
    if (scopeFilter === 'builtin' && !t.builtin) return false
    if (scopeFilter === 'mine' && (t.builtin || t.owner_id !== profile?.id)) return false
    if (scopeFilter === 'shared' && (!t.is_shared || t.builtin)) return false
    if (q) {
      const hay = `${t.name} ${t.description} ${t.category} ${(t.tags || []).join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white text-[#111315] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F95F] text-[#111315]">
              <FolderHeart size={18} />
            </span>
            <div>
              <h2 className="text-sm font-bold">Pustaka Template Page Builder</h2>
              <p className="text-[11px] text-neutral-500">
                Pilih template bawaan SAISFI, template pribadi Anda, atau ekspor/impor file JSON
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold hover:bg-[#F6F8FB]"
            >
              <Upload size={13} /> Impor JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-[#F6F8FB] px-6 py-3">
          <div className="flex items-center gap-1.5 rounded-full bg-white p-1 shadow-2xs">
            {(
              [
                ['page', 'Halaman Penuh'],
                ['section', 'Blok Section'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKindTab(k)
                  setPreviewTpl(null)
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  kindTab === k ? 'bg-[#111315] text-white' : 'text-neutral-500 hover:text-[#111315]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as typeof scopeFilter)}
              className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium focus:outline-none"
            >
              <option value="all">Semua Sumber</option>
              <option value="builtin">Bawaan SAISFI</option>
              <option value="mine">Milik Saya</option>
              <option value="shared">Template Bersama</option>
            </select>

            <div className="relative">
              <Search size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari template…"
                className="rounded-full border border-neutral-200 bg-white py-1.5 pr-3 pl-8 text-xs focus:border-[#1E7AD2] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && <p className="mx-6 mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-700">{error}</p>}

        {/* Main Content or Large Preview */}
        {previewTpl ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-3 text-xs">
              <div>
                <span className="font-bold">{previewTpl.name}</span>
                <span className="ml-2 text-neutral-500">({previewTpl.category})</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  className="rounded-full border border-neutral-200 px-3.5 py-1.5 font-semibold"
                >
                  ← Kembali ke Daftar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (previewTpl.kind === 'page' && onApplyPage) {
                      onApplyPage(previewTpl.content as PageDocument, previewTpl.name, previewTpl.defaultSettings)
                      onClose()
                    } else if (previewTpl.kind === 'section' && onInsertSection) {
                      onInsertSection(previewTpl.content as BuilderSection)
                      onClose()
                    }
                  }}
                  className="rounded-full bg-[#D9F95F] px-4 py-1.5 font-bold text-[#111315]"
                >
                  {previewTpl.kind === 'page' ? 'Terapkan Halaman Ini' : 'Sisipkan Blok Ini'}
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#E9EEF5] p-6">
              <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-white shadow-lg">
                <PageRenderer
                  doc={
                    previewTpl.kind === 'page'
                      ? (previewTpl.content as PageDocument)
                      : { sections: [previewTpl.content as BuilderSection] }
                  }
                  settings={{ showHeader: false, showFooter: false }}
                  previewMode
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {loading ? (
              <p className="py-12 text-center text-xs text-neutral-400">Memuat pustaka template…</p>
            ) : filtered.length === 0 ? (
              <p className="py-12 text-center text-xs text-neutral-400">Tidak ada template yang cocok dengan pencarian.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((tpl) => {
                  const canDelete = !tpl.builtin && (tpl.owner_id === profile?.id || isSuperAdmin)
                  return (
                    <div
                      key={tpl.id}
                      className="flex flex-col justify-between rounded-[24px] border border-neutral-200/90 bg-white p-4 shadow-2xs transition hover:border-[#1E7AD2]"
                    >
                      <div>
                        <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#EEF6FE] to-[#F6F8FB] p-4">
                          {tpl.thumbnail_url ? (
                            <img src={tpl.thumbnail_url} alt={tpl.name} className="h-full w-full rounded-xl object-cover" />
                          ) : (
                            <div className="text-center">
                              <span className="rounded-full bg-[#D9F95F] px-3 py-1 text-[10px] font-bold text-[#111315]">
                                {tpl.category}
                              </span>
                              <p className="mt-2 text-xs font-bold text-[#111315]">{tpl.name}</p>
                            </div>
                          )}
                          <span className="absolute top-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
                            {tpl.builtin ? 'SAISFI' : tpl.is_shared ? 'Bersama' : 'Pribadi'}
                          </span>
                        </div>
                        <h3 className="mt-3 text-sm font-bold text-[#111315]">{tpl.name}</h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                          {tpl.description || 'Template siap pakai dengan design token SAISFI.'}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-neutral-100 pt-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewTpl(tpl)}
                            title="Pratinjau besar"
                            className="inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-200/70"
                          >
                            <Eye size={12} /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadTemplateJson(tpl)}
                            title="Ekspor ke file JSON"
                            className="rounded-full bg-[#F6F8FB] p-1.5 text-neutral-600 hover:text-[#1E7AD2]"
                          >
                            <Download size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateDbTemplate(tpl)}
                            title="Duplikat ke template pribadi"
                            className="rounded-full bg-[#F6F8FB] p-1.5 text-neutral-600 hover:text-[#1E7AD2]"
                          >
                            <Copy size={13} />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteDbTemplate(tpl)}
                              title="Hapus template"
                              className="rounded-full bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-600 hover:text-white"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>

                        {tpl.kind === 'page' && onApplyPage && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyPage(tpl.content as PageDocument, tpl.name, tpl.defaultSettings)
                              onClose()
                            }}
                            className="rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-[11px] font-bold text-[#111315] hover:brightness-95"
                          >
                            Pakai
                          </button>
                        )}
                        {tpl.kind === 'section' && onInsertSection && (
                          <button
                            type="button"
                            onClick={() => {
                              onInsertSection(tpl.content as BuilderSection)
                              onClose()
                            }}
                            className="rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-[11px] font-bold text-[#111315] hover:brightness-95"
                          >
                            + Sisipkan
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
