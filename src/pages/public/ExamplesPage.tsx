import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Heart, Sparkles } from 'lucide-react'
import InvitationRenderer from '@/components/InvitationRenderer'
import PhoneFrame from '@/components/PhoneFrame'
import { supabase } from '@/lib/supabase'
import type { TemplateRow } from '@/types/db'
import { SectionSchema, type Section } from '@/types/sections'

export default function ExamplesPage() {
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [selectedId, setSelectedId] = useState<string>('dusty-blue')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('templates')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => {
        const list = (data ?? []) as TemplateRow[]
        setTemplates(list)
        if (list[0]) setSelectedId(list[0].id)
        setLoading(false)
      })
  }, [])

  const active = templates.find((t) => t.id === selectedId) ?? templates[0]
  const previewSections: Section[] = (active?.default_sections ?? []).flatMap((s, idx) => {
    const parsed = SectionSchema.safeParse({ ...s, id: `demo-${idx}` })
    return parsed.success ? [parsed.data] : []
  })

  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-900">
            <ArrowLeft size={15} /> Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-700">
              <Heart size={13} className="fill-white text-white" />
            </div>
            <span className="text-lg font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
              SAISFI
            </span>
          </div>
          <Link
            to="/admin/login"
            className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            Pakai Template
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <Sparkles size={13} /> Demo Interaktif
          </span>
          <h1 className="mt-3 text-3xl font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
            Contoh Desain Undangan SAISFI
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Pilih tema di bawah untuk melihat tampilan undangan langsung di layar HP.
          </p>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-neutral-500">Memuat demo template…</p>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[320px_1fr]">
            <div className="space-y-3">
              {templates.map((tpl) => {
                const isSelected = tpl.id === active?.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedId(tpl.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition ${
                      isSelected ? 'border-neutral-900 ring-2 ring-neutral-900/10' : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-black/10"
                      style={{ backgroundColor: tpl.default_theme.background, color: tpl.default_theme.primary }}
                    >
                      <span className="font-bold">Aa</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-neutral-900">{tpl.name}</p>
                      {tpl.description && <p className="mt-0.5 text-xs text-neutral-500">{tpl.description}</p>}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="rounded-3xl border border-neutral-200 bg-neutral-200/60 p-4 sm:p-6">
              {active && (
                <PhoneFrame>
                  <InvitationRenderer
                    templateId={active.id}
                    theme={active.default_theme}
                    sections={previewSections}
                    coupleTitle="Rizka & Aal"
                    guestName="Bapak/Ibu Tamu Undangan"
                    planCode="platinum"
                    preview
                  />
                </PhoneFrame>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
