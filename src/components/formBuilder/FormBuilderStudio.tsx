import { useState, type DragEvent } from 'react'
import {
  AlignLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronDownSquare,
  ChevronUp,
  CircleDot,
  Copy,
  Eye,
  Hash,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Mail,
  Maximize2,
  Minimize2,
  Monitor,
  MousePointerClick,
  Paperclip,
  Phone,
  Rows2,
  Save,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import {
  DEFAULT_FIELD_WIDTH,
  FIELD_TYPE_LABELS,
  type CustomFormRow,
  type FormFieldDef,
  type FormFieldType,
} from '@/formBuilder/types'
import { slugifyText } from '@/lib/slug'

interface PaletteItem {
  type: FormFieldType
  label: string
  icon: typeof Type
}

const PALETTE_GROUPS: { title: string; items: PaletteItem[] }[] = [
  {
    title: 'Tata Letak & Teks',
    items: [
      { type: 'section', label: 'Pembatas', icon: Rows2 },
      { type: 'text', label: 'Teks Singkat', icon: Type },
      { type: 'textarea', label: 'Paragraf', icon: AlignLeft },
      { type: 'email', label: 'Email', icon: Mail },
    ],
  },
  {
    title: 'Kontak, Angka & Tanggal',
    items: [
      { type: 'phone', label: 'WhatsApp', icon: Phone },
      { type: 'number', label: 'Angka', icon: Hash },
      { type: 'date', label: 'Tanggal', icon: Calendar },
    ],
  },
  {
    title: 'Pilihan & Konfirmasi',
    items: [
      { type: 'select', label: 'Dropdown', icon: ChevronDownSquare },
      { type: 'radio', label: 'Pilihan Tunggal', icon: CircleDot },
      { type: 'checkbox', label: 'Centang Ya/Tidak', icon: CheckSquare },
    ],
  },
  {
    title: 'Media & Lampiran (R2)',
    items: [
      { type: 'image', label: 'Upload Gambar', icon: ImageIcon },
      { type: 'file', label: 'Upload File/PDF', icon: Paperclip },
    ],
  },
]

type DragSource =
  | { kind: 'palette'; type: FormFieldType }
  | { kind: 'field'; index: number }
  | null

interface FormBuilderStudioProps {
  form: CustomFormRow
  onChange: (next: CustomFormRow) => void
  onSave: (next: CustomFormRow) => Promise<boolean>
  saving: boolean
  dark: boolean
  fullScreen?: boolean
  viewportMode?: 'desktop' | 'mobile'
  onViewportModeChange?: (mode: 'desktop' | 'mobile') => void
  previewOpen?: boolean
  onPreviewOpenChange?: (open: boolean) => void
}

export default function FormBuilderStudio({
  form,
  onChange,
  onSave,
  saving,
  dark,
  fullScreen = false,
  viewportMode: controlledViewport,
  onViewportModeChange,
  previewOpen: controlledPreviewOpen,
  onPreviewOpenChange,
}: FormBuilderStudioProps) {
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(
    form.fields?.[0]?.id ?? null,
  )
  const [rightTab, setRightTab] = useState<'analytics' | 'properties'>('analytics')
  const [internalViewport, setInternalViewport] = useState<'desktop' | 'mobile'>('desktop')
  const viewportMode = controlledViewport ?? internalViewport
  const setViewportMode = (mode: 'desktop' | 'mobile') => {
    setInternalViewport(mode)
    onViewportModeChange?.(mode)
  }

  const [searchQuery, setSearchQuery] = useState('')
  const [showDesc, setShowDesc] = useState(Boolean(form.description))
  const [dragSource, setDragSource] = useState<DragSource>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const [dropZoneActive, setDropZoneActive] = useState(false)

  // Mobile bottom drawer & preview modal
  const [mobileDrawer, setMobileDrawer] = useState<'palette' | 'properties' | 'analytics' | null>(null)
  const [internalPreviewOpen, setInternalPreviewOpen] = useState(false)
  const previewOpen = controlledPreviewOpen ?? internalPreviewOpen
  const setPreviewOpen = (open: boolean) => {
    setInternalPreviewOpen(open)
    onPreviewOpenChange?.(open)
  }
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [previewSubmitted, setPreviewSubmitted] = useState(false)

  const fields = form.fields ?? []
  const selectedField = fields.find((f) => f.id === selectedFieldId) ?? null
  const accent = form.settings?.accentColor || '#1E7AD2'

  // Theme tokens aligned with SAISFI Dashboard (AdminLayout)
  const surfaceCard = dark
    ? 'bg-[#181A20] border border-white/[0.07] text-zinc-100'
    : 'bg-white border border-black/[0.05] shadow-[0_2px_14px_rgba(0,0,0,0.03)] text-[#111315]'
  const subSurface = dark
    ? 'bg-white/[0.04] border border-white/[0.08] text-zinc-100'
    : 'bg-[#F6F8FB] border border-black/[0.06] text-[#111315]'
  const inputCls = dark
    ? 'bg-white/[0.05] border border-white/10 text-zinc-100 placeholder:text-zinc-500 focus:border-[#1E7AD2]'
    : 'bg-[#F6F8FB] border border-neutral-200 text-[#111315] placeholder:text-neutral-400 focus:border-[#1E7AD2] focus:bg-white'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'

  function createFieldFromType(type: FormFieldType): FormFieldDef {
    const count = fields.length + 1
    const defaults: Record<FormFieldType, Partial<FormFieldDef>> = {
      section: { label: `Bagian ${count}`, placeholder: 'Subjudul atau keterangan bagian' },
      text: { label: `Teks Singkat ${count}`, placeholder: 'Masukkan jawaban...' },
      textarea: { label: `Paragraf ${count}`, placeholder: 'Tulis jawaban lengkap...' },
      email: { label: 'Alamat Email', placeholder: 'nama@email.com' },
      phone: { label: 'Nomor WhatsApp', placeholder: '0812xxxxxxxx' },
      number: { label: `Angka ${count}`, placeholder: '0' },
      date: { label: 'Tanggal', placeholder: 'dd/mm/yyyy' },
      select: { label: `Dropdown ${count}`, options: ['Pilihan 1', 'Pilihan 2', 'Pilihan 3'] },
      radio: { label: `Pilihan Tunggal ${count}`, options: ['Opsi A', 'Opsi B'] },
      checkbox: { label: 'Konfirmasi Persetujuan', placeholder: 'Ya, saya setuju' },
      image: { label: 'Upload Gambar / Foto', placeholder: 'Pilih gambar JPG, PNG, WebP (maks 5 MB)' },
      file: { label: 'Upload Lampiran / PDF', placeholder: 'Pilih file PDF, DOCX, atau gambar (maks 5 MB)' },
    }
    const base = defaults[type]
    return {
      id: `f_${nanoid(6)}`,
      type,
      label: base.label || FIELD_TYPE_LABELS[type],
      placeholder: base.placeholder || '',
      required: false,
      width: DEFAULT_FIELD_WIDTH[type],
      options: base.options ? [...base.options] : undefined,
    }
  }

  function addField(type: FormFieldType, insertIndex?: number) {
    const nextField = createFieldFromType(type)
    const nextFields = [...fields]
    if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= nextFields.length) {
      nextFields.splice(insertIndex, 0, nextField)
    } else {
      nextFields.push(nextField)
    }
    onChange({ ...form, fields: nextFields })
    setSelectedFieldId(nextField.id)
    setRightTab('properties')
  }

  function updateField(id: string, patch: Partial<FormFieldDef>) {
    onChange({
      ...form,
      fields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    })
  }

  function moveField(idx: number, dir: -1 | 1) {
    const target = idx + dir
    if (target < 0 || target >= fields.length) return
    const next = [...fields]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    onChange({ ...form, fields: next })
  }

  function duplicateField(idx: number) {
    const src = fields[idx]
    if (!src) return
    const copy: FormFieldDef = {
      ...src,
      id: `f_${nanoid(6)}`,
      label: `${src.label} (Salinan)`,
      options: src.options ? [...src.options] : undefined,
    }
    const next = [...fields]
    next.splice(idx + 1, 0, copy)
    onChange({ ...form, fields: next })
    setSelectedFieldId(copy.id)
    setRightTab('properties')
  }

  function deleteField(id: string) {
    onChange({ ...form, fields: fields.filter((f) => f.id !== id) })
    if (selectedFieldId === id) setSelectedFieldId(null)
  }

  function handleDropOnField(e: DragEvent, targetIndex: number) {
    e.preventDefault()
    e.stopPropagation()
    setDragOverIdx(null)
    if (!dragSource) return
    if (dragSource.kind === 'palette') {
      addField(dragSource.type, targetIndex)
    } else if (dragSource.kind === 'field' && dragSource.index !== targetIndex) {
      const next = [...fields]
      const [moved] = next.splice(dragSource.index, 1)
      next.splice(targetIndex, 0, moved)
      onChange({ ...form, fields: next })
    }
    setDragSource(null)
  }

  function handleDropOnBottomZone(e: DragEvent) {
    e.preventDefault()
    setDropZoneActive(false)
    if (!dragSource) return
    if (dragSource.kind === 'palette') {
      addField(dragSource.type)
    } else if (dragSource.kind === 'field') {
      const next = [...fields]
      const [moved] = next.splice(dragSource.index, 1)
      next.push(moved)
      onChange({ ...form, fields: next })
    }
    setDragSource(null)
  }

  function getFieldWidth(field: FormFieldDef): 'half' | 'full' {
    return field.width ?? (field.type === 'textarea' || field.type === 'section' ? 'full' : 'half')
  }

  function renderPaletteContent(closeDrawerOnAdd = false) {
    const q = searchQuery.trim().toLowerCase()
    const filteredGroups = PALETTE_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (it) => !q || it.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q),
      ),
    })).filter((g) => g.items.length > 0)

    return (
      <div className="space-y-4">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari komponen..."
            className={`h-9 w-full rounded-xl pr-8 pl-3 text-xs focus:outline-none ${inputCls}`}
          />
          <Search
            size={13}
            className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 ${mutedText}`}
          />
        </div>

        {filteredGroups.length === 0 ? (
          <p className={`py-6 text-center text-xs ${mutedText}`}>
            Komponen &ldquo;{searchQuery}&rdquo; tidak ditemukan.
          </p>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.title}>
              <h4 className={`mb-2 text-[11px] font-semibold tracking-wide ${mutedText}`}>
                {group.title}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.type}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        setDragSource({ kind: 'palette', type: item.type })
                        e.dataTransfer.effectAllowed = 'copy'
                        e.dataTransfer.setData('text/plain', item.type)
                      }}
                      onDragEnd={() => {
                        setDragSource(null)
                        setDropZoneActive(false)
                        setDragOverIdx(null)
                      }}
                      onClick={() => {
                        addField(item.type)
                        if (closeDrawerOnAdd) setMobileDrawer(null)
                      }}
                      className={`group flex cursor-grab items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left transition-all active:scale-[0.98] active:cursor-grabbing ${
                        dark
                          ? 'border-white/10 bg-white/[0.03] hover:border-[#D9F95F]/60 hover:bg-white/[0.06]'
                          : 'border-neutral-200/90 bg-white hover:-translate-y-0.5 hover:border-[#1E7AD2]/50 hover:shadow-xs'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                          dark
                            ? 'border-white/10 bg-white/[0.05] text-zinc-300'
                            : 'border-neutral-100 bg-[#F6F8FB] text-[#111315]'
                        }`}
                      >
                        <Icon size={13} />
                      </span>
                      <span className="truncate text-[11px] font-semibold leading-tight">
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    )
  }

  function renderFieldControlPreview(field: FormFieldDef, interactive = false) {
    const pointerCls = interactive ? '' : 'pointer-events-none'
    const baseControl = `w-full rounded-xl border px-3 text-xs focus:outline-none ${
      dark && !interactive
        ? 'border-white/10 bg-white/[0.04] text-zinc-200'
        : 'border-neutral-200 bg-[#FAFBFC] text-[#111315] focus:border-[#1E7AD2] focus:bg-white'
    } ${pointerCls}`

    switch (field.type) {
      case 'section':
        return (
          <div className={`border-b pt-0.5 pb-1.5 ${dark ? 'border-white/10' : 'border-neutral-200'}`}>
            <p className={`text-[11px] ${mutedText}`}>
              {field.placeholder || 'Pembatas antar bagian formulir'}
            </p>
          </div>
        )
      case 'textarea':
        return (
          <textarea
            rows={2}
            tabIndex={interactive ? 0 : -1}
            readOnly={!interactive}
            placeholder={field.placeholder || 'Tulis jawaban...'}
            className={`${baseControl} py-2`}
          />
        )
      case 'select': {
        const opts = field.options?.length ? field.options : ['Pilihan 1', 'Pilihan 2']
        return (
          <select tabIndex={interactive ? 0 : -1} className={`${baseControl} h-9`}>
            <option value="">-- Pilih opsi --</option>
            {opts.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        )
      }
      case 'radio': {
        const opts = field.options?.length ? field.options : ['Opsi A', 'Opsi B']
        return (
          <div className={`flex flex-wrap gap-3 pt-1 ${pointerCls}`}>
            {opts.map((o) => (
              <label key={o} className="inline-flex items-center gap-1.5 text-xs">
                <input type="radio" name={field.id} tabIndex={interactive ? 0 : -1} />
                <span>{o}</span>
              </label>
            ))}
          </div>
        )
      }
      case 'checkbox':
        return (
          <label className={`flex items-center gap-2 pt-1 text-xs ${pointerCls}`}>
            <input type="checkbox" tabIndex={interactive ? 0 : -1} className="rounded" />
            <span>{field.placeholder || 'Ya, saya setuju / konfirmasi'}</span>
          </label>
        )
      case 'image':
      case 'file':
        return (
          <div
            className={`flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed px-3 text-xs ${
              dark
                ? 'border-white/15 bg-white/[0.03] text-zinc-400'
                : 'border-neutral-300 bg-[#FAFBFC] text-neutral-500'
            } ${pointerCls}`}
          >
            {field.type === 'image' ? <ImageIcon size={14} /> : <Paperclip size={14} />}
            <span className="truncate">
              {field.placeholder ||
                (field.type === 'image' ? 'Upload Gambar (JPG/PNG/WebP)' : 'Upload File / PDF (maks 5 MB)')}
            </span>
          </div>
        )
      default:
        return (
          <input
            type={interactive && field.type === 'date' ? 'date' : 'text'}
            tabIndex={interactive ? 0 : -1}
            readOnly={!interactive}
            placeholder={field.placeholder || FIELD_TYPE_LABELS[field.type]}
            className={`${baseControl} h-9`}
          />
        )
    }
  }

  function renderAnalyticsContent() {
    const requiredCount = fields.filter((f) => f.required && f.type !== 'section').length
    const estMins = Math.max(0.5, fields.length * 0.2).toFixed(1)
    const slots = 21

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold">Ringkasan Form</span>
          <span className="rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[11px] font-bold text-[#111315]">
            {fields.length} kolom
          </span>
        </div>

        {/* 21-slot visual field distribution (mirrors reference analytics grid) */}
        <div className={`rounded-2xl p-3 ${subSurface}`}>
          <div className={`mb-2 flex items-center justify-between text-[11px] ${mutedText}`}>
            <span>Distribusi Komponen</span>
            <span className="font-semibold">{requiredCount} wajib</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: slots }).map((_, i) => {
              const f = fields[i]
              let colorCls = dark ? 'bg-white/10' : 'bg-neutral-200/80'
              if (f) {
                colorCls = ['select', 'radio', 'checkbox'].includes(f.type)
                  ? 'bg-[#D9F95F]'
                  : 'bg-[#1E7AD2]'
              }
              return (
                <div
                  key={i}
                  title={f ? f.label : 'Slot kosong'}
                  className={`h-3.5 rounded ${colorCls} transition-colors`}
                />
              )
            })}
          </div>
          <div className={`mt-2.5 flex items-center justify-between text-[10px] ${mutedText}`}>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#1E7AD2]" /> Teks/Tanggal
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#D9F95F]" /> Pilihan
            </span>
            <span className="flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-xs ${dark ? 'bg-white/10' : 'bg-neutral-200'}`} /> Slot
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className={`rounded-2xl p-2.5 ${subSurface}`}>
            <p className={`text-[11px] ${mutedText}`}>Estimasi Isi</p>
            <p className="mt-0.5 text-sm font-bold">~{estMins} mnt</p>
          </div>
          <div className={`rounded-2xl p-2.5 ${subSurface}`}>
            <p className={`text-[11px] ${mutedText}`}>Mobile Ready</p>
            <p className="mt-0.5 text-sm font-bold text-emerald-500">100%</p>
          </div>
        </div>

        {/* Pengaturan Umum Form */}
        <div className={`space-y-3 rounded-2xl p-3.5 ${subSurface}`}>
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">Pengaturan Form</p>

          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>Slug URL (/f/...)</label>
            <input
              value={form.slug}
              onChange={(e) => onChange({ ...form, slug: slugifyText(e.target.value) })}
              className={`h-8 w-full rounded-lg px-2.5 font-mono text-xs focus:outline-none ${inputCls}`}
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>Teks Tombol Kirim</label>
            <input
              value={form.settings?.submitLabel || 'Kirim Data'}
              onChange={(e) =>
                onChange({ ...form, settings: { ...form.settings, submitLabel: e.target.value } })
              }
              className={`h-8 w-full rounded-lg px-2.5 text-xs focus:outline-none ${inputCls}`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className={`text-[11px] font-semibold ${mutedText}`}>Warna Aksen</label>
            <input
              type="color"
              value={accent}
              onChange={(e) =>
                onChange({ ...form, settings: { ...form.settings, accentColor: e.target.value } })
              }
              className="h-7 w-14 cursor-pointer rounded-lg border border-black/10 bg-white p-0.5"
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>Pesan Sukses</label>
            <textarea
              rows={2}
              value={form.settings?.successMessage || ''}
              placeholder="Terima kasih! Data Anda sudah kami terima."
              onChange={(e) =>
                onChange({ ...form, settings: { ...form.settings, successMessage: e.target.value } })
              }
              className={`w-full resize-none rounded-lg p-2 text-xs focus:outline-none ${inputCls}`}
            />
          </div>
        </div>
      </div>
    )
  }

  function renderPropertiesContent() {
    if (!selectedField) {
      return (
        <div className="space-y-2 py-10 text-center">
          <div
            className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${
              dark ? 'bg-white/10 text-zinc-400' : 'bg-[#F6F8FB] text-neutral-400'
            }`}
          >
            <MousePointerClick size={18} />
          </div>
          <p className="text-xs font-semibold">Pilih kolom di kanvas</p>
          <p className={`text-[11px] ${mutedText}`}>
            Klik salah satu pertanyaan di kanvas untuk mengubah label, lebar kolom, dan validasi.
          </p>
        </div>
      )
    }

    const idx = fields.findIndex((f) => f.id === selectedField.id)
    const hasOptions = selectedField.type === 'select' || selectedField.type === 'radio'
    const currentWidth = getFieldWidth(selectedField)

    return (
      <div className="space-y-3.5">
        <div className={`flex items-center justify-between border-b pb-2.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
          <span className="text-xs font-bold">Properti Kolom</span>
          <span className="rounded-full bg-[#1E7AD2]/10 px-2 py-0.5 text-[10px] font-bold text-[#1E7AD2]">
            {FIELD_TYPE_LABELS[selectedField.type]}
          </span>
        </div>

        <div>
          <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>Label Pertanyaan</label>
          <input
            value={selectedField.label}
            onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
            className={`h-9 w-full rounded-xl px-3 text-xs font-medium focus:outline-none ${inputCls}`}
          />
        </div>

        <div>
          <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>Tipe Komponen</label>
          <select
            value={selectedField.type}
            onChange={(e) => {
              const nextType = e.target.value as FormFieldType
              updateField(selectedField.id, {
                type: nextType,
                width: DEFAULT_FIELD_WIDTH[nextType],
                options:
                  nextType === 'select' || nextType === 'radio'
                    ? selectedField.options?.length
                      ? selectedField.options
                      : ['Pilihan 1', 'Pilihan 2']
                    : undefined,
              })
            }}
            className={`h-9 w-full rounded-xl px-2.5 text-xs focus:outline-none ${inputCls}`}
          >
            {(Object.keys(FIELD_TYPE_LABELS) as FormFieldType[]).map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        {!hasOptions && (
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>
              {selectedField.type === 'section' ? 'Subjudul Bagian' : 'Placeholder / Petunjuk'}
            </label>
            <input
              value={selectedField.placeholder || ''}
              onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
              className={`h-9 w-full rounded-xl px-3 text-xs focus:outline-none ${inputCls}`}
            />
          </div>
        )}

        {hasOptions && (
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedText}`}>
              Opsi Pilihan (satu per baris)
            </label>
            <textarea
              rows={4}
              value={(selectedField.options ?? []).join('\n')}
              onChange={(e) =>
                updateField(selectedField.id, {
                  options: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={`w-full resize-none rounded-xl p-2.5 text-xs focus:outline-none ${inputCls}`}
            />
          </div>
        )}

        {selectedField.type !== 'section' && (
          <>
            <div>
              <label className={`mb-1.5 block text-[11px] font-semibold ${mutedText}`}>
                Lebar Kolom (Desktop)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['half', 'full'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateField(selectedField.id, { width: w })}
                    className={`h-8 rounded-xl border text-xs font-semibold transition-colors ${
                      currentWidth === w
                        ? 'border-[#1E7AD2] bg-[#1E7AD2]/10 text-[#1E7AD2]'
                        : dark
                          ? 'border-white/10 text-zinc-400 hover:bg-white/5'
                          : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {w === 'half' ? '1/2 Kolom' : 'Penuh (1 Baris)'}
                  </button>
                ))}
              </div>
            </div>

            <div className={`flex items-center justify-between rounded-xl p-3 ${subSurface}`}>
              <div>
                <p className="text-xs font-semibold">Wajib Diisi</p>
                <p className={`text-[10px] ${mutedText}`}>Responden harus mengisi kolom ini</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(selectedField.required)}
                onClick={() => updateField(selectedField.id, { required: !selectedField.required })}
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  selectedField.required ? 'bg-[#1E7AD2]' : dark ? 'bg-white/20' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    selectedField.required ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => duplicateField(idx)}
            className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
              dark ? 'border-white/10 hover:bg-white/5' : 'border-neutral-200 hover:bg-neutral-50'
            }`}
          >
            <Copy size={12} /> Duplikat
          </button>
          <button
            type="button"
            onClick={() => deleteField(selectedField.id)}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-600 hover:bg-rose-100"
          >
            <Trash2 size={12} /> Hapus
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={
        fullScreen
          ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
          : 'mt-4 space-y-4 pb-16 lg:pb-0'
      }
    >
      {/* Studio Top Bar (hidden in fullScreen mode because FormEditorPage renders the top bar) */}
      {!fullScreen && (
      <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[24px] px-4 py-3 ${surfaceCard}`}>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3 py-1 text-[11px] font-bold text-[#111315]">
            <Sparkles size={12} /> Visual Form Studio
          </span>
          <span className={`hidden text-xs sm:inline ${mutedText}`}>
            Seret komponen dari kiri atau klik untuk menambahkan ke kanvas.
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop vs Mobile Canvas Switcher */}
          <div className={`hidden items-center rounded-full p-0.5 lg:flex ${subSurface}`}>
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              title="Tampilan Desktop"
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                viewportMode === 'desktop'
                  ? 'bg-[#111315] text-white'
                  : `${mutedText} hover:text-current`
              }`}
            >
              <Monitor size={13} />
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              title="Simulasi Mobile (390px)"
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                viewportMode === 'mobile'
                  ? 'bg-[#111315] text-white'
                  : `${mutedText} hover:text-current`
              }`}
            >
              <Smartphone size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPreviewSubmitted(false)
              setPreviewMode(viewportMode)
              setPreviewOpen(true)
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1E7AD2]/30 bg-[#1E7AD2]/10 px-3.5 text-xs font-bold text-[#1E7AD2] hover:bg-[#1E7AD2]/15"
          >
            <Eye size={14} /> Preview
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(form)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111315] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#1E7AD2] disabled:opacity-60"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Simpan Form
          </button>
        </div>
      </div>
      )}

      {/* 3-Column Studio Workspace */}
      <div
        className={
          fullScreen
            ? 'flex min-h-0 flex-1 overflow-hidden pb-14 lg:pb-0'
            : 'flex items-start gap-4'
        }
      >
        {/* LEFT: Component Palette (Desktop) */}
        <aside
          className={
            fullScreen
              ? `hidden lg:flex lg:w-72 xl:w-[280px] shrink-0 flex-col overflow-y-auto border-r p-4 ${
                  dark ? 'border-white/[0.08] bg-[#181A20]' : 'border-neutral-200/90 bg-white'
                }`
              : `hidden lg:flex lg:w-72 xl:w-[280px] shrink-0 flex-col rounded-[28px] p-4 ${surfaceCard} sticky top-5 max-h-[calc(100vh-8rem)] overflow-y-auto`
          }
        >
          {renderPaletteContent(false)}
        </aside>

        {/* CENTER: Interactive Form Canvas */}
        <main
          className={
            fullScreen
              ? 'min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8'
              : 'min-w-0 flex-1'
          }
        >
          <div
            className={`mx-auto transition-all duration-300 ${
              viewportMode === 'mobile' ? 'max-w-[390px]' : 'max-w-3xl'
            }`}
          >
            {viewportMode === 'mobile' && (
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${mutedText}`}>
                  <Smartphone size={13} className="text-[#1E7AD2]" /> Simulasi Mobile (390px)
                </span>
                <button
                  type="button"
                  onClick={() => setViewportMode('desktop')}
                  className="text-xs font-semibold text-[#1E7AD2] hover:underline"
                >
                  Kembali ke Desktop
                </button>
              </div>
            )}

            <div
              className={`overflow-hidden transition-all duration-300 ${surfaceCard} ${
                viewportMode === 'mobile'
                  ? 'rounded-[32px] border-[6px] border-[#111315] shadow-2xl'
                  : 'rounded-[28px]'
              }`}
            >
              <div className="h-2.5 w-full" style={{ backgroundColor: accent }} />
              <div className="p-4 sm:p-7">
                {/* Inline Editable Form Title & Description */}
                <div className="mb-5">
                  <input
                    value={form.title}
                    onChange={(e) => onChange({ ...form, title: e.target.value })}
                    aria-label="Judul Formulir"
                    className={`-ml-2 w-full rounded-xl border border-transparent px-2 py-1 text-lg font-bold tracking-tight focus:border-[#1E7AD2] focus:outline-none sm:text-xl ${
                      dark ? 'hover:border-white/10 focus:bg-white/[0.03]' : 'hover:border-neutral-200 focus:bg-[#F6F8FB]'
                    }`}
                  />
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => setShowDesc((v) => !v)}
                      className="text-xs font-semibold text-[#1E7AD2] hover:underline"
                    >
                      {showDesc ? 'Sembunyikan deskripsi' : form.description ? 'Edit deskripsi' : '+ Tambah deskripsi'}
                    </button>
                    {showDesc && (
                      <textarea
                        rows={2}
                        value={form.description}
                        onChange={(e) => onChange({ ...form, description: e.target.value })}
                        placeholder="Jelaskan tujuan atau petunjuk pengisian formulir ini..."
                        className={`mt-2 w-full resize-none rounded-xl p-2.5 text-xs focus:outline-none ${inputCls}`}
                      />
                    )}
                  </div>
                </div>

                {/* Responsive Fields Grid */}
                <div
                  className={`grid gap-3.5 ${
                    viewportMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {fields.length === 0 ? (
                    <div
                      className={`col-span-full rounded-2xl border border-dashed py-10 text-center text-xs ${mutedText} ${
                        dark ? 'border-white/15' : 'border-neutral-200'
                      }`}
                    >
                      Belum ada kolom. Seret atau klik komponen di sidebar kiri untuk mulai.
                    </div>
                  ) : (
                    fields.map((field, index) => {
                      const isSelected = field.id === selectedFieldId
                      const width = getFieldWidth(field)
                      const spanCls =
                        viewportMode === 'mobile'
                          ? 'col-span-1'
                          : width === 'full'
                            ? 'md:col-span-2'
                            : 'col-span-1'

                      return (
                        <div
                          key={field.id}
                          draggable
                          onClick={() => {
                            setSelectedFieldId(field.id)
                            setRightTab('properties')
                          }}
                          onDragStart={(e) => {
                            setDragSource({ kind: 'field', index })
                            e.dataTransfer.effectAllowed = 'move'
                          }}
                          onDragEnd={() => {
                            setDragSource(null)
                            setDragOverIdx(null)
                          }}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setDragOverIdx(index)
                          }}
                          onDragLeave={() => {
                            if (dragOverIdx === index) setDragOverIdx(null)
                          }}
                          onDrop={(e) => handleDropOnField(e, index)}
                          className={`group relative cursor-pointer rounded-2xl border p-3 transition-all ${spanCls} ${
                            dragOverIdx === index
                              ? 'border-[#1E7AD2] bg-[#1E7AD2]/10'
                              : isSelected
                                ? 'border-[#1E7AD2] bg-[#1E7AD2]/[0.04] ring-3 ring-[#1E7AD2]/15'
                                : dark
                                  ? 'border-transparent hover:border-white/15 hover:bg-white/[0.02]'
                                  : 'border-transparent hover:border-neutral-200 hover:bg-[#F6F8FB]/70'
                          }`}
                        >
                          {/* Floating Quick Actions Toolbar */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute -top-2.5 right-2 z-10 flex items-center gap-0.5 rounded-xl border px-1 py-0.5 shadow-sm transition-opacity ${
                              dark
                                ? 'border-white/15 bg-[#181A20] text-zinc-300'
                                : 'border-neutral-200 bg-white text-neutral-600'
                            } ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                          >
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveField(index, -1)}
                              title="Naik"
                              className="rounded-lg p-1 hover:bg-black/5 disabled:opacity-30"
                            >
                              <ChevronUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={index === fields.length - 1}
                              onClick={() => moveField(index, 1)}
                              title="Turun"
                              className="rounded-lg p-1 hover:bg-black/5 disabled:opacity-30"
                            >
                              <ChevronDown size={13} />
                            </button>
                            {field.type !== 'section' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateField(field.id, { width: width === 'full' ? 'half' : 'full' })
                                }
                                title="Ubah lebar 1/2 atau Penuh"
                                className="rounded-lg p-1 hover:bg-[#1E7AD2]/10 hover:text-[#1E7AD2]"
                              >
                                {width === 'full' ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => duplicateField(index)}
                              title="Duplikat"
                              className="rounded-lg p-1 hover:bg-[#1E7AD2]/10 hover:text-[#1E7AD2]"
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteField(field.id)}
                              title="Hapus"
                              className="rounded-lg p-1 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          <div className="mb-1.5 flex items-center justify-between">
                            <span
                              className={`select-none ${
                                field.type === 'section' ? 'text-sm font-bold' : 'text-xs font-semibold'
                              }`}
                            >
                              {field.label}
                              {field.required && field.type !== 'section' && (
                                <span className="ml-0.5 text-rose-500">*</span>
                              )}
                            </span>
                          </div>

                          {renderFieldControlPreview(field, false)}
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Interactive Dashed Drop Zone */}
                <div
                  onClick={() => addField('text')}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDropZoneActive(true)
                  }}
                  onDragLeave={() => setDropZoneActive(false)}
                  onDrop={handleDropOnBottomZone}
                  className={`mt-5 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed p-4 text-center transition-all sm:flex-row sm:p-5 ${
                    dropZoneActive
                      ? 'scale-[1.01] border-[#1E7AD2] bg-[#1E7AD2]/15'
                      : 'border-[#1E7AD2]/50 bg-[#1E7AD2]/[0.05] hover:bg-[#1E7AD2]/[0.09]'
                  }`}
                >
                  <div className="pointer-events-none flex -rotate-3 items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#111315] shadow-sm">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D9F95F] font-serif font-bold text-[#111315]">
                      T
                    </span>
                    <span>Teks Singkat</span>
                  </div>
                  <span className="text-xs font-semibold text-[#1E7AD2]">
                    <span className="hidden lg:inline">
                      Seret komponen ke sini atau klik untuk tambah cepat
                    </span>
                    <span className="lg:hidden">Ketuk untuk tambah kolom baru</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT: Inspector & Analytics (Desktop) */}
        <aside
          className={
            fullScreen
              ? `hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col overflow-hidden border-l ${
                  dark ? 'border-white/[0.08] bg-[#181A20]' : 'border-neutral-200/90 bg-white'
                }`
              : `hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col overflow-hidden rounded-[28px] ${surfaceCard} sticky top-5 max-h-[calc(100vh-8rem)]`
          }
        >
          <div className={`flex border-b ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
            <button
              type="button"
              onClick={() => setRightTab('analytics')}
              className={`flex-1 border-b-2 py-3 text-xs font-bold transition-colors ${
                rightTab === 'analytics'
                  ? 'border-[#1E7AD2] bg-[#1E7AD2]/[0.05] text-[#1E7AD2]'
                  : `border-transparent ${mutedText}`
              }`}
            >
              Ringkasan
            </button>
            <button
              type="button"
              onClick={() => setRightTab('properties')}
              className={`flex-1 border-b-2 py-3 text-xs font-bold transition-colors ${
                rightTab === 'properties'
                  ? 'border-[#1E7AD2] bg-[#1E7AD2]/[0.05] text-[#1E7AD2]'
                  : `border-transparent ${mutedText}`
              }`}
            >
              Properti
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {rightTab === 'analytics' ? renderAnalyticsContent() : renderPropertiesContent()}
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM ACTION BAR (< lg) */}
      <div
        className={`fixed inset-x-0 z-30 flex items-center justify-around border-t px-2 py-1.5 shadow-lg lg:hidden ${
          fullScreen ? 'bottom-0' : 'bottom-14'
        } ${dark ? 'border-white/10 bg-[#181A20]' : 'border-neutral-200 bg-white'}`}
      >
        <button
          type="button"
          onClick={() => setMobileDrawer('palette')}
          className="flex min-w-[70px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold hover:text-[#1E7AD2]"
        >
          <LayoutGrid size={16} /> Komponen
        </button>
        <button
          type="button"
          onClick={() => setMobileDrawer('properties')}
          className="flex min-w-[70px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold hover:text-[#1E7AD2]"
        >
          <SlidersHorizontal size={16} /> Properti
        </button>
        <button
          type="button"
          onClick={() => setMobileDrawer('analytics')}
          className="flex min-w-[70px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold hover:text-[#1E7AD2]"
        >
          <BarChart3 size={16} /> Ringkasan
        </button>
        <button
          type="button"
          onClick={() => {
            setPreviewSubmitted(false)
            setPreviewMode('mobile')
            setPreviewOpen(true)
          }}
          className="flex min-w-[70px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-bold text-[#1E7AD2]"
        >
          <Eye size={16} /> Preview
        </button>
      </div>

      {/* MOBILE DRAWER OVERLAY */}
      {mobileDrawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setMobileDrawer(null)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div
            className={`fixed inset-x-0 bottom-0 flex max-h-[82vh] flex-col overflow-hidden rounded-t-3xl shadow-2xl ${
              dark ? 'bg-[#181A20] text-zinc-100' : 'bg-white text-[#111315]'
            }`}
          >
            <div className={`flex items-center justify-between border-b px-4 py-3 ${dark ? 'border-white/10' : 'border-neutral-100'}`}>
              <h3 className="text-sm font-bold">
                {mobileDrawer === 'palette'
                  ? 'Tambah Komponen'
                  : mobileDrawer === 'properties'
                    ? 'Properti Kolom'
                    : 'Ringkasan & Pengaturan'}
              </h3>
              <button
                type="button"
                onClick={() => setMobileDrawer(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {mobileDrawer === 'palette' && renderPaletteContent(true)}
              {mobileDrawer === 'properties' && renderPropertiesContent()}
              {mobileDrawer === 'analytics' && renderAnalyticsContent()}
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE LIVE PREVIEW MODAL */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-6">
          <div
            className={`flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${
              dark ? 'border-white/10 bg-[#0F1014] text-zinc-100' : 'border-neutral-200 bg-[#F6F8FB] text-[#111315]'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-5 ${
                dark ? 'border-white/10 bg-[#181A20]' : 'border-neutral-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D9F95F]" />
                <h3 className="text-sm font-bold">Interactive Form Preview</h3>
              </div>

              <div className="flex items-center gap-2">
                <div className={`hidden items-center rounded-full p-0.5 sm:flex ${subSurface}`}>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('desktop')}
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      previewMode === 'desktop' ? 'bg-[#111315] text-white' : mutedText
                    }`}
                  >
                    <Monitor size={13} /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('mobile')}
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      previewMode === 'mobile' ? 'bg-[#111315] text-white' : mutedText
                    }`}
                  >
                    <Smartphone size={13} /> Mobile
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setPreviewSubmitted(true)
                }}
                className={`mx-auto overflow-hidden rounded-[28px] border border-black/[0.06] bg-white text-[#111315] shadow-md transition-all duration-300 ${
                  previewMode === 'mobile' ? 'max-w-[390px]' : 'max-w-2xl'
                }`}
              >
                <div className="h-2.5 w-full" style={{ backgroundColor: accent }} />
                <div className="p-5 sm:p-7">
                  <h2 className="text-lg font-bold sm:text-xl">{form.title}</h2>
                  {form.description && (
                    <p className="mt-1 text-xs text-neutral-600">{form.description}</p>
                  )}

                  {previewSubmitted ? (
                    <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                      <CheckCircle2 size={30} className="mx-auto text-emerald-600" />
                      <p className="mt-2 text-sm font-bold text-emerald-950">Simulasi Submit Berhasil!</p>
                      <p className="mt-1 text-xs text-emerald-800">
                        {form.settings?.successMessage || 'Terima kasih! Data Anda sudah kami terima.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPreviewSubmitted(false)}
                        className="mt-4 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-emerald-800 shadow-xs"
                      >
                        Reset Preview
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        className={`mt-5 grid gap-4 ${
                          previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                        }`}
                      >
                        {fields.map((field) => {
                          const w = getFieldWidth(field)
                          const spanCls =
                            previewMode === 'mobile'
                              ? 'col-span-1'
                              : w === 'full'
                                ? 'md:col-span-2'
                                : 'col-span-1'
                          return (
                            <div key={field.id} className={`space-y-1.5 ${spanCls}`}>
                              <label className="block text-xs font-semibold text-[#111315]">
                                {field.label}
                                {field.required && field.type !== 'section' && (
                                  <span className="ml-0.5 text-rose-500">*</span>
                                )}
                              </label>
                              {renderFieldControlPreview(field, true)}
                            </div>
                          )
                        })}
                      </div>

                      <button
                        type="submit"
                        style={{ backgroundColor: accent }}
                        className="mt-6 w-full rounded-full py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-95"
                      >
                        {form.settings?.submitLabel || 'Kirim Data'}
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
