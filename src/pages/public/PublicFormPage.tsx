import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Heart, Image as ImageIcon, Loader2, Lock, Paperclip, X } from 'lucide-react'
import type { FormFieldDef, FormSettings } from '@/formBuilder/types'
import { supabase } from '@/lib/supabase'

interface PublicCustomForm {
  id: string
  title: string
  slug: string
  description: string
  status: 'published' | 'closed'
  fields: FormFieldDef[]
  settings: FormSettings
}

export default function PublicFormPage() {
  const { formSlug } = useParams<{ formSlug: string }>()
  const [form, setForm] = useState<PublicCustomForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [values, setValues] = useState<Record<string, string>>({})
  const [uploadingFields, setUploadingFields] = useState<Record<string, boolean>>({})
  const [uploadNames, setUploadNames] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!formSlug) return
    let active = true
    setLoading(true)
    supabase
      .rpc('get_public_custom_form', { p_slug: formSlug })
      .then(({ data, error: err }) => {
        if (!active) return
        if (err || !data) {
          setForm(null)
        } else {
          const loaded = data as PublicCustomForm
          setForm(loaded)
          const init: Record<string, string> = {}
          for (const f of loaded.fields ?? []) {
            if (f.type === 'section') continue
            init[f.label] = f.type === 'checkbox' ? 'Tidak' : ''
          }
          setValues(init)
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [formSlug])

  async function handleFileUpload(field: FormFieldDef, file: File) {
    if (!form) return
    if (file.size > 5 * 1024 * 1024) {
      setError(`Ukuran file "${file.name}" melebihi batas maksimal 5 MB.`)
      return
    }
    setError(null)
    setUploadingFields((p) => ({ ...p, [field.id]: true }))
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('formSlug', form.slug)
      fd.append('fieldId', field.id)
      const res = await fetch('/api/form-upload', { method: 'POST', body: fd })
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        url?: string
        name?: string
        error?: string
      }
      if (!res.ok || !payload.ok || !payload.url) {
        setError(payload.error || 'Gagal mengunggah file ke server.')
        return
      }
      setValues((p) => ({ ...p, [field.label]: payload.url! }))
      setUploadNames((p) => ({ ...p, [field.id]: payload.name || file.name }))
    } catch {
      setError('Gagal mengunggah file. Periksa koneksi internet Anda.')
    } finally {
      setUploadingFields((p) => ({ ...p, [field.id]: false }))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setSubmitting(true)
    setError(null)

    const payload: Record<string, string> = {}
    for (const f of form.fields ?? []) {
      if (f.type === 'section') continue
      const val = (values[f.label] ?? '').trim()
      if (f.required && !val) {
        setSubmitting(false)
        setError(`Kolom "${f.label}" wajib diisi.`)
        return
      }
      payload[f.label] = val
    }

    const { data: res, error: err } = await supabase.rpc('submit_custom_form', {
      p_slug: form.slug,
      p_data: payload,
    })

    setSubmitting(false)
    if (err) {
      setError(err.message || 'Gagal mengirim formulir. Silakan coba lagi.')
      return
    }

    setSubmitted(true)

    const result = res as { submission_id?: string; auto_sync_sheet?: boolean } | null
    if (result?.auto_sync_sheet && result.submission_id) {
      fetch('/api/sync-google-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'submission',
          formId: form.id,
          submissionId: result.submission_id,
        }),
      }).catch(() => {
        // Sync Google Sheet berjalan di background tanpa mengganggu responden
      })
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
        <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
      </div>
    )
  }

  if (!form) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FB] px-4 text-center">
        <div className="max-w-sm rounded-[28px] bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold text-[#111315]">Formulir Tidak Ditemukan</h1>
          <p className="mt-2 text-xs text-neutral-500">
            Link formulir mungkin salah atau belum dipublikasikan oleh pemiliknya.
          </p>
        </div>
      </div>
    )
  }

  const accent = form.settings?.accentColor || '#1E7AD2'

  return (
    <div className="min-h-dvh bg-[#F6F8FB] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-[28px] border border-black/[0.05] bg-white shadow-[0_8px_30px_rgba(17,19,21,0.05)]">
          <div className="h-3 w-full" style={{ backgroundColor: accent }} />
          <div className="p-6 sm:p-8">
            <h1 className="text-xl font-bold tracking-tight text-[#111315] sm:text-2xl">{form.title}</h1>
            {form.description && (
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-sm">{form.description}</p>
            )}

            {form.status === 'closed' ? (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
                <Lock size={22} className="mx-auto text-amber-700" />
                <p className="mt-2 text-sm font-semibold text-amber-900">Formulir Ditutup</p>
                <p className="mt-1 text-xs text-amber-800">
                  Formulir ini saat ini tidak menerima kiriman baru.
                </p>
              </div>
            ) : submitted ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                <CheckCircle2 size={34} className="mx-auto text-emerald-600" />
                <h2 className="mt-3 text-base font-bold text-emerald-950">Berhasil Terkirim!</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                  {form.settings?.successMessage || 'Terima kasih! Data Anda sudah kami terima.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false)
                    const reset: Record<string, string> = {}
                    for (const f of form.fields ?? []) {
                      if (f.type === 'section') continue
                      reset[f.label] = f.type === 'checkbox' ? 'Tidak' : ''
                    }
                    setValues(reset)
                  }}
                  className="mt-5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-emerald-800 shadow-xs hover:bg-emerald-100"
                >
                  Kirim Jawaban Lain
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(form.fields ?? []).map((field) => {
                  const spanClass = field.width === 'half' ? 'md:col-span-1' : 'md:col-span-2'
                  if (field.type === 'section') {
                    return (
                      <div key={field.id} className="md:col-span-2 border-b border-neutral-200 pt-2 pb-1.5">
                        <h2 className="text-sm font-bold text-[#111315]">{field.label}</h2>
                        {field.placeholder && (
                          <p className="mt-0.5 text-xs text-neutral-500">{field.placeholder}</p>
                        )}
                      </div>
                    )
                  }
                  const val = values[field.label] ?? ''
                  return (
                    <div key={field.id} className={`space-y-1.5 ${spanClass}`}>
                      <label className="block text-xs font-semibold text-[#111315]">
                        {field.label}
                        {field.required && <span className="ml-1 text-rose-500">*</span>}
                      </label>

                      {field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          required={field.required}
                          placeholder={field.placeholder || ''}
                          value={val}
                          onChange={(e) => setValues((p) => ({ ...p, [field.label]: e.target.value }))}
                          className="w-full rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111315] focus:border-[#1E7AD2] focus:bg-white focus:outline-none"
                        />
                      ) : field.type === 'select' ? (
                        <select
                          required={field.required}
                          value={val}
                          onChange={(e) => setValues((p) => ({ ...p, [field.label]: e.target.value }))}
                          className="w-full rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111315] focus:border-[#1E7AD2] focus:bg-white focus:outline-none"
                        >
                          <option value="">-- Pilih --</option>
                          {(field.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'radio' ? (
                        <div className="space-y-2 pt-1">
                          {(field.options ?? []).map((opt) => (
                            <label
                              key={opt}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3.5 py-2.5 text-xs font-medium text-[#111315] hover:border-[#1E7AD2]/50"
                            >
                              <input
                                type="radio"
                                name={field.id}
                                required={field.required}
                                checked={val === opt}
                                onChange={() => setValues((p) => ({ ...p, [field.label]: opt }))}
                              />
                              {opt}
                            </label>
                          ))}
                        </div>
                      ) : field.type === 'checkbox' ? (
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3.5 py-2.5 text-xs font-medium text-[#111315]">
                          <input
                            type="checkbox"
                            checked={val === 'Ya'}
                            onChange={(e) =>
                              setValues((p) => ({ ...p, [field.label]: e.target.checked ? 'Ya' : 'Tidak' }))
                            }
                          />
                          Ya, saya setuju / konfirmasi
                        </label>
                      ) : field.type === 'image' || field.type === 'file' ? (
                        <div className="space-y-2">
                          {val ? (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {field.type === 'image' ? (
                                  <img
                                    src={val}
                                    alt={field.label}
                                    className="h-11 w-11 shrink-0 rounded-lg object-cover"
                                  />
                                ) : (
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#1E7AD2] shadow-2xs">
                                    <Paperclip size={15} />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-emerald-950">
                                    {uploadNames[field.id] || 'File terunggah'}
                                  </p>
                                  <a
                                    href={val}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] font-medium text-[#1E7AD2] hover:underline"
                                  >
                                    Lihat file
                                  </a>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setValues((p) => ({ ...p, [field.label]: '' }))
                                  setUploadNames((p) => ({ ...p, [field.id]: '' }))
                                }}
                                title="Hapus lampiran"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 hover:bg-white hover:text-rose-600"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-[#FAFBFC] px-3.5 py-3 text-xs font-medium text-neutral-600 transition hover:border-[#1E7AD2] hover:bg-sky-50/40">
                              {uploadingFields[field.id] ? (
                                <>
                                  <Loader2 size={15} className="animate-spin text-[#1E7AD2]" />
                                  <span>Mengunggah ke Cloudflare R2…</span>
                                </>
                              ) : (
                                <>
                                  {field.type === 'image' ? (
                                    <ImageIcon size={15} className="text-[#1E7AD2]" />
                                  ) : (
                                    <Paperclip size={15} className="text-[#1E7AD2]" />
                                  )}
                                  <span>
                                    {field.placeholder ||
                                      (field.type === 'image'
                                        ? 'Pilih Gambar (JPG/PNG/WebP, maks 5 MB)'
                                        : 'Pilih File / PDF / Gambar (maks 5 MB)')}
                                  </span>
                                </>
                              )}
                              <input
                                type="file"
                                accept={
                                  field.type === 'image'
                                    ? 'image/jpeg,image/png,image/webp'
                                    : 'image/jpeg,image/png,image/webp,application/pdf,.docx,.txt'
                                }
                                disabled={Boolean(uploadingFields[field.id])}
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0]
                                  if (f) handleFileUpload(field, f)
                                  e.target.value = ''
                                }}
                              />
                            </label>
                          )}
                        </div>
                      ) : (
                        <input
                          type={
                            field.type === 'phone'
                              ? 'tel'
                              : field.type === 'number'
                                ? 'number'
                                : field.type === 'date'
                                  ? 'date'
                                  : field.type === 'email'
                                    ? 'email'
                                    : 'text'
                          }
                          required={field.required}
                          placeholder={field.placeholder || ''}
                          value={val}
                          onChange={(e) => setValues((p) => ({ ...p, [field.label]: e.target.value }))}
                          className="w-full rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111315] focus:border-[#1E7AD2] focus:bg-white focus:outline-none"
                        />
                      )}
                    </div>
                  )
                })}
                </div>

                {error && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting || Object.values(uploadingFields).some(Boolean)}
                  style={{ backgroundColor: accent }}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:opacity-60"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  {form.settings?.submitLabel || 'Kirim Data'}
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
          <Heart size={11} className="fill-neutral-400" /> Dibuat dengan SAISFI Form Builder
        </p>
      </div>
    </div>
  )
}
