import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, CheckCircle2, Loader2, Shuffle, Sparkles } from 'lucide-react'
import { nanoid } from 'nanoid'
import AdminLayout from '@/components/AdminLayout'
import { personalizeSections } from '@/lib/coupleNames'
import { getAppRoutes } from '@/lib/domains'
import { normalizeMusicProps } from '@/lib/musicPresets'
import { generateAndUploadCoverOgImage } from '@/lib/ogCover'
import {
  buildSlugSuggestions,
  checkInvitationSlugAvailability,
  slugify,
  validateInvitationSlug,
  withShortCode,
} from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { styleOf } from '@/templates'
import type { TemplateRow } from '@/types/db'
import type { Section } from '@/types/sections'

export default function NewInvitationPage() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [checkingSlug, setCheckingSlug] = useState(false)
  const [slugStatus, setSlugStatus] = useState<'idle' | 'available' | 'taken' | 'auto_adjusted'>('idle')
  const [takenOriginal, setTakenOriginal] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])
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
      const next = slugify(val)
      setSlug(next)
      setTakenOriginal(null)
      setSlugStatus('idle')
    }
  }

  // Cek ketersediaan slug secara otomatis & sesuaikan bila nama pasaran (mis. Budi & Siti) sudah dipakai
  useEffect(() => {
    const clean = slug.trim().toLowerCase()
    if (!clean || validateInvitationSlug(clean)) {
      setSlugStatus('idle')
      setSuggestions([])
      return
    }

    let cancelled = false
    setCheckingSlug(true)

    const t = setTimeout(async () => {
      const res = await checkInvitationSlugAvailability(clean)
      if (cancelled) return
      setCheckingSlug(false)

      if (!res.rpcAvailable) {
        setSlugStatus('idle')
        setSuggestions(res.alternatives)
        return
      }

      if (res.available) {
        setSlugStatus((prev) => (prev === 'auto_adjusted' && takenOriginal ? 'auto_adjusted' : 'available'))
        setSuggestions(res.alternatives)
      } else {
        setSuggestions(res.alternatives)
        if (!slugEdited && res.suggested && res.suggested !== clean) {
          // Otomatis pilihkan slug unik yang cantik agar tidak bentrok
          setTakenOriginal(clean)
          setSlug(res.suggested)
          setSlugStatus('auto_adjusted')
        } else {
          setSlugStatus('taken')
        }
      }
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [slug, slugEdited, takenOriginal])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const tpl = templates.find((t) => t.id === selectedId)
    if (!tpl) return setError('Pilih template terlebih dahulu')

    const cleanTitle = title.trim()
    const initialSlug = slug.trim().toLowerCase()
    if (!cleanTitle) return setError('Judul pasangan wajib diisi')

    const slugErr = validateInvitationSlug(initialSlug)
    if (slugErr) return setError(slugErr)

    setCreating(true)
    setError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Sesi berakhir, silakan login ulang')

      const baseSections = tpl.default_sections.map((s) =>
        s.type === 'music'
          ? { ...s, id: nanoid(8), props: normalizeMusicProps(s.props) }
          : { ...s, id: nanoid(8) },
      ) as Section[]
      // Nama pasangan di cover, mempelai, rekening & penutup mengikuti input user (bukan nama contoh template)
      const sections = personalizeSections(baseSections, cleanTitle)

      // Buat OG Image otomatis dari tampilan halaman pertama (gerbang cover pembuka)
      let autoOgImage = ''
      try {
        autoOgImage = await generateAndUploadCoverOgImage({
          templateId: tpl.id,
          theme: tpl.default_theme,
          sections,
          title: cleanTitle,
        })
      } catch {
        // Fallback aman: bila gagal dibuat di sini, Builder akan membuatnya otomatis saat dibuka/dipublish
      }

      // Daftar kandidat slug: coba pilihan user dulu, jika bentrok otomatis fallback ke variasi cantik / kode unik
      const fallbackQueue = [
        initialSlug,
        ...suggestions.filter((s) => s !== initialSlug),
        ...buildSlugSuggestions(cleanTitle).filter((s) => s !== initialSlug),
        withShortCode(initialSlug),
        withShortCode(cleanTitle),
      ]

      let createdId: string | null = null
      let lastErr: Error | null = null

      for (const candidate of fallbackQueue) {
        if (validateInvitationSlug(candidate)) continue
        const { data, error: insertErr } = await supabase
          .from('invitations')
          .insert({
            owner_id: user.id,
            slug: candidate,
            title: cleanTitle,
            template_id: tpl.id,
            theme: tpl.default_theme,
            sections,
            meta: { ogTitle: '', ogDescription: '', ogImage: autoOgImage },
          })
          .select('id')
          .single()

        if (!insertErr && data) {
          createdId = data.id
          break
        }
        if (insertErr?.code === '23505') {
          lastErr = new Error(`Slug "${candidate}" sudah dipakai.`)
          continue
        }
        throw insertErr
      }

      if (!createdId) {
        throw lastErr ?? new Error('Gagal menemukan slug unik, silakan coba lagi.')
      }

      navigate(getAppRoutes().invitationBuilder(createdId))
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
          to={getAppRoutes().invitations}
          className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
        >
          <ArrowLeft size={14} /> Kembali
        </Link>
      }
    >
      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat template…</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
          <div className="space-y-4 rounded-[24px] border border-black/[0.04] bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
            <h2 className="text-base font-bold">1. Informasi Undangan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-neutral-700">Nama Pasangan / Judul</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Fulanah & Fulan"
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#111315] focus:outline-none"
                />
                <span className="block text-[11px] text-neutral-500">
                  Nama pertama = mempelai wanita, kedua = pria. Judul OG &amp; deskripsi link dibuat otomatis dari nama ini.
                </span>
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-700">Slug URL Undangan</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugEdited(true)
                      setTakenOriginal(null)
                      setSlug(withShortCode(title || slug || 'undangan'))
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                    title="Tambahkan kode unik pendek agar pasti tidak bentrok"
                  >
                    <Shuffle size={11} /> Kode Unik
                  </button>
                </div>

                <div
                  className={`flex items-center rounded-xl border px-3 transition ${
                    slugStatus === 'taken'
                      ? 'border-rose-400 bg-rose-50/40'
                      : slugStatus === 'available' || slugStatus === 'auto_adjusted'
                        ? 'border-emerald-500/70 bg-white'
                        : 'border-neutral-300 bg-white focus-within:border-[#111315]'
                  }`}
                >
                  <span className="text-xs text-neutral-400">/</span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true)
                      setTakenOriginal(null)
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                    }}
                    placeholder="budi-siti"
                    className="w-full bg-transparent px-1.5 py-2.5 font-mono text-sm focus:outline-none"
                  />
                  {checkingSlug ? (
                    <Loader2 size={14} className="shrink-0 animate-spin text-neutral-400" />
                  ) : slugStatus === 'available' || slugStatus === 'auto_adjusted' ? (
                    <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                  ) : null}
                </div>

                {slugStatus === 'auto_adjusted' && takenOriginal ? (
                  <p className="flex items-start gap-1.5 text-[11px] text-emerald-700">
                    <Sparkles size={13} className="mt-0.5 shrink-0" />
                    <span>
                      Link <code className="font-mono">/{takenOriginal}</code> sudah dipakai pasangan lain — otomatis
                      disesuaikan ke <strong className="font-mono">/invite/{slug}</strong> yang tersedia.
                    </span>
                  </p>
                ) : slugStatus === 'taken' ? (
                  <p className="text-[11px] font-medium text-rose-600">
                    Link <code className="font-mono">/invite/{slug}</code> sudah dipakai pasangan lain. Pilih salah satu saran
                    di bawah:
                  </p>
                ) : slugStatus === 'available' && slug ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Link <code className="font-mono">/invite/{slug}</code> tersedia dan siap digunakan.
                  </p>
                ) : (
                  <span className="block text-[11px] text-neutral-500">
                    Jika nama sama (mis. Budi &amp; Siti), sistem otomatis memilihkan variasi unik.
                  </span>
                )}

                {(slugStatus === 'taken' || slugStatus === 'auto_adjusted') && suggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-semibold text-neutral-500">Pilihan lain:</span>
                    {suggestions.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => {
                          setSlugEdited(true)
                          setTakenOriginal(null)
                          setSlug(alt)
                          setSlugStatus('available')
                        }}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition ${
                          alt === slug
                            ? 'border-[#111315] bg-[#D9F95F] font-bold text-[#111315]'
                            : 'border-neutral-200 bg-[#F6F8FB] text-neutral-700 hover:border-[#111315]'
                        }`}
                      >
                        /{alt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-[24px] border border-black/[0.04] bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
            <h2 className="text-base font-bold">2. Pilih Template</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {templates.map((tpl) => {
                const active = tpl.id === selectedId
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedId(tpl.id)}
                    className={`relative flex flex-col rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-[#111315] ring-2 ring-[#D9F95F]'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315]">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                    <div
                      className="relative mb-3 flex h-32 w-full flex-col items-center justify-end overflow-hidden rounded-xl border border-black/5 px-3 pt-10 pb-3"
                      style={{ backgroundColor: tpl.default_theme.background, color: tpl.default_theme.text }}
                    >
                      <img
                        src={styleOf(tpl.id).floralPng}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-1/2 max-h-9 w-24 -translate-x-1/2 object-contain object-top opacity-90"
                      />
                      <span
                        className="relative z-10 text-lg font-semibold"
                        style={{
                          fontFamily: `'${tpl.default_theme.fontHeading}', serif`,
                          color: tpl.default_theme.primary,
                        }}
                      >
                        Angel &amp; Anton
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

          {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating || slugStatus === 'taken'}
              className="inline-flex items-center gap-2 rounded-full bg-[#D9F95F] px-6 py-3 text-sm font-bold text-[#111315] shadow-sm transition hover:brightness-95 disabled:opacity-50"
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
