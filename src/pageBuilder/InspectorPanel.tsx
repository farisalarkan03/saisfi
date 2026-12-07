import { useState } from 'react'
import { BookmarkPlus, ChevronDown, Image as ImageIcon, Layers, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { nanoid } from 'nanoid'
import { SAISFI_DESIGN_TOKENS } from './tokens'
import { BUILDER_BRAND_LOGOS, BUILDER_ICON_OPTIONS } from './widgets/iconRegistry'
import { usePageBuilderStore } from './store'
import { resolveResponsive, type BuilderSection, type BuilderWidget, type ResponsiveValue } from './types'

type InspectorTab = 'content' | 'style' | 'advanced'

function TokenColorPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value?: string
  onChange: (val: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-neutral-700">{label}</span>
        {value && (
          <button type="button" onClick={() => onChange('')} className="text-[10px] text-neutral-400 hover:text-rose-600">
            Reset
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {SAISFI_DESIGN_TOKENS.colors.map((c) => (
          <button
            key={c.token}
            type="button"
            title={`${c.label} (${c.hex})`}
            onClick={() => onChange(c.token)}
            className={`h-6 w-6 rounded-full border transition ${
              value === c.token ? 'scale-110 ring-2 ring-[#1E7AD2]' : 'border-black/15'
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
        <input
          type="color"
          value={value?.startsWith('#') ? value : '#111315'}
          onChange={(e) => onChange(e.target.value)}
          title="Pilih warna bebas"
          className="h-6 w-7 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
        />
      </div>
    </div>
  )
}

export default function InspectorPanel({
  onOpenMedia,
  onSaveSectionAsTemplate,
  onCloseMobileSheet,
  onOpenElementsForSection,
}: {
  onOpenMedia: (cb: (url: string) => void) => void
  onSaveSectionAsTemplate: (sec: BuilderSection) => void
  onCloseMobileSheet?: () => void
  onOpenElementsForSection?: (sectionId: string, columnId?: string) => void
}) {
  const [tab, setTab] = useState<InspectorTab>('content')
  const {
    doc,
    device,
    selection,
    select,
    commitDoc,
    setSectionColumns,
    resizeColumnWidth,
    removeWidget,
  } = usePageBuilderStore()

  if (!selection) {
    return (
      <div className="p-6 text-center text-xs text-neutral-500">
        <p className="font-semibold text-neutral-700">Belum Ada Elemen Dipilih</p>
        <p className="mt-1 leading-relaxed">
          Klik salah satu judul, tombol, kolom, atau section di kanvas tengah untuk mengubah isi, gaya warna, dan tata letaknya.
        </p>
      </div>
    )
  }

  const sec = doc.sections.find((s) => s.id === selection.sectionId)
  if (!sec) return null

  const col = selection.kind !== 'section' ? sec.columns.find((c) => c.id === selection.columnId) : null
  const wid: BuilderWidget | null =
    selection.kind === 'widget' && col ? col.widgets.find((w) => w.id === selection.widgetId) ?? null : null

  function patchResponsive<T>(current: ResponsiveValue<T> | undefined, nextVal: T, fallbackDesktop: T): ResponsiveValue<T> {
    const base: ResponsiveValue<T> = current ? { ...current } : { desktop: fallbackDesktop }
    base[device] = nextVal
    return base
  }

  function updateWidget(mutator: (w: BuilderWidget) => void) {
    if (!wid) return
    commitDoc((d) => {
      for (const s of d.sections) {
        for (const c of s.columns) {
          const found = c.widgets.find((x) => x.id === wid.id)
          if (found) {
            mutator(found)
            return
          }
        }
      }
    })
  }

  function updateSection(mutator: (s: BuilderSection) => void) {
    if (!sec) return
    commitDoc((d) => {
      const found = d.sections.find((x) => x.id === sec.id)
      if (found) mutator(found)
    })
  }

  function patchWidgetPropsById(widgetId: string, patch: Record<string, unknown>) {
    commitDoc((d) => {
      for (const s of d.sections) {
        for (const c of s.columns) {
          const found = c.widgets.find((x) => x.id === widgetId)
          if (found) {
            found.props = { ...found.props, ...patch }
            return
          }
        }
      }
    })
  }

  const sectionWidgets = sec.columns.flatMap((c, colIdx) =>
    c.widgets.map((w) => ({
      colId: c.id,
      colLabel: sec.columns.length > 1 ? `Kolom ${colIdx + 1}` : null,
      widget: w,
    })),
  )

  const inputCls =
    'w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-[#111315] focus:border-[#1E7AD2] focus:outline-none'

  return (
    <div className="flex h-full flex-col">
      {/* 3 Tab Header: Konten / Gaya / Lanjutan + Mobile Close */}
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-neutral-100 bg-white px-3 py-2">
        <div className="grid flex-1 grid-cols-3 gap-1 rounded-full bg-[#F6F8FB] p-1 text-[11px] font-bold">
          {(
            [
              ['content', 'Konten'],
              ['style', 'Gaya'],
              ['advanced', 'Lanjutan'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-full py-1.5 transition ${
                tab === k ? 'bg-[#111315] text-white shadow-2xs' : 'text-neutral-500 hover:text-[#111315]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {onCloseMobileSheet && (
          <button
            type="button"
            onClick={onCloseMobileSheet}
            aria-label="Tutup editor"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200 lg:hidden"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-xs">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2.5">
          <div className="min-w-0">
            <span className="text-[10px] font-bold tracking-wider text-[#1E7AD2] uppercase">
              {selection.kind === 'section' ? 'Section' : selection.kind === 'column' ? 'Kolom' : 'Elemen'}
            </span>
            <h3 className="truncate text-sm font-bold text-[#111315]">{wid?.name ?? col?.name ?? sec.name}</h3>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {selection.kind !== 'section' && (
              <button
                type="button"
                onClick={() => {
                  select({ kind: 'section', sectionId: sec.id })
                  setTab('content')
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-2.5 py-1 text-[10px] font-extrabold text-[#111315] hover:brightness-95"
              >
                <Layers size={11} />
                Semua Isi ({sectionWidgets.length})
              </button>
            )}
            <span className="rounded-full bg-[#F6F8FB] px-2 py-0.5 text-[10px] font-bold text-neutral-500 uppercase">
              {device}
            </span>
          </div>
        </div>

        {/* Quick element switcher chips inside current section */}
        {sectionWidgets.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                select({ kind: 'section', sectionId: sec.id })
                setTab('content')
              }}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                selection.kind === 'section'
                  ? 'border-[#111315] bg-[#111315] text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
              }`}
            >
              Semua ({sectionWidgets.length})
            </button>
            {sectionWidgets.map(({ colId, widget: itemW }) => {
              const active = selection.kind === 'widget' && selection.widgetId === itemW.id
              return (
                <button
                  key={itemW.id}
                  type="button"
                  onClick={() =>
                    select({ kind: 'widget', sectionId: sec.id, columnId: colId, widgetId: itemW.id })
                  }
                  className={`max-w-36 shrink-0 truncate rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#1E7AD2] bg-[#1E7AD2] text-white'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  {itemW.name}
                </button>
              )
            })}
          </div>
        )}

        {/* ═══════════════════ PENGATURAN SECTION ═══════════════════ */}
        {selection.kind === 'section' && (
          <>
            {tab === 'content' && (
              <div className="space-y-4">
                {/* 1. KONTEN LANGSUNG SEMUA ELEMEN DI SECTION INI (seperti Invitation Builder) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-neutral-500 uppercase">
                      Isi Konten Section ({sectionWidgets.length})
                    </span>
                    {onOpenElementsForSection && (
                      <button
                        type="button"
                        onClick={() => onOpenElementsForSection(sec.id, sec.columns[0]?.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#1E7AD2]"
                      >
                        <Plus size={11} /> Tambah Elemen
                      </button>
                    )}
                  </div>

                  {sectionWidgets.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-neutral-300 bg-[#F6F8FB] p-4 text-center text-neutral-500">
                      <p>Section ini belum memiliki elemen konten.</p>
                      {onOpenElementsForSection && (
                        <button
                          type="button"
                          onClick={() => onOpenElementsForSection(sec.id, sec.columns[0]?.id)}
                          className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-[11px] font-extrabold text-[#111315]"
                        >
                          <Plus size={12} /> Pilih Elemen untuk Ditambahkan
                        </button>
                      )}
                    </div>
                  ) : (
                    sectionWidgets.map(({ colId, colLabel, widget: itemWidget }) => (
                      <div
                        key={itemWidget.id}
                        className="space-y-2.5 rounded-2xl border border-neutral-200 bg-[#FAFBFC] p-3"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate font-bold text-[#111315]">{itemWidget.name}</span>
                            {colLabel && (
                              <span className="shrink-0 rounded-full bg-neutral-200/80 px-2 py-0.5 text-[10px] font-semibold text-neutral-600">
                                {colLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                select({
                                  kind: 'widget',
                                  sectionId: sec.id,
                                  columnId: colId,
                                  widgetId: itemWidget.id,
                                })
                                setTab('style')
                              }}
                              title="Atur gaya warna & font elemen ini"
                              className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-700 hover:border-[#1E7AD2] hover:text-[#1E7AD2]"
                            >
                              <SlidersHorizontal size={10} /> Gaya
                            </button>
                            <button
                              type="button"
                              onClick={() => removeWidget(itemWidget.id)}
                              title="Hapus elemen ini"
                              className="rounded-full p-1 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        <WidgetContentFields
                          widget={itemWidget}
                          inputCls={inputCls}
                          onOpenMedia={onOpenMedia}
                          onPatchProps={(patch) => patchWidgetPropsById(itemWidget.id, patch)}
                        />
                      </div>
                    ))
                  )}
                </div>

                {/* 2. PENGATURAN STRUKTUR & TATA LETAK KOLOM SECTION */}
                <details className="group rounded-2xl border border-neutral-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-xs font-bold text-neutral-700">
                    <span>Tata Letak &amp; Kolom Section</span>
                    <ChevronDown size={14} className="text-neutral-400 transition group-open:rotate-180" />
                  </summary>
                  <div className="space-y-3.5 border-t border-neutral-100 p-3.5">
                    <label className="block space-y-1">
                      <span className="font-semibold">Nama Section (Navigator)</span>
                      <input
                        value={sec.name}
                        onChange={(e) => updateSection((s) => void (s.name = e.target.value))}
                        className={inputCls}
                      />
                    </label>

                    <div>
                      <span className="mb-1.5 block font-semibold">Jumlah Kolom</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setSectionColumns(sec.id, n)}
                            className={`rounded-xl border py-2 font-bold transition ${
                              sec.columns.length === n
                                ? 'border-[#111315] bg-[#D9F95F] text-[#111315]'
                                : 'border-neutral-200 bg-white hover:border-neutral-400'
                            }`}
                          >
                            {n} Kol
                          </button>
                        ))}
                      </div>
                    </div>

                    {sec.columns.length >= 2 && (
                      <div className="space-y-2 rounded-2xl bg-[#F6F8FB] p-3">
                        <span className="block text-[11px] font-bold">Proporsi Lebar Kolom (%)</span>
                        {sec.columns.map((c, idx) => (
                          <div key={c.id} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span>Kolom {idx + 1}</span>
                              <span className="font-mono font-bold">{Math.round(c.widthPct)}%</span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={85}
                              value={Math.round(c.widthPct)}
                              onChange={(e) => resizeColumnWidth(sec.id, c.id, Number(e.target.value))}
                              className="w-full accent-[#1E7AD2]"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="block space-y-1">
                      <span className="font-semibold">Lebar Konten</span>
                      <select
                        value={sec.layout.contentWidth}
                        onChange={(e) =>
                          updateSection((s) => void (s.layout.contentWidth = e.target.value as 'boxed' | 'full'))
                        }
                        className={inputCls}
                      >
                        <option value="boxed">Terbatas (Boxed)</option>
                        <option value="full">Lebar Penuh (Full Width)</option>
                      </select>
                    </label>

                    {sec.layout.contentWidth === 'boxed' && (
                      <label className="block space-y-1">
                        <span className="font-semibold">Lebar Maksimum (px)</span>
                        <input
                          type="number"
                          value={sec.layout.maxWidth}
                          onChange={(e) => updateSection((s) => void (s.layout.maxWidth = Number(e.target.value) || 1120))}
                          className={inputCls}
                        />
                      </label>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="font-semibold">Jarak Kolom (px)</span>
                        <input
                          type="number"
                          value={sec.layout.gap}
                          onChange={(e) => updateSection((s) => void (s.layout.gap = Number(e.target.value) || 0))}
                          className={inputCls}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-semibold">Tinggi Min (px)</span>
                        <input
                          type="number"
                          value={sec.layout.minHeight}
                          onChange={(e) => updateSection((s) => void (s.layout.minHeight = Number(e.target.value) || 0))}
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <label className="flex items-center gap-2 rounded-xl bg-[#F6F8FB] p-2.5">
                      <input
                        type="checkbox"
                        checked={Boolean(sec.layout.reverseOnMobile)}
                        onChange={(e) => updateSection((s) => void (s.layout.reverseOnMobile = e.target.checked))}
                        className="h-4 w-4 rounded accent-[#1E7AD2]"
                      />
                      <span>Balik urutan kolom saat di layar HP</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => onSaveSectionAsTemplate(sec)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#111315] py-2.5 text-xs font-bold text-white hover:bg-[#1E7AD2]"
                    >
                      <BookmarkPlus size={14} /> Simpan Section sebagai Template Blok
                    </button>
                  </div>
                </details>
              </div>
            )}

            {tab === 'style' && (
              <div className="space-y-4">
                <label className="block space-y-1">
                  <span className="font-semibold">Jenis Latar Section</span>
                  <select
                    value={sec.background.kind}
                    onChange={(e) =>
                      updateSection((s) => void (s.background.kind = e.target.value as 'color' | 'gradient' | 'image'))
                    }
                    className={inputCls}
                  >
                    <option value="color">Warna Solid</option>
                    <option value="gradient">Gradasi Dua Warna</option>
                    <option value="image">Gambar + Overlay</option>
                  </select>
                </label>

                {sec.background.kind === 'color' && (
                  <TokenColorPicker
                    label="Warna Latar"
                    value={sec.background.color}
                    onChange={(color) => updateSection((s) => void (s.background.color = color || 'transparent'))}
                  />
                )}

                {sec.background.kind === 'gradient' && (
                  <>
                    <TokenColorPicker
                      label="Warna Awal Gradasi"
                      value={sec.background.gradientFrom}
                      onChange={(v) => updateSection((s) => void (s.background.gradientFrom = v))}
                    />
                    <TokenColorPicker
                      label="Warna Akhir Gradasi"
                      value={sec.background.gradientTo}
                      onChange={(v) => updateSection((s) => void (s.background.gradientTo = v))}
                    />
                  </>
                )}

                {sec.background.kind === 'image' && (
                  <div className="space-y-2.5">
                    <label className="block space-y-1">
                      <span className="font-semibold">URL Gambar Latar</span>
                      <div className="flex gap-1.5">
                        <input
                          value={sec.background.imageUrl ?? ''}
                          onChange={(e) => updateSection((s) => void (s.background.imageUrl = e.target.value))}
                          className={inputCls}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onOpenMedia((url) => updateSection((s) => void (s.background.imageUrl = url)))
                          }
                          className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
                          title="Pilih dari Pustaka Media"
                        >
                          <ImageIcon size={15} />
                        </button>
                      </div>
                    </label>
                    <label className="block space-y-1">
                      <span className="font-semibold">Ketebalan Overlay Gelap ({Math.round((sec.background.overlayOpacity ?? 0) * 100)}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={90}
                        value={Math.round((sec.background.overlayOpacity ?? 0) * 100)}
                        onChange={(e) =>
                          updateSection((s) => void (s.background.overlayOpacity = Number(e.target.value) / 100))
                        }
                        className="w-full accent-[#1E7AD2]"
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-semibold">Shape Atas</span>
                    <select
                      value={sec.layout.shapeTop ?? 'none'}
                      onChange={(e) => updateSection((s) => void (s.layout.shapeTop = e.target.value as any))}
                      className={inputCls}
                    >
                      <option value="none">Tidak Ada</option>
                      <option value="wave">Gelombang</option>
                      <option value="curve">Lengkung</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Shape Bawah</span>
                    <select
                      value={sec.layout.shapeBottom ?? 'none'}
                      onChange={(e) => updateSection((s) => void (s.layout.shapeBottom = e.target.value as any))}
                      className={inputCls}
                    >
                      <option value="none">Tidak Ada</option>
                      <option value="wave">Gelombang</option>
                      <option value="curve">Lengkung</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {tab === 'advanced' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-semibold">Padding Atas/Bawah ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(sec.advanced.paddingY, device, 56)}
                      onChange={(e) =>
                        updateSection(
                          (s) =>
                            void (s.advanced.paddingY = patchResponsive(
                              s.advanced.paddingY,
                              Number(e.target.value) || 0,
                              56,
                            )),
                        )
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Padding Kiri/Kanan ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(sec.advanced.paddingX, device, 20)}
                      onChange={(e) =>
                        updateSection(
                          (s) =>
                            void (s.advanced.paddingX = patchResponsive(
                              s.advanced.paddingX,
                              Number(e.target.value) || 0,
                              20,
                            )),
                        )
                      }
                      className={inputCls}
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-semibold">HTML ID (untuk tautan Anchor #id)</span>
                  <input
                    value={sec.advanced.htmlId ?? ''}
                    onChange={(e) =>
                      updateSection((s) => void (s.advanced.htmlId = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '')))
                    }
                    placeholder="mis. harga atau form"
                    className={inputCls}
                  />
                </label>
                <div className="space-y-1.5 rounded-2xl bg-[#F6F8FB] p-3">
                  <p className="font-semibold">Sembunyikan Section Pada:</p>
                  {(['desktop', 'tablet', 'mobile'] as const).map((dev) => (
                    <label key={dev} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(sec.advanced.hideOn?.[dev])}
                        onChange={(e) =>
                          updateSection((s) => {
                            s.advanced.hideOn = { ...s.advanced.hideOn, [dev]: e.target.checked }
                          })
                        }
                        className="h-3.5 w-3.5 rounded accent-[#1E7AD2]"
                      />
                      <span className="capitalize">{dev}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ═══════════════════ PENGATURAN KOLOM ═══════════════════ */}
        {selection.kind === 'column' && col && (
          <div className="space-y-3.5">
            <label className="block space-y-1">
              <span className="font-semibold">Nama Kolom</span>
              <input
                value={col.name}
                onChange={(e) =>
                  updateSection((s) => {
                    const c = s.columns.find((x) => x.id === col.id)
                    if (c) c.name = e.target.value
                  })
                }
                className={inputCls}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Jarak Antar Elemen (px)</span>
              <input
                type="number"
                value={col.gap ?? 16}
                onChange={(e) =>
                  updateSection((s) => {
                    const c = s.columns.find((x) => x.id === col.id)
                    if (c) c.gap = Number(e.target.value) || 0
                  })
                }
                className={inputCls}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Padding Dalam Kolom (px)</span>
              <input
                type="number"
                value={col.padding ?? 0}
                onChange={(e) =>
                  updateSection((s) => {
                    const c = s.columns.find((x) => x.id === col.id)
                    if (c) c.padding = Number(e.target.value) || 0
                  })
                }
                className={inputCls}
              />
            </label>
            <TokenColorPicker
              label="Latar Kolom"
              value={col.bgColor}
              onChange={(bgColor) =>
                updateSection((s) => {
                  const c = s.columns.find((x) => x.id === col.id)
                  if (c) c.bgColor = bgColor || undefined
                })
              }
            />
          </div>
        )}

        {/* ═══════════════════ PENGATURAN WIDGET ═══════════════════ */}
        {selection.kind === 'widget' && wid && (
          <>
            {tab === 'content' && (
              <WidgetContentFields
                widget={wid}
                inputCls={inputCls}
                onOpenMedia={onOpenMedia}
                onPatchProps={(patch) =>
                  updateWidget((w) => {
                    w.props = { ...w.props, ...patch }
                  })
                }
              />
            )}

            {tab === 'style' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="font-semibold">Perataan Teks ({device})</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() =>
                          updateWidget((w) => {
                            w.style.textAlign = patchResponsive(w.style.textAlign, al, 'left')
                          })
                        }
                        className={`rounded-xl border py-1.5 capitalize ${
                          resolveResponsive(wid.style.textAlign, device, 'left') === al
                            ? 'border-[#111315] bg-[#D9F95F] font-bold text-[#111315]'
                            : 'border-neutral-200 bg-white'
                        }`}
                      >
                        {al === 'left' ? 'Kiri' : al === 'center' ? 'Tengah' : 'Kanan'}
                      </button>
                    ))}
                  </div>
                </div>

                <TokenColorPicker
                  label="Warna Teks"
                  value={wid.style.textColor}
                  onChange={(v) => updateWidget((w) => void (w.style.textColor = v || undefined))}
                />

                <TokenColorPicker
                  label="Warna Latar Elemen"
                  value={wid.style.bgColor}
                  onChange={(v) => updateWidget((w) => void (w.style.bgColor = v || undefined))}
                />

                <TokenColorPicker
                  label="Warna Latar Saat Hover"
                  value={wid.style.hoverBgColor}
                  onChange={(v) => updateWidget((w) => void (w.style.hoverBgColor = v || undefined))}
                />

                <label className="block space-y-1">
                  <span className="font-semibold">Font Tipografi</span>
                  <select
                    value={wid.style.fontFamily ?? ''}
                    onChange={(e) => updateWidget((w) => void (w.style.fontFamily = e.target.value || undefined))}
                    className={inputCls}
                  >
                    <option value="">Ikuti Bawaan Tema SAISFI</option>
                    {SAISFI_DESIGN_TOKENS.fonts.map((f) => (
                      <option key={f.label} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-semibold">Ukuran Font ({device} px)</span>
                    <input
                      type="number"
                      min={10}
                      max={96}
                      value={resolveResponsive(wid.style.fontSize, device, 16)}
                      onChange={(e) =>
                        updateWidget((w) => {
                          w.style.fontSize = patchResponsive(w.style.fontSize, Number(e.target.value) || 16, 16)
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Ketebalan Font</span>
                    <select
                      value={wid.style.fontWeight ?? '400'}
                      onChange={(e) => updateWidget((w) => void (w.style.fontWeight = e.target.value as any))}
                      className={inputCls}
                    >
                      <option value="400">Normal (400)</option>
                      <option value="500">Medium (500)</option>
                      <option value="600">Semibold (600)</option>
                      <option value="700">Bold (700)</option>
                      <option value="800">Extrabold (800)</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-semibold">Sudut Lengkungan (Radius)</span>
                  <select
                    value={wid.style.borderRadius ?? ''}
                    onChange={(e) => updateWidget((w) => void (w.style.borderRadius = e.target.value || undefined))}
                    className={inputCls}
                  >
                    <option value="">Default Elemen</option>
                    {SAISFI_DESIGN_TOKENS.radii.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold">Bayangan (Shadow)</span>
                  <select
                    value={wid.style.shadow ?? ''}
                    onChange={(e) => updateWidget((w) => void (w.style.shadow = e.target.value || undefined))}
                    className={inputCls}
                  >
                    <option value="">Default</option>
                    {SAISFI_DESIGN_TOKENS.shadows.map((s) => (
                      <option key={s.label} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {tab === 'advanced' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-semibold">Padding Y ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(wid.advanced.paddingY, device, 0)}
                      onChange={(e) =>
                        updateWidget((w) => {
                          w.advanced.paddingY = patchResponsive(w.advanced.paddingY, Number(e.target.value) || 0, 0)
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Padding X ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(wid.advanced.paddingX, device, 0)}
                      onChange={(e) =>
                        updateWidget((w) => {
                          w.advanced.paddingX = patchResponsive(w.advanced.paddingX, Number(e.target.value) || 0, 0)
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Margin Atas ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(wid.advanced.marginTop, device, 0)}
                      onChange={(e) =>
                        updateWidget((w) => {
                          w.advanced.marginTop = patchResponsive(w.advanced.marginTop, Number(e.target.value) || 0, 0)
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Margin Bawah ({device})</span>
                    <input
                      type="number"
                      value={resolveResponsive(wid.advanced.marginBottom, device, 0)}
                      onChange={(e) =>
                        updateWidget((w) => {
                          w.advanced.marginBottom = patchResponsive(
                            w.advanced.marginBottom,
                            Number(e.target.value) || 0,
                            0,
                          )
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-semibold">Animasi Masuk</span>
                  <select
                    value={wid.advanced.animation ?? 'none'}
                    onChange={(e) => updateWidget((w) => void (w.advanced.animation = e.target.value as any))}
                    className={inputCls}
                  >
                    <option value="none">Tanpa Animasi</option>
                    <option value="fade-up">Muncul Naik Halus (Fade Up)</option>
                    <option value="zoom-in">Zoom Halus</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold">HTML ID</span>
                  <input
                    value={wid.advanced.htmlId ?? ''}
                    onChange={(e) =>
                      updateWidget((w) => void (w.advanced.htmlId = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '')))
                    }
                    placeholder="mis. bagian-kontak"
                    className={inputCls}
                  />
                </label>

                <div className="space-y-1.5 rounded-2xl bg-[#F6F8FB] p-3">
                  <p className="font-semibold">Sembunyikan Elemen Pada:</p>
                  {(['desktop', 'tablet', 'mobile'] as const).map((dev) => (
                    <label key={dev} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(wid.advanced.hideOn?.[dev])}
                        onChange={(e) =>
                          updateWidget((w) => {
                            w.advanced.hideOn = { ...w.advanced.hideOn, [dev]: e.target.checked }
                          })
                        }
                        className="h-3.5 w-3.5 rounded accent-[#1E7AD2]"
                      />
                      <span className="capitalize">{dev}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function WidgetContentFields({
  widget,
  inputCls,
  onOpenMedia,
  onPatchProps,
}: {
  widget: BuilderWidget
  inputCls: string
  onOpenMedia: (cb: (url: string) => void) => void
  onPatchProps: (patch: Record<string, unknown>) => void
}) {
  const p = widget.props as Record<string, any>

  switch (widget.type) {
    case 'heading':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Teks Judul</span>
            <textarea
              rows={2}
              value={p.text ?? ''}
              onChange={(e) => onPatchProps({ text: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Kata Beraksen Italic Serif (opsional)</span>
            <input
              value={p.highlightWord ?? ''}
              onChange={(e) => onPatchProps({ highlightWord: e.target.value })}
              placeholder="Kata yang dibuat miring elegan"
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Tag Heading SEO</span>
            <select value={p.tag ?? 'h2'} onChange={(e) => onPatchProps({ tag: e.target.value })} className={inputCls}>
              {['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => (
                <option key={t} value={t}>
                  {t.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
        </div>
      )

    case 'text':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Isi Paragraf</span>
            <textarea
              rows={5}
              value={p.text ?? ''}
              onChange={(e) => onPatchProps({ text: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Foto Profil Kecil di Kanan Teks (opsional)</span>
            <div className="flex gap-1.5">
              <input
                value={p.floatAvatarUrl ?? ''}
                onChange={(e) => onPatchProps({ floatAvatarUrl: e.target.value })}
                placeholder="/images/pages/dev-portrait.jpg"
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onOpenMedia((floatAvatarUrl) => onPatchProps({ floatAvatarUrl }))}
                className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
                title="Pilih dari Pustaka Media"
              >
                <ImageIcon size={15} />
              </button>
            </div>
          </label>
        </div>
      )

    case 'image':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">URL Gambar</span>
            <div className="flex gap-1.5">
              <input value={p.src ?? ''} onChange={(e) => onPatchProps({ src: e.target.value })} className={inputCls} />
              <button
                type="button"
                onClick={() => onOpenMedia((src) => onPatchProps({ src }))}
                className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
                title="Pilih dari Pustaka Media"
              >
                <ImageIcon size={15} />
              </button>
            </div>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Teks Alt (SEO & Aksesibilitas)</span>
            <input value={p.alt ?? ''} onChange={(e) => onPatchProps({ alt: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Rasio Gambar</span>
            <select
              value={p.aspect ?? 'auto'}
              onChange={(e) => onPatchProps({ aspect: e.target.value })}
              className={inputCls}
            >
              <option value="auto">Asli (Auto)</option>
              <option value="16:9">Lanskap (16:9)</option>
              <option value="4:5">Potret (4:5)</option>
              <option value="1:1">Persegi (1:1)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Keterangan Bawah (opsional)</span>
            <input
              value={p.caption ?? ''}
              onChange={(e) => onPatchProps({ caption: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>
      )

    case 'button':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Teks Tombol</span>
            <input value={p.label ?? ''} onChange={(e) => onPatchProps({ label: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Tautan Tujuan (URL atau #anchor)</span>
            <input value={p.href ?? ''} onChange={(e) => onPatchProps({ href: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Gaya Tombol SAISFI</span>
            <select
              value={p.variant ?? 'lime'}
              onChange={(e) => onPatchProps({ variant: e.target.value })}
              className={inputCls}
            >
              <option value="lime">Hijau Stabilo Utama (#D9F95F)</option>
              <option value="blue">Gradasi Biru Langit</option>
              <option value="dark">Hitam Tinta (#111315)</option>
              <option value="outline">Garis Tepi (Outline)</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(p.fullWidth)}
              onChange={(e) => onPatchProps({ fullWidth: e.target.checked })}
              className="h-4 w-4 rounded accent-[#1E7AD2]"
            />
            <span>Lebar penuh kolom</span>
          </label>
        </div>
      )

    case 'video':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">URL YouTube atau Video MP4</span>
            <input
              value={p.url ?? ''}
              onChange={(e) => onPatchProps({ url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Keterangan Video (opsional)</span>
            <input
              value={p.caption ?? ''}
              onChange={(e) => onPatchProps({ caption: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>
      )

    case 'spacer':
      return (
        <label className="block space-y-1">
          <span className="font-semibold">Tinggi Spasi (px)</span>
          <input
            type="number"
            min={8}
            max={240}
            value={p.height ?? 32}
            onChange={(e) => onPatchProps({ height: Number(e.target.value) || 32 })}
            className={inputCls}
          />
        </label>
      )

    case 'icon':
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="font-semibold">Pilih Icon</span>
            <div className="grid grid-cols-7 gap-1.5">
              {BUILDER_ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const active = (p.iconName || 'sparkles') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => onPatchProps({ iconName: opt.id })}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-[#111315] bg-[#D9F95F] text-[#111315] shadow-2xs'
                        : 'border-black/10 bg-white text-neutral-600 hover:border-[#1E7AD2] hover:text-[#1E7AD2]'
                    }`}
                  >
                    <Icon size={15} />
                  </button>
                )
              })}
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="font-semibold">Logo Brand &amp; Tech</span>
            <div className="grid grid-cols-7 gap-1.5">
              {BUILDER_BRAND_LOGOS.map((opt) => {
                const active = (p.iconName || 'sparkles') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => onPatchProps({ iconName: opt.id })}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-[#111315] bg-[#D9F95F] text-[#111315] shadow-2xs'
                        : 'border-black/10 bg-white text-neutral-600 hover:border-[#1E7AD2] hover:text-[#1E7AD2]'
                    }`}
                  >
                    {opt.svg(15)}
                  </button>
                )
              })}
            </div>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">Ukuran Icon (px)</span>
            <input
              type="number"
              min={14}
              max={64}
              value={p.size ?? 28}
              onChange={(e) => onPatchProps({ size: Number(e.target.value) || 28 })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Warna Latar Badge</span>
            <input
              type="color"
              value={String(p.badgeBg || '#D9F95F').startsWith('#') ? String(p.badgeBg) : '#D9F95F'}
              onChange={(e) => onPatchProps({ badgeBg: e.target.value })}
              className="h-9 w-full cursor-pointer rounded-xl border border-neutral-200 bg-white p-1"
            />
          </label>
        </div>
      )

    case 'icon-list':
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="font-semibold">Icon Poin</span>
            <div className="grid grid-cols-7 gap-1.5">
              {BUILDER_ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const active = (p.iconName || 'check') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => onPatchProps({ iconName: opt.id })}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-[#111315] bg-[#D9F95F] text-[#111315] shadow-2xs'
                        : 'border-black/10 bg-white text-neutral-600 hover:border-[#1E7AD2] hover:text-[#1E7AD2]'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                )
              })}
              {BUILDER_BRAND_LOGOS.map((opt) => {
                const active = (p.iconName || 'check') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => onPatchProps({ iconName: opt.id })}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-[#111315] bg-[#D9F95F] text-[#111315] shadow-2xs'
                        : 'border-black/10 bg-white text-neutral-600 hover:border-[#1E7AD2] hover:text-[#1E7AD2]'
                    }`}
                  >
                    {opt.svg(14)}
                  </button>
                )
              })}
            </div>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">Daftar Poin (1 baris = 1 poin)</span>
            <textarea
              rows={5}
              value={(Array.isArray(p.items) ? p.items : []).join('\n')}
              onChange={(e) => onPatchProps({ items: e.target.value.split('\n').filter((x) => x.trim() !== '') })}
              className={inputCls}
            />
          </label>
        </div>
      )

    case 'icon-box':
    case 'card':
      return (
        <div className="space-y-3">
          {widget.type === 'card' && (
            <label className="block space-y-1">
              <span className="font-semibold">Gambar Kartu</span>
              <div className="flex gap-1.5">
                <input
                  value={p.imageUrl ?? ''}
                  onChange={(e) => onPatchProps({ imageUrl: e.target.value })}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => onOpenMedia((imageUrl) => onPatchProps({ imageUrl }))}
                  className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
                >
                  <ImageIcon size={15} />
                </button>
              </div>
            </label>
          )}
          <label className="block space-y-1">
            <span className="font-semibold">Label Badge</span>
            <input
              value={(widget.type === 'card' ? p.tag : p.badge) ?? ''}
              onChange={(e) =>
                onPatchProps(widget.type === 'card' ? { tag: e.target.value } : { badge: e.target.value })
              }
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Judul</span>
            <input value={p.title ?? ''} onChange={(e) => onPatchProps({ title: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Deskripsi</span>
            <textarea
              rows={3}
              value={p.description ?? ''}
              onChange={(e) => onPatchProps({ description: e.target.value })}
              className={inputCls}
            />
          </label>
          {widget.type === 'card' && (
            <>
              <label className="block space-y-1">
                <span className="font-semibold">Teks Tautan Bawah</span>
                <input
                  value={p.buttonLabel ?? ''}
                  onChange={(e) => onPatchProps({ buttonLabel: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">URL Tautan</span>
                <input
                  value={p.buttonHref ?? ''}
                  onChange={(e) => onPatchProps({ buttonHref: e.target.value })}
                  className={inputCls}
                />
              </label>
            </>
          )}
        </div>
      )

    case 'testimonial':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Isi Kutipan Ulasan</span>
            <textarea
              rows={3}
              value={p.quote ?? ''}
              onChange={(e) => onPatchProps({ quote: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Nama Pemberi Ulasan</span>
            <input value={p.author ?? ''} onChange={(e) => onPatchProps({ author: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Jabatan / Kota</span>
            <input value={p.role ?? ''} onChange={(e) => onPatchProps({ role: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Foto Avatar</span>
            <div className="flex gap-1.5">
              <input
                value={p.avatarUrl ?? ''}
                onChange={(e) => onPatchProps({ avatarUrl: e.target.value })}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onOpenMedia((avatarUrl) => onPatchProps({ avatarUrl }))}
                className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
              >
                <ImageIcon size={15} />
              </button>
            </div>
          </label>
        </div>
      )

    case 'pricing':
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Label Badge</span>
            <input value={p.badge ?? ''} onChange={(e) => onPatchProps({ badge: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Nama Paket</span>
            <input
              value={p.planName ?? ''}
              onChange={(e) => onPatchProps({ planName: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Harga</span>
            <input value={p.price ?? ''} onChange={(e) => onPatchProps({ price: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Keterangan Periode</span>
            <input value={p.period ?? ''} onChange={(e) => onPatchProps({ period: e.target.value })} className={inputCls} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Daftar Fitur (1 baris = 1 fitur)</span>
            <textarea
              rows={5}
              value={(Array.isArray(p.features) ? p.features : []).join('\n')}
              onChange={(e) => onPatchProps({ features: e.target.value.split('\n').filter(Boolean) })}
              className={inputCls}
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(p.highlighted)}
              onChange={(e) => onPatchProps({ highlighted: e.target.checked })}
              className="h-4 w-4 rounded accent-[#1E7AD2]"
            />
            <span>Sorot sebagai paket unggulan (Bingkai Stabilo)</span>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Teks Tombol & Tautan</span>
            <input
              value={p.buttonLabel ?? ''}
              onChange={(e) => onPatchProps({ buttonLabel: e.target.value })}
              className={inputCls}
            />
            <input
              value={p.buttonHref ?? ''}
              onChange={(e) => onPatchProps({ buttonHref: e.target.value })}
              placeholder="#form"
              className={`${inputCls} mt-1.5`}
            />
          </label>
        </div>
      )

    case 'accordion': {
      const items: { q: string; a: string }[] = Array.isArray(p.items) ? p.items : []
      return (
        <div className="space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="space-y-1.5 rounded-2xl bg-[#F6F8FB] p-3">
              <div className="flex items-center justify-between">
                <span className="font-bold">Pertanyaan #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => onPatchProps({ items: items.filter((_, i) => i !== idx) })}
                  className="text-rose-500"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <input
                value={it.q}
                onChange={(e) =>
                  onPatchProps({ items: items.map((x, i) => (i === idx ? { ...x, q: e.target.value } : x)) })
                }
                placeholder="Pertanyaan"
                className={inputCls}
              />
              <textarea
                rows={2}
                value={it.a}
                onChange={(e) =>
                  onPatchProps({ items: items.map((x, i) => (i === idx ? { ...x, a: e.target.value } : x)) })
                }
                placeholder="Jawaban"
                className={inputCls}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => onPatchProps({ items: [...items, { q: 'Pertanyaan baru?', a: 'Tulis jawaban di sini.' }] })}
            className="inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-3.5 py-1.5 font-bold text-[#1E7AD2]"
          >
            <Plus size={13} /> Tambah Pertanyaan
          </button>
        </div>
      )
    }

    case 'form': {
      const fields: any[] = Array.isArray(p.fields) ? p.fields : []
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">Judul Form</span>
            <input
              value={p.formName ?? ''}
              onChange={(e) => onPatchProps({ formName: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Teks Tombol Kirim</span>
            <input
              value={p.submitLabel ?? ''}
              onChange={(e) => onPatchProps({ submitLabel: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Pesan Sukses</span>
            <input
              value={p.successMessage ?? ''}
              onChange={(e) => onPatchProps({ successMessage: e.target.value })}
              className={inputCls}
            />
          </label>

          <div className="space-y-2 rounded-2xl bg-[#F6F8FB] p-3">
            <p className="font-bold">Tujuan Kiriman Data</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={p.saveToDatabase !== false}
                onChange={(e) => onPatchProps({ saveToDatabase: e.target.checked })}
                className="h-4 w-4 rounded accent-[#1E7AD2]"
              />
              <span>Simpan ke Database SAISFI</span>
            </label>
            <input
              value={p.whatsappNumber ?? ''}
              onChange={(e) => onPatchProps({ whatsappNumber: e.target.value })}
              placeholder="Teruskan ke No. WA (opsional, mis. 62812...)"
              className={inputCls}
            />
            <input
              value={p.emailTo ?? ''}
              onChange={(e) => onPatchProps({ emailTo: e.target.value })}
              placeholder="Atau teruskan ke Email (opsional)"
              className={inputCls}
            />
          </div>

          <div className="space-y-2">
            <p className="font-bold">Kolom Input Form</p>
            {fields.map((f, idx) => (
              <div key={f.id || idx} className="space-y-1.5 rounded-2xl border border-neutral-200 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={f.type}
                    onChange={(e) =>
                      onPatchProps({
                        fields: fields.map((x, i) => (i === idx ? { ...x, type: e.target.value } : x)),
                      })
                    }
                    className="rounded-lg border border-neutral-200 px-2 py-1 text-[11px] font-semibold"
                  >
                    <option value="text">Teks</option>
                    <option value="email">Email</option>
                    <option value="tel">Telepon/WA</option>
                    <option value="textarea">Paragraf</option>
                    <option value="select">Dropdown</option>
                    <option value="checkbox">Checkbox</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onPatchProps({ fields: fields.filter((_, i) => i !== idx) })}
                    className="text-rose-500"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <input
                  value={f.label}
                  onChange={(e) =>
                    onPatchProps({ fields: fields.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })
                  }
                  placeholder="Label kolom"
                  className={inputCls}
                />
                {f.type === 'select' && (
                  <input
                    value={f.options ?? ''}
                    onChange={(e) =>
                      onPatchProps({
                        fields: fields.map((x, i) => (i === idx ? { ...x, options: e.target.value } : x)),
                      })
                    }
                    placeholder="Opsi pisah koma: Opsi A, Opsi B"
                    className={inputCls}
                  />
                )}
                <label className="flex items-center gap-1.5 text-[11px]">
                  <input
                    type="checkbox"
                    checked={Boolean(f.required)}
                    onChange={(e) =>
                      onPatchProps({
                        fields: fields.map((x, i) => (i === idx ? { ...x, required: e.target.checked } : x)),
                      })
                    }
                    className="rounded accent-[#1E7AD2]"
                  />
                  <span>Wajib diisi</span>
                </label>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onPatchProps({
                  fields: [
                    ...fields,
                    { id: `f_${nanoid(5)}`, type: 'text', label: 'Kolom Baru', placeholder: '', required: false },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-3.5 py-1.5 font-bold text-[#1E7AD2]"
            >
              <Plus size={13} /> Tambah Kolom Form
            </button>
          </div>
        </div>
      )
    }

    default:
      return (
        <div className="space-y-3">
          {Object.entries(p).map(([key, val]) => {
            const humanLabel = key.replace(/([A-Z])/g, ' $1').trim()
            const isImgKey = /(image|photo|avatar|src)url?$/i.test(key)
            const isLongText = /(description|subtitle|heading|tagline|quote|badgeText)/i.test(key)

            if (typeof val === 'string') {
              if (isImgKey) {
                return (
                  <label key={key} className="block space-y-1">
                    <span className="font-semibold capitalize">{humanLabel}</span>
                    <div className="flex gap-1.5">
                      <input
                        value={val}
                        onChange={(e) => onPatchProps({ [key]: e.target.value })}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => onOpenMedia((url) => onPatchProps({ [key]: url }))}
                        className="shrink-0 rounded-xl bg-[#D9F95F] px-3 text-[#111315]"
                        title="Pilih dari Pustaka Media"
                      >
                        <ImageIcon size={15} />
                      </button>
                    </div>
                  </label>
                )
              }
              if (isLongText || val.includes('\n') || val.length > 70) {
                return (
                  <label key={key} className="block space-y-1">
                    <span className="font-semibold capitalize">{humanLabel}</span>
                    <textarea
                      rows={3}
                      value={val}
                      onChange={(e) => onPatchProps({ [key]: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                )
              }
              return (
                <label key={key} className="block space-y-1">
                  <span className="font-semibold capitalize">{humanLabel}</span>
                  <input value={val} onChange={(e) => onPatchProps({ [key]: e.target.value })} className={inputCls} />
                </label>
              )
            }
            if (typeof val === 'number') {
              return (
                <label key={key} className="block space-y-1">
                  <span className="font-semibold capitalize">{humanLabel}</span>
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => onPatchProps({ [key]: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </label>
              )
            }
            if (typeof val === 'boolean') {
              return (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => onPatchProps({ [key]: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#1E7AD2]"
                  />
                  <span className="capitalize">{humanLabel}</span>
                </label>
              )
            }
            if (Array.isArray(val) && val.every((x) => typeof x === 'string')) {
              return (
                <label key={key} className="block space-y-1">
                  <span className="font-semibold capitalize">{humanLabel} (1 baris = 1 item)</span>
                  <textarea
                    rows={4}
                    value={val.join('\n')}
                    onChange={(e) =>
                      onPatchProps({ [key]: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })
                    }
                    className={inputCls}
                  />
                </label>
              )
            }
            if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && val[0] !== null) {
              const objList = val as Record<string, unknown>[]
              const templateKeys = Object.keys(objList[0])
              return (
                <div key={key} className="space-y-2">
                  <span className="block font-bold capitalize">{humanLabel}</span>
                  {objList.map((item, idx) => (
                    <div key={idx} className="space-y-1.5 rounded-2xl bg-[#F6F8FB] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-neutral-600">Item #{idx + 1}</span>
                        {objList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onPatchProps({ [key]: objList.filter((_, i) => i !== idx) })}
                            className="text-rose-500"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      {templateKeys.map((subKey) => {
                        const subVal = String(item[subKey] ?? '')
                        const subIsImg = /(image|photo|avatar|src|url)$/i.test(subKey) && !/href$/i.test(subKey)
                        return subIsImg ? (
                          <div key={subKey} className="flex gap-1.5">
                            <input
                              value={subVal}
                              placeholder={subKey}
                              onChange={(e) =>
                                onPatchProps({
                                  [key]: objList.map((x, i) => (i === idx ? { ...x, [subKey]: e.target.value } : x)),
                                })
                              }
                              className={inputCls}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onOpenMedia((picked) =>
                                  onPatchProps({
                                    [key]: objList.map((x, i) => (i === idx ? { ...x, [subKey]: picked } : x)),
                                  }),
                                )
                              }
                              className="shrink-0 rounded-xl bg-[#D9F95F] px-2.5 text-[#111315]"
                            >
                              <ImageIcon size={13} />
                            </button>
                          </div>
                        ) : (
                          <input
                            key={subKey}
                            value={subVal}
                            placeholder={subKey}
                            onChange={(e) =>
                              onPatchProps({
                                [key]: objList.map((x, i) => (i === idx ? { ...x, [subKey]: e.target.value } : x)),
                              })
                            }
                            className={inputCls}
                          />
                        )
                      })}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const blank = Object.fromEntries(templateKeys.map((k) => [k, '']))
                      onPatchProps({ [key]: [...objList, blank] })
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-3 py-1.5 text-[11px] font-bold text-[#1E7AD2]"
                  >
                    <Plus size={12} /> Tambah Item
                  </button>
                </div>
              )
            }
            return null
          })}
        </div>
      )
  }
}
