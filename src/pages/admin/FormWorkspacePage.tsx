import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as XLSX from 'xlsx'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import AdminLayout from '@/components/AdminLayout'
import {
  FIELD_TYPE_LABELS,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  STATUS_TAGS,
  STATUS_TAG_STYLES,
  type CustomFormRow,
  type CustomFormSubmissionRow,
  type FormFieldDef,
  type FormFieldType,
  type FormStatusTag,
} from '@/formBuilder/types'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { neutralizeSpreadsheetCell } from '@/lib/safeUrl'
import { slugifyText } from '@/lib/slug'
import { supabase } from '@/lib/supabase'

type WorkspaceTab = 'database' | 'builder' | 'sheets'

export default function FormWorkspacePage() {
  const { id } = useParams<{ id: string }>()
  const { dark } = useDashboardTheme()
  const routes = getAppRoutes()

  const [tab, setTab] = useState<WorkspaceTab>('database')
  const [form, setForm] = useState<CustomFormRow | null>(null)
  const [rows, setRows] = useState<CustomFormSubmissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Spreadsheet state
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | FormStatusTag>('all')
  const [editingCell, setEditingCell] = useState<{ rowId: string; key: string; value: string } | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Google Sheets sync state
  const [syncingSheet, setSyncingSheet] = useState(false)
  const [sheetMsg, setSheetMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copiedScript, setCopiedScript] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const loadAll = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    const [formRes, subRes] = await Promise.all([
      supabase.from('custom_forms').select('*').eq('id', id).single(),
      supabase
        .from('custom_form_submissions')
        .select('*')
        .eq('form_id', id)
        .order('created_at', { ascending: false })
        .limit(500),
    ])

    if (formRes.error || !formRes.data) {
      setError('Formulir tidak ditemukan atau Anda tidak memiliki akses.')
      setLoading(false)
      return
    }
    setForm(formRes.data as CustomFormRow)
    setRows((subRes.data ?? []) as CustomFormSubmissionRow[])
    setLoading(false)
  }, [id])

  useEffect(() => {
    loadAll()
  }, [loadAll])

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

  // Columns for the Spreadsheet view: union of configured fields + any legacy keys in submissions
  const columns = useMemo(() => {
    const fieldLabels = (form?.fields ?? []).map((f) => f.label)
    const extraKeys = Array.from(
      new Set(rows.flatMap((r) => Object.keys(r.data ?? {}))),
    ).filter((k) => !fieldLabels.includes(k))
    return [...fieldLabels, ...extraKeys]
  }, [form?.fields, rows])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status_tag !== statusFilter) return false
      if (!q) return true
      const hay = [
        r.status_tag,
        r.notes,
        ...Object.values(r.data ?? {}).map((v) => String(v ?? '')),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [rows, search, statusFilter])

  async function commitCellEdit() {
    if (!editingCell) return
    const { rowId, key, value } = editingCell
    setEditingCell(null)

    const target = rows.find((r) => r.id === rowId)
    if (!target) return

    if (key === '__notes') {
      if (target.notes === value) return
      setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, notes: value } : r)))
      await supabase.from('custom_form_submissions').update({ notes: value }).eq('id', rowId)
      return
    }

    if ((target.data?.[key] ?? '') === value) return
    const nextData = { ...(target.data ?? {}), [key]: value }
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, data: nextData } : r)))
    await supabase.from('custom_form_submissions').update({ data: nextData }).eq('id', rowId)
  }

  async function updateRowStatus(rowId: string, nextStatus: FormStatusTag) {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, status_tag: nextStatus } : r)))
    await supabase.from('custom_form_submissions').update({ status_tag: nextStatus }).eq('id', rowId)
  }

  async function addManualRow() {
    if (!form) return
    const initialData: Record<string, string> = {}
    for (const f of form.fields ?? []) initialData[f.label] = ''

    const { data, error: err } = await supabase
      .from('custom_form_submissions')
      .insert({
        form_id: form.id,
        status_tag: 'Baru',
        data: initialData,
        notes: '',
      })
      .select()
      .single()

    if (!err && data) {
      setRows((prev) => [data as CustomFormSubmissionRow, ...prev])
      await supabase
        .from('custom_forms')
        .update({ submission_count: (form.submission_count || 0) + 1 })
        .eq('id', form.id)
      setForm((prev) => (prev ? { ...prev, submission_count: (prev.submission_count || 0) + 1 } : prev))
    }
  }

  async function deleteSelectedRows() {
    if (!form || selectedIds.length === 0) return
    if (!window.confirm(`Hapus ${selectedIds.length} baris data terpilih?`)) return

    const { error: err } = await supabase
      .from('custom_form_submissions')
      .delete()
      .in('id', selectedIds)

    if (!err) {
      const nextRows = rows.filter((r) => !selectedIds.includes(r.id))
      setRows(nextRows)
      setSelectedIds([])
      await supabase
        .from('custom_forms')
        .update({ submission_count: nextRows.length })
        .eq('id', form.id)
      setForm((prev) => (prev ? { ...prev, submission_count: nextRows.length } : prev))
    }
  }

  function exportToExcel() {
    if (!form) return
    const header = ['Waktu', 'Status', ...columns, 'Catatan']
    const dataRows = filteredRows.map((r) => [
      new Date(r.created_at).toLocaleString('id-ID'),
      r.status_tag,
      ...columns.map((c) => neutralizeSpreadsheetCell(String(r.data?.[c] ?? ''))),
      neutralizeSpreadsheetCell(r.notes ?? ''),
    ])
    const ws = XLSX.utils.aoa_to_sheet([header, ...dataRows])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Database')
    XLSX.writeFile(wb, `database-${form.slug}.xlsx`)
  }

  function exportToCsv() {
    if (!form) return
    const header = ['Waktu', 'Status', ...columns, 'Catatan']
    const esc = (v: unknown) => `"${neutralizeSpreadsheetCell(String(v ?? '')).replace(/"/g, '""')}"`
    const lines = [
      header.map(esc).join(','),
      ...filteredRows.map((r) =>
        [
          new Date(r.created_at).toLocaleString('id-ID'),
          r.status_tag,
          ...columns.map((c) => r.data?.[c] ?? ''),
          r.notes ?? '',
        ]
          .map(esc)
          .join(','),
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `database-${form.slug}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function triggerGoogleSheetSync(mode: 'test' | 'sync_all') {
    if (!form) return
    setSyncingSheet(true)
    setSheetMsg(null)
    // Simpan pengaturan webhook terlebih dahulu sebelum test/sync
    const saved = await saveFormMeta(form, 'Pengaturan Google Sheet disimpan.')
    if (!saved) {
      setSyncingSheet(false)
      return
    }
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session?.access_token) {
      setSyncingSheet(false)
      setSheetMsg({ ok: false, text: 'Sesi login tidak ditemukan.' })
      return
    }

    const res = await fetch('/api/sync-google-sheet', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ mode, formId: form.id }),
    })
    const payload = (await res.json().catch(() => ({}))) as { ok?: boolean; synced?: number; error?: string }
    setSyncingSheet(false)

    if (!res.ok || !payload.ok) {
      setSheetMsg({ ok: false, text: payload.error || `Gagal sinkronisasi (HTTP ${res.status}).` })
      return
    }
    setSheetMsg({
      ok: true,
      text:
        mode === 'test'
          ? 'Berhasil! 1 baris contoh terkirim ke Google Sheet Anda.'
          : `Berhasil! ${payload.synced ?? 0} baris data tersinkron ke Google Sheet Anda.`,
    })
  }

  // Field editor helpers
  function addField(type: FormFieldType = 'text') {
    if (!form) return
    const nextField: FormFieldDef = {
      id: `f_${nanoid(6)}`,
      label: `${FIELD_TYPE_LABELS[type]} ${(form.fields?.length ?? 0) + 1}`,
      type,
      placeholder: '',
      required: false,
      options: type === 'select' || type === 'radio' ? ['Pilihan 1', 'Pilihan 2'] : undefined,
    }
    setForm({ ...form, fields: [...(form.fields ?? []), nextField] })
  }

  function moveField(idx: number, dir: -1 | 1) {
    if (!form) return
    const next = [...form.fields]
    const target = idx + dir
    if (target < 0 || target >= next.length) return
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setForm({ ...form, fields: next })
  }

  const cardSurface = dark
    ? 'bg-[#181A20] border border-white/[0.07] text-zinc-100'
    : 'bg-white border border-black/[0.04] text-[#111315] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const subSurface = dark ? 'bg-white/[0.05] text-zinc-200' : 'bg-[#F6F8FB] text-neutral-700'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex py-20 items-center justify-center">
          <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
        </div>
      </AdminLayout>
    )
  }

  if (!form) {
    return (
      <AdminLayout>
        <div className={`rounded-3xl p-8 text-center ${cardSurface}`}>
          <p className="text-sm font-semibold text-rose-600">{error || 'Formulir tidak ditemukan.'}</p>
          <Link
            to={routes.forms}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white"
          >
            <ArrowLeft size={13} /> Kembali ke Daftar Form
          </Link>
        </div>
      </AdminLayout>
    )
  }

  const publicFormLink = publicUrl(`/f/${form.slug}`)

  return (
    <AdminLayout
      actions={
        <div className="flex items-center gap-1.5">
          <Link
            to={routes.forms}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${subSurface}`}
          >
            <ArrowLeft size={13} /> <span className="hidden sm:inline">Semua Form</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(publicFormLink)
              setCopiedLink(true)
              setTimeout(() => setCopiedLink(false), 1800)
            }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${subSurface}`}
          >
            {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            <span className="hidden sm:inline">{copiedLink ? 'Disalin' : 'Salin Link'}</span>
          </button>
          <a
            href={publicFormLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-3.5 py-1.5 text-xs font-bold text-[#111315] shadow-xs hover:brightness-95"
          >
            <ExternalLink size={13} /> Buka Form
          </a>
        </div>
      }
    >
      {/* TITLE + TABS */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={`truncate text-xl font-bold tracking-tight sm:text-2xl ${dark ? 'text-white' : 'text-[#111315]'}`}>
              {form.title}
            </h1>
            <select
              value={form.status}
              onChange={(e) => {
                const next = { ...form, status: e.target.value as CustomFormRow['status'] }
                setForm(next)
                saveFormMeta(next, 'Status formulir diperbarui.')
              }}
              className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#111315]"
            >
              <option value="published">Aktif (Publik)</option>
              <option value="draft">Draft</option>
              <option value="closed">Ditutup</option>
            </select>
          </div>
          <p className={`mt-0.5 font-mono text-[11px] ${mutedText}`}>{publicFormLink}</p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className={`inline-flex rounded-full p-1 ${cardSurface}`}>
          {[
            { id: 'database' as const, label: `Database (${rows.length})`, icon: Database },
            { id: 'builder' as const, label: 'Desain Form', icon: Pencil },
            { id: 'sheets' as const, label: 'Google Sheets', icon: FileSpreadsheet },
          ].map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#111315] text-white shadow-xs'
                    : `${mutedText} hover:text-[#111315]`
                }`}
              >
                <Icon size={13} />
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {saveMsg && (
        <div className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
          {saveMsg}
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-2xl bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* ═══════════════ TAB 1: DATABASE SPREADSHEET (MIRIP GOOGLE SHEET) ═══════════════ */}
      {tab === 'database' && (
        <div className={`mt-4 rounded-[28px] p-4 sm:p-5 ${cardSurface}`}>
          {/* Spreadsheet Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56 sm:w-64">
                <Search size={13} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari di semua sel…"
                  className={`w-full rounded-full py-1.5 pr-3 pl-8 text-xs focus:outline-none ${subSurface}`}
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | FormStatusTag)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold focus:outline-none ${subSurface}`}
              >
                <option value="all">Semua Status</option>
                {STATUS_TAGS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={deleteSelectedRows}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <Trash2 size={12} /> Hapus ({selectedIds.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={addManualRow}
                className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-3 py-1.5 text-xs font-bold text-[#111315] hover:brightness-95"
              >
                <Plus size={13} /> Tambah Baris
              </button>
              <button
                type="button"
                onClick={loadAll}
                title="Muat ulang data"
                className={`rounded-full p-2 ${subSurface} hover:opacity-80`}
              >
                <RefreshCw size={13} />
              </button>
              <button
                type="button"
                onClick={exportToExcel}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${subSurface} hover:opacity-80`}
              >
                <Download size={12} /> Excel
              </button>
              <button
                type="button"
                onClick={exportToCsv}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${subSurface} hover:opacity-80`}
              >
                <Download size={12} /> CSV
              </button>
            </div>
          </div>

          {/* Grid Table */}
          <div className="overflow-x-auto rounded-2xl border border-neutral-200/80 bg-white text-[#111315]">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#F3F5F8] text-[11px] font-bold text-neutral-600">
                  <th className="w-10 border-r border-neutral-200 px-2.5 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={filteredRows.length > 0 && selectedIds.length === filteredRows.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filteredRows.map((r) => r.id) : [])
                      }
                    />
                  </th>
                  <th className="w-10 border-r border-neutral-200 px-2 py-2.5 text-center">#</th>
                  <th className="w-32 border-r border-neutral-200 px-3 py-2.5">Status</th>
                  {columns.map((col) => (
                    <th key={col} className="min-w-[150px] border-r border-neutral-200 px-3 py-2.5">
                      {col}
                    </th>
                  ))}
                  <th className="min-w-[160px] border-r border-neutral-200 px-3 py-2.5">Catatan Admin</th>
                  <th className="w-36 px-3 py-2.5">Waktu Masuk</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 5} className="py-12 text-center text-xs text-neutral-400">
                      Belum ada baris data. Bagikan link formulir atau klik <strong>+ Tambah Baris</strong> di atas.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="border-b border-neutral-100 transition hover:bg-sky-50/40"
                    >
                      <td className="border-r border-neutral-100 px-2.5 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, row.id] : prev.filter((x) => x !== row.id),
                            )
                          }
                        />
                      </td>
                      <td className="border-r border-neutral-100 bg-neutral-50/70 px-2 py-2 text-center font-mono text-[10px] text-neutral-400">
                        {idx + 1}
                      </td>
                      <td className="border-r border-neutral-100 px-2 py-1.5">
                        <select
                          value={row.status_tag}
                          onChange={(e) => updateRowStatus(row.id, e.target.value as FormStatusTag)}
                          className={`w-full rounded-full border px-2 py-0.5 text-[11px] font-semibold focus:outline-none ${STATUS_TAG_STYLES[row.status_tag]}`}
                        >
                          {STATUS_TAGS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      {columns.map((col) => {
                        const isEditing = editingCell?.rowId === row.id && editingCell?.key === col
                        const cellVal = String(row.data?.[col] ?? '')
                        return (
                          <td
                            key={col}
                            onClick={() => {
                              if (!isEditing) setEditingCell({ rowId: row.id, key: col, value: cellVal })
                            }}
                            className="cursor-text border-r border-neutral-100 px-3 py-2 align-top"
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                value={editingCell.value}
                                onChange={(e) =>
                                  setEditingCell({ ...editingCell, value: e.target.value })
                                }
                                onBlur={commitCellEdit}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitCellEdit()
                                  if (e.key === 'Escape') setEditingCell(null)
                                }}
                                className="w-full rounded border border-[#1E7AD2] bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                              />
                            ) : (
                              <span className={cellVal ? 'text-[#111315]' : 'text-neutral-300'}>
                                {cellVal || '—'}
                              </span>
                            )}
                          </td>
                        )
                      })}
                      {/* Catatan Admin cell */}
                      <td
                        onClick={() => {
                          if (editingCell?.rowId !== row.id || editingCell?.key !== '__notes') {
                            setEditingCell({ rowId: row.id, key: '__notes', value: row.notes || '' })
                          }
                        }}
                        className="cursor-text border-r border-neutral-100 px-3 py-2 align-top"
                      >
                        {editingCell?.rowId === row.id && editingCell?.key === '__notes' ? (
                          <input
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
                            onBlur={commitCellEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitCellEdit()
                              if (e.key === 'Escape') setEditingCell(null)
                            }}
                            className="w-full rounded border border-[#1E7AD2] bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                          />
                        ) : (
                          <span className={row.notes ? 'text-neutral-700' : 'text-neutral-300'}>
                            {row.notes || 'Klik untuk catatan…'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-neutral-500">
                        {new Date(row.created_at).toLocaleString('id-ID', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className={`mt-2.5 text-[11px] ${mutedText}`}>
            Tip: Klik langsung sel mana saja pada tabel di atas untuk mengedit isi seperti Google Sheets (otomatis tersimpan saat tekan Enter atau klik di luar sel).
          </p>
        </div>
      )}

      {/* ═══════════════ TAB 2: DESAIN FORM BUILDER ═══════════════ */}
      {tab === 'builder' && (
        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          {/* Left: Field Editor */}
          <div className={`space-y-4 rounded-[28px] p-5 lg:col-span-7 ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold sm:text-base">Pengaturan &amp; Pertanyaan Form</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveFormMeta(form)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E7AD2] disabled:opacity-60"
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Simpan Form
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold">Judul Formulir</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={`mt-1 w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${subSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold">Slug URL (/f/...)</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugifyText(e.target.value) })}
                  className={`mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs focus:outline-none ${subSurface}`}
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold">Deskripsi Formulir</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={`mt-1 w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${subSurface}`}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold">Teks Tombol Kirim</label>
                <input
                  value={form.settings?.submitLabel || 'Kirim Data'}
                  onChange={(e) =>
                    setForm({ ...form, settings: { ...form.settings, submitLabel: e.target.value } })
                  }
                  className={`mt-1 w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${subSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold">Warna Aksen</label>
                <input
                  type="color"
                  value={form.settings?.accentColor || '#1E7AD2'}
                  onChange={(e) =>
                    setForm({ ...form, settings: { ...form.settings, accentColor: e.target.value } })
                  }
                  className="mt-1 h-9 w-full cursor-pointer rounded-xl border border-neutral-200 bg-white p-1"
                />
              </div>
            </div>

            <hr className="border-black/5" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Daftar Kolom / Pertanyaan ({form.fields.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(['text', 'phone', 'email', 'select', 'textarea'] as FormFieldType[]).map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => addField(ft)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#D9F95F] px-2.5 py-1 text-[11px] font-bold text-[#111315] hover:brightness-95"
                  >
                    <Plus size={11} /> {FIELD_TYPE_LABELS[ft].split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {form.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className={`rounded-2xl border p-3.5 ${dark ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-[#FAFBFC]'}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-black/10 px-2 py-0.5 font-mono text-[10px] font-bold">
                      {idx + 1}
                    </span>
                    <input
                      value={field.label}
                      onChange={(e) => {
                        const next = [...form.fields]
                        next[idx] = { ...field, label: e.target.value }
                        setForm({ ...form, fields: next })
                      }}
                      placeholder="Label pertanyaan"
                      className="min-w-[140px] flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#111315]"
                    />
                    <select
                      value={field.type}
                      onChange={(e) => {
                        const nextType = e.target.value as FormFieldType
                        const next = [...form.fields]
                        next[idx] = {
                          ...field,
                          type: nextType,
                          options:
                            nextType === 'select' || nextType === 'radio'
                              ? field.options?.length
                                ? field.options
                                : ['Pilihan 1', 'Pilihan 2']
                              : undefined,
                        }
                        setForm({ ...form, fields: next })
                      }}
                      className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs text-[#111315]"
                    >
                      {(Object.keys(FIELD_TYPE_LABELS) as FormFieldType[]).map((t) => (
                        <option key={t} value={t}>
                          {FIELD_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-[11px] font-medium">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) => {
                          const next = [...form.fields]
                          next[idx] = { ...field, required: e.target.checked }
                          setForm({ ...form, fields: next })
                        }}
                      />
                      Wajib
                    </label>
                    <button
                      type="button"
                      onClick={() => moveField(idx, -1)}
                      className="rounded p-1 hover:bg-black/5"
                      title="Naik"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveField(idx, 1)}
                      className="rounded p-1 hover:bg-black/5"
                      title="Turun"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, fields: form.fields.filter((x) => x.id !== field.id) })
                      }
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                      title="Hapus field"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {(field.type === 'select' || field.type === 'radio') && (
                    <div className="mt-2">
                      <label className={`text-[10px] font-semibold ${mutedText}`}>
                        Opsi Pilihan (pisahkan dengan koma)
                      </label>
                      <input
                        value={(field.options ?? []).join(', ')}
                        onChange={(e) => {
                          const next = [...form.fields]
                          next[idx] = {
                            ...field,
                            options: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }
                          setForm({ ...form, fields: next })
                        }}
                        className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs text-[#111315]"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 overflow-hidden rounded-[28px] border border-black/[0.06] bg-white text-[#111315] shadow-md">
              <div
                className="h-3 w-full"
                style={{ backgroundColor: form.settings?.accentColor || '#1E7AD2' }}
              />
              <div className="p-6">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F8FB] px-2.5 py-0.5 text-[10px] font-bold text-neutral-500">
                  <Sparkles size={10} /> Live Preview Form
                </span>
                <h3 className="mt-2 text-lg font-bold">{form.title}</h3>
                {form.description && <p className="mt-1 text-xs text-neutral-600">{form.description}</p>}

                <div className="mt-5 space-y-3">
                  {form.fields.map((f) => (
                    <div key={f.id} className="space-y-1">
                      <p className="text-xs font-semibold">
                        {f.label}
                        {f.required && <span className="ml-1 text-rose-500">*</span>}
                      </p>
                      <div className="rounded-xl border border-neutral-200 bg-[#FAFBFC] px-3 py-2 text-xs text-neutral-400">
                        {f.type === 'select' || f.type === 'radio'
                          ? (f.options ?? []).join(' / ')
                          : f.placeholder || FIELD_TYPE_LABELS[f.type]}
                      </div>
                    </div>
                  ))}
                  <div
                    style={{ backgroundColor: form.settings?.accentColor || '#1E7AD2' }}
                    className="mt-4 rounded-full py-2.5 text-center text-xs font-bold text-white"
                  >
                    {form.settings?.submitLabel || 'Kirim Data'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ TAB 3: INTEGRASI GOOGLE SHEETS ═══════════════ */}
      {tab === 'sheets' && (
        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          <div className={`space-y-4 rounded-[28px] p-5 sm:p-6 lg:col-span-6 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Settings size={16} className="text-[#1E7AD2]" />
              <h2 className="text-base font-bold">Hubungkan ke Google Sheets</h2>
            </div>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Selain tersimpan di database spreadsheet bawaan SAISFI, setiap responden yang mengisi form bisa otomatis disalin ke Google Sheet pribadi Anda lewat Google Apps Script.
            </p>

            <div>
              <label className="text-xs font-semibold">URL Web App Google Apps Script</label>
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={form.settings?.googleSheetWebhookUrl || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    settings: { ...form.settings, googleSheetWebhookUrl: e.target.value },
                  })
                }
                className={`mt-1.5 w-full rounded-xl px-3.5 py-2.5 font-mono text-xs focus:outline-none ${subSurface}`}
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/10 p-3.5">
              <div>
                <p className="text-xs font-bold">Auto-Sync Tiap Responden Mengisi Form</p>
                <p className={`text-[11px] ${mutedText}`}>
                  Baris baru otomatis dikirim ke Google Sheet secara real-time.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form.settings?.autoSyncSheet)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    settings: { ...form.settings, autoSyncSheet: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#1E7AD2]"
              />
            </label>

            {sheetMsg && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  sheetMsg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {sheetMsg.text}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveFormMeta(form, 'Pengaturan Google Sheets tersimpan.')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E7AD2]"
              >
                <Save size={13} /> Simpan Pengaturan
              </button>
              <button
                type="button"
                disabled={syncingSheet}
                onClick={() => triggerGoogleSheetSync('test')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-bold text-[#111315] hover:brightness-95 disabled:opacity-60"
              >
                {syncingSheet && <Loader2 size={13} className="animate-spin" />}
                Test Koneksi
              </button>
              <button
                type="button"
                disabled={syncingSheet}
                onClick={() => triggerGoogleSheetSync('sync_all')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${subSurface} hover:opacity-80`}
              >
                <RefreshCw size={13} /> Sync Semua ({rows.length} baris)
              </button>
            </div>
          </div>

          {/* Right: Apps Script Guide */}
          <div className={`space-y-3 rounded-[28px] p-5 sm:p-6 lg:col-span-6 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Panduan Cepat (30 Detik)</h3>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE)
                  setCopiedScript(true)
                  setTimeout(() => setCopiedScript(false), 1800)
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-semibold text-white"
              >
                {copiedScript ? <Check size={12} /> : <Copy size={12} />}
                {copiedScript ? 'Kode Disalin' : 'Salin Kode Script'}
              </button>
            </div>
            <ol className={`list-decimal space-y-1.5 pl-4 text-xs leading-relaxed ${mutedText}`}>
              <li>Buka Google Sheet baru, klik menu <strong>Extensions → Apps Script</strong>.</li>
              <li>Hapus isi bawaan lalu tempel kode di bawah ini dan klik <strong>Save</strong>.</li>
              <li>Klik <strong>Deploy → New deployment → Web app</strong>.</li>
              <li>Pada bagian <em>Who has access</em>, pilih <strong>Anyone</strong> lalu klik Deploy.</li>
              <li>Salin URL Web App yang muncul (`https://script.google.com/macros/s/.../exec`) ke kolom di samping.</li>
            </ol>
            <pre className="max-h-64 overflow-auto rounded-2xl bg-[#111315] p-3.5 font-mono text-[10px] leading-relaxed text-zinc-200">
              {GOOGLE_APPS_SCRIPT_TEMPLATE}
            </pre>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
