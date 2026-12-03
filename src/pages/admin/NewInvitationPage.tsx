import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Loader2 } from 'lucide-react'
import { nanoid } from 'nanoid'
import AdminLayout from '@/components/AdminLayout'
import { slugify, validateInvitationSlug } from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { styleOf } from '@/templates'
import type { TemplateRow } from '@/types/db'

export default function NewInvitationPage() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('templates')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data, error: err }) => {
        if (err) {
          setError(err.message)
        } else {
          const list = (data ?? []) as TemplateRow[]
          setTemplates(list)
          if (list[0]) setSelectedId(list[0].id)
        }
        setLoading(false)
      })
  }, [])

  function handleTitleChange(val: string) {
    setTitle(val)
    if (!slugEdited) {
      setSlug(slugify(val))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const tpl = templates.find((t) => t.id === selectedId)
    if (!tpl) return setError('Pilih template terlebih dahulu')

    const cleanTitle = title.trim()
    const cleanSlug = slug.trim().toLowerCase()
    if (!cleanTitle) return setError('Judul pasangan wajib diisi')

    const slugErr = validateInvitationSlug(cleanSlug)
    if (slugErr) return setError(slugErr)

    setCreating(true)
    setError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Sesi berakhir, silakan login ulang')

      const sections = tpl.default_sections.map((s) => ({ ...s, id: nanoid(8) }))

      const { data, error: insertErr } = await supabase
        .from('invitations')
        .insert({
          owner_id: user.id,
          slug: cleanSlug,
          title: cleanTitle,
          template_id: tpl.id,
          theme: tpl.default_theme,
          sections,
          meta: { ogTitle: '', ogDescription: '', ogImage: '' },
        })
        .select('id')
        .single()

      if (insertErr) {
        if (insertErr.code === '23505') {
          throw new Error(`Slug "${cleanSlug}" sudah dipakai. Silakan gunakan slug lain.`)
        }
        throw insertErr
      }

      navigate(`/admin/invitations/${data.id}/builder`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat undangan')
    } finally {
      setCreating(false)
    }
  }

  return (
    <AdminLayout
      title="Buat Undangan Baru"
      actions={
        <Link
          to="/admin/invitations"
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
        >
          <ArrowLeft size={14} /> Kembali
        </Link>
      }
    >
      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat template…</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold">1. Informasi Undangan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-700">Nama Pasangan / Judul</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Rani & Budi"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-700">Slug URL Undangan</span>
                <div className="flex items-center rounded-lg border border-neutral-300 focus-within:border-neutral-900">
                  <span className="pl-3 text-xs text-neutral-400">/</span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true)
                      setSlug(e.target.value.toLowerCase())
                    }}
                    placeholder="rani-budi"
                    className="w-full rounded-lg px-2 py-2 font-mono text-sm focus:outline-none"
                  />
                </div>
                <span className="block text-[11px] text-neutral-500">
                  Huruf kecil, angka, dan tanda hubung (-). Contoh: rani-budi-2027
                </span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold">2. Pilih Template</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {templates.map((tpl) => {
                const active = tpl.id === selectedId
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedId(tpl.id)}
                    className={`relative flex flex-col rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-neutral-900 ring-2 ring-neutral-900/10'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-900 text-white">
                        <Check size={12} />
                      </span>
                    )}
                    <div
                      className="relative mb-3 flex h-28 w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-black/5 p-3"
                      style={{ backgroundColor: tpl.default_theme.background, color: tpl.default_theme.text }}
                    >
                      <img
                        src={styleOf(tpl.id).floralPng}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 left-1/2 w-28 -translate-x-1/2 object-contain opacity-90"
                      />
                      <span
                        className="relative z-10 text-lg font-semibold"
                        style={{
                          fontFamily: `'${tpl.default_theme.fontHeading}', serif`,
                          color: tpl.default_theme.primary,
                        }}
                      >
                        Rizka &amp; Aal
                      </span>
                      <div className="relative z-10 mt-2 flex gap-1.5">
                        {[tpl.default_theme.primary, tpl.default_theme.secondary, tpl.default_theme.surface].map(
                          (color, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: color }}
                            />
                          ),
                        )}
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-neutral-900">{tpl.name}</p>
                    {tpl.description && <p className="mt-1 text-xs text-neutral-500">{tpl.description}</p>}
                  </button>
                )
              })}
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {creating && <Loader2 size={15} className="animate-spin" />}
              {creating ? 'Membuat…' : 'Buat & Buka Builder'}
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  )
}
