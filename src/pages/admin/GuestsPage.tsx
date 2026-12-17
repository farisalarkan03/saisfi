import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import AdminLayout from '@/components/AdminLayout'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import {
  downloadGuestTemplate,
  exportGuestsToExcel,
  parseGuestsFile,
  type ParseResult,
  type ParsedGuest,
} from '@/lib/excel'
import { AUTO_COVER_OG_MARKER, generateAndUploadCoverOgImage } from '@/lib/ogCover'
import { normalizePhone } from '@/lib/phone'
import { guestSlug } from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { buildGuestWaMessage, formatGuestListForWa, guestUrl, waLink } from '@/lib/wa'
import type { GuestRow, InvitationRow } from '@/types/db'

type StatusFilter = 'all' | 'unsent' | 'sent' | 'unopened' | 'opened'

async function importGuests(invitationId: string, rows: ParsedGuest[], existingSlugs: Set<string>) {
  const used = new Set(existingSlugs)
  const make = () =>
    rows.map((r) => ({
      invitation_id: invitationId,
      name: r.name,
      phone: r.phone,
      group_name: r.group,
      slug: guestSlug(r.name, used),
    }))

  const CHUNK = 500
  const payload = make()
  for (let i = 0; i < payload.length; i += CHUNK) {
    let chunk = payload.slice(i, i + CHUNK)
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error } = await supabase.from('guests').insert(chunk)
      if (!error) break
      if (error.code === '23505' && attempt < 2) {
        chunk = chunk.map((c) => ({ ...c, slug: guestSlug(c.name, used) }))
        continue
      }
      throw error
    }
  }
}

export default function GuestsPage() {
  const { id } = useParams<{ id: string }>()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [inv, setInv] = useState<InvitationRow | null>(null)
  const [guests, setGuests] = useState<GuestRow[]>([])
  const [stats, setStats] = useState<{ total: number; sent: number; opened: number }>({
    total: 0,
    sent: 0,
    opened: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [groupFilter, setGroupFilter] = useState<string>('all')

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null)
  const [copiedList, setCopiedList] = useState(false)

  const [importPreview, setImportPreview] = useState<ParseResult | null>(null)
  const [importing, setImporting] = useState(false)

  // Modal Bagikan Proyek Daftar Tamu
  const [showShareModal, setShowShareModal] = useState(false)
  const [updatingShare, setUpdatingShare] = useState(false)
  const [copiedShareLink, setCopiedShareLink] = useState(false)

  // Modal tambah / edit tamu
  const [editingGuest, setEditingGuest] = useState<GuestRow | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formGroup, setFormGroup] = useState('')
  const [savingGuest, setSavingGuest] = useState(false)

  async function loadAll() {
    if (!id) return
    setLoading(true)
    setError(null)
    const [invRes, guestsRes, statsRes] = await Promise.all([
      supabase.from('invitations').select('*').eq('id', id).single(),
      supabase.from('guests').select('*').eq('invitation_id', id).order('created_at', { ascending: true }).limit(2000),
      supabase.rpc('get_guest_stats', { p_invitation_id: id }),
    ])

    if (invRes.error || !invRes.data) {
      setError(invRes.error?.message || 'Undangan tidak ditemukan')
      setLoading(false)
      return
    }
    setInv(invRes.data as InvitationRow)

    if (guestsRes.error) {
      setError(guestsRes.error.message)
    } else {
      setGuests((guestsRes.data ?? []) as GuestRow[])
    }

    if (!statsRes.error && statsRes.data) {
      const row = Array.isArray(statsRes.data) ? statsRes.data[0] : statsRes.data
      setStats({
        total: Number(row?.total ?? 0),
        sent: Number(row?.sent ?? 0),
        opened: Number(row?.opened ?? 0),
      })
    }
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
  }, [id])

  // Otomatis upgrade OG Image lama/kosong ke tangkapan cover Canvas 2D saat membuka halaman daftar tamu
  useEffect(() => {
    if (!inv) return
    const currentOg = inv.meta?.ogImage ?? ''
    if (currentOg.includes(AUTO_COVER_OG_MARKER)) return
    let cancelled = false
    generateAndUploadCoverOgImage({
      templateId: inv.template_id,
      theme: inv.theme,
      sections: inv.sections,
      title: inv.title,
      previousOgImage: currentOg,
    })
      .then(async (url) => {
        if (cancelled) return
        const nextMeta = { ...(inv.meta ?? { ogTitle: '', ogDescription: '', ogImage: '' }), ogImage: url }
        const { error } = await supabase.from('invitations').update({ meta: nextMeta }).eq('id', inv.id)
        if (!error && !cancelled) {
          setInv((prev) => (prev && prev.id === inv.id ? { ...prev, meta: nextMeta } : prev))
        }
      })
      .catch((err) => console.warn('[ogCover] guests auto-upgrade failed:', err))
    return () => {
      cancelled = true
    }
  }, [inv?.id])

  useEffect(() => {
    setStats({
      total: guests.length,
      sent: guests.filter((g) => Boolean(g.wa_sent_at)).length,
      opened: guests.filter((g) => Boolean(g.opened_at)).length,
    })
  }, [guests])

  const groups = useMemo(() => {
    const s = new Set<string>()
    guests.forEach((g) => {
      if (g.group_name) s.add(g.group_name)
    })
    return Array.from(s).sort()
  }, [guests])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return guests.filter((g) => {
      if (q && !g.name.toLowerCase().includes(q) && !(g.phone ?? '').includes(q)) return false
      if (groupFilter !== 'all' && (g.group_name ?? '') !== groupFilter) return false
      if (statusFilter === 'unsent' && g.wa_sent_at) return false
      if (statusFilter === 'sent' && !g.wa_sent_at) return false
      if (statusFilter === 'unopened' && g.opened_at) return false
      if (statusFilter === 'opened' && !g.opened_at) return false
      return true
    })
  }, [guests, search, groupFilter, statusFilter])

  const nextUnsent = useMemo(() => guests.find((g) => g.phone && !g.wa_sent_at), [guests])

  async function sendTo(g: GuestRow) {
    if (!g.phone || !inv) return
    const text = buildGuestWaMessage(inv.wa_message_template, inv.slug, inv.title, g)
    window.open(waLink(g.phone, text), '_blank', 'noopener')

    const now = new Date().toISOString()
    const { error: err } = await supabase.from('guests').update({ wa_sent_at: now }).eq('id', g.id)
    if (!err) {
      setGuests((gs) => gs.map((x) => (x.id === g.id ? { ...x, wa_sent_at: now } : x)))
    }
  }

  function sendNext() {
    if (nextUnsent) sendTo(nextUnsent)
  }

  async function copyLink(g: GuestRow) {
    if (!inv) return
    try {
      await navigator.clipboard.writeText(guestUrl(inv.slug, g.slug))
      setCopiedId(g.id)
      setTimeout(() => setCopiedId(null), 1600)
    } catch {
      // abaikan
    }
  }

  async function copyWaMessage(g: GuestRow) {
    if (!inv) return
    try {
      const text = buildGuestWaMessage(inv.wa_message_template, inv.slug, inv.title, g)
      await navigator.clipboard.writeText(text)
      setCopiedMsgId(g.id)
      setTimeout(() => setCopiedMsgId(null), 1600)
    } catch {
      // abaikan
    }
  }

  async function copyFilteredListToWa() {
    if (!inv || filtered.length === 0) return
    try {
      const text = formatGuestListForWa(inv.slug, inv.title, filtered)
      await navigator.clipboard.writeText(text)
      setCopiedList(true)
      setTimeout(() => setCopiedList(false), 2000)
    } catch {
      // abaikan
    }
  }

  async function setShareToken(token: string | null) {
    if (!inv) return
    setUpdatingShare(true)
    setError(null)
    const { error: err } = await supabase
      .from('invitations')
      .update({ share_token: token })
      .eq('id', inv.id)
    setUpdatingShare(false)
    if (err) {
      setError(err.message)
      return
    }
    setInv({ ...inv, share_token: token })
  }

  const shareUrl = inv?.share_token ? publicUrl(`/share/${inv.share_token}`) : ''

  async function copyShareUrl() {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedShareLink(true)
      setTimeout(() => setCopiedShareLink(false), 1800)
    } catch {
      // abaikan
    }
  }

  async function handleFileSelect(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      const parsed = await parseGuestsFile(file)
      setImportPreview(parsed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file Excel')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function confirmImport() {
    if (!id || !importPreview || importPreview.valid.length === 0) return
    setImporting(true)
    setError(null)
    try {
      await importGuests(id, importPreview.valid, new Set(guests.map((g) => g.slug)))
      setImportPreview(null)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor tamu')
    } finally {
      setImporting(false)
    }
  }

  function openAddModal() {
    setEditingGuest(null)
    setFormName('')
    setFormPhone('')
    setFormGroup('')
    setShowAddModal(true)
  }

  function openEditModal(g: GuestRow) {
    setEditingGuest(g)
    setFormName(g.name)
    setFormPhone(g.phone ?? '')
    setFormGroup(g.group_name ?? '')
    setShowAddModal(true)
  }

  async function handleSaveGuest(e: FormEvent) {
    e.preventDefault()
    if (!id) return
    const cleanName = formName.trim()
    if (!cleanName) return setError('Nama tamu wajib diisi')

    const cleanPhone = formPhone.trim() ? normalizePhone(formPhone) : null
    if (formPhone.trim() && !cleanPhone) {
      return setError('Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +62812...)')
    }

    setSavingGuest(true)
    setError(null)
    try {
      if (editingGuest) {
        const { data, error: err } = await supabase
          .from('guests')
          .update({
            name: cleanName,
            phone: cleanPhone,
            group_name: formGroup.trim() || null,
          })
          .eq('id', editingGuest.id)
          .select('*')
          .single()
        if (err) throw err
        setGuests((gs) => gs.map((x) => (x.id === editingGuest.id ? (data as GuestRow) : x)))
      } else {
        const used = new Set(guests.map((g) => g.slug))
        let inserted: GuestRow | null = null
        for (let attempt = 0; attempt < 3; attempt++) {
          const { data, error: err } = await supabase
            .from('guests')
            .insert({
              invitation_id: id,
              name: cleanName,
              phone: cleanPhone,
              group_name: formGroup.trim() || null,
              slug: guestSlug(cleanName, used),
            })
            .select('*')
            .single()
          if (!err && data) {
            inserted = data as GuestRow
            break
          }
          if (err?.code === '23505' && attempt < 2) continue
          if (err) throw err
        }
        if (inserted) setGuests((gs) => [...gs, inserted])
      }
      setShowAddModal(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data tamu')
    } finally {
      setSavingGuest(false)
    }
  }

  async function deleteGuest(g: GuestRow) {
    if (!window.confirm(`Hapus tamu "${g.name}"?`)) return
    const { error: err } = await supabase.from('guests').delete().eq('id', g.id)
    if (err) return setError(err.message)
    setGuests((gs) => gs.filter((x) => x.id !== g.id))
  }

  async function deleteAllGuests() {
    if (!id || guests.length === 0) return
    if (!window.confirm(`Hapus SEMUA (${guests.length}) data tamu pada undangan ini? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }
    const { error: err } = await supabase.from('guests').delete().eq('invitation_id', id)
    if (err) return setError(err.message)
    setGuests([])
  }

  if (loading) {
    return (
      <AdminLayout title="Daftar Tamu">
        <p className="py-12 text-center text-sm text-neutral-500">Memuat data tamu…</p>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout
      title={inv ? `Tamu — ${inv.title}` : 'Daftar Tamu'}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to={getAppRoutes().invitations}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ArrowLeft size={14} /> Daftar
          </Link>
          {id && (
            <Link
              to={`/admin/invitations/${id}/builder`}
              className="inline-flex items-center gap-1 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
            >
              Builder
            </Link>
          )}
        </div>
      }
    >
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

      {inv && !inv.is_published && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <AlertTriangle size={15} className="shrink-0" />
          Undangan masih berstatus Draft. Publikasikan di Builder sebelum mengirim link ke tamu.
        </div>
      )}

      {/* Statistik */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-neutral-500">Total Tamu</p>
          <p className="mt-1 text-2xl font-bold text-neutral-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-neutral-500">Terkirim WA</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{stats.sent}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-neutral-500">Sudah Dibuka</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{stats.opened}</p>
        </div>
      </div>

      {/* Aksi Utama */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!nextUnsent}
            onClick={sendNext}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send size={15} />
            {nextUnsent ? `Kirim Berikutnya (${nextUnsent.name})` : 'Semua Nomor Sudah Dikirim'}
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Share2 size={14} />
            Bagikan ke Pengirim Lain
            {inv?.share_token && (
              <span className="h-2 w-2 rounded-full bg-emerald-500" title="Link aktif" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] px-3 py-2 text-xs font-medium text-white hover:bg-emerald-600"
          >
            <Plus size={14} /> Tambah Tamu
          </button>

          {inv && filtered.length > 0 && (
            <button
              type="button"
              onClick={copyFilteredListToWa}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
              title="Salin seluruh daftar tamu yang tampil saat ini untuk langsung ditempel ke WA"
            >
              {copiedList ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copiedList ? 'Daftar Disalin!' : `Salin Daftar WA (${filtered.length})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => void downloadGuestTemplate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
          >
            <FileSpreadsheet size={14} /> Template Excel
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
          >
            <Upload size={14} /> Upload Excel
          </button>

          {inv && guests.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => void exportGuestsToExcel(guests, inv.slug)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
              >
                <Download size={14} /> Ekspor Excel
              </button>
              <button
                type="button"
                onClick={deleteAllGuests}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 size={14} /> Hapus Semua
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau nomor WA…"
            className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-3 pl-8 text-xs focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="unsent">Belum Dikirim</option>
          <option value="sent">Sudah Dikirim</option>
          <option value="unopened">Belum Dibuka</option>
          <option value="opened">Sudah Dibuka</option>
        </select>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
        >
          <option value="all">Semua Grup</option>
          {groups.map((grp) => (
            <option key={grp} value={grp}>
              {grp}
            </option>
          ))}
        </select>
      </div>

      {/* Tabel Tamu */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-xs text-neutral-500">
            {guests.length === 0
              ? 'Belum ada tamu. Tambahkan manual atau upload file Excel.'
              : 'Tidak ada tamu yang cocok dengan filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-[#F6F8FB] text-[11px] uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">No WA</th>
                  <th className="px-4 py-3">Grup</th>
                  <th className="px-4 py-3">Kirim WA</th>
                  <th className="px-4 py-3">Dibuka</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F6F8FB]/70">
                    <td className="px-4 py-3 font-medium text-neutral-900">{g.name}</td>
                    <td className="px-4 py-3 font-mono text-neutral-600">{g.phone || '—'}</td>
                    <td className="px-4 py-3 text-neutral-600">{g.group_name || '—'}</td>
                    <td className="px-4 py-3">
                      {g.wa_sent_at ? (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          Terkirim
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-500">
                          Belum
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {g.opened_at ? (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                          Dibuka ({g.open_count}×)
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-500">
                          Belum
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={!g.phone}
                          onClick={() => sendTo(g)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                          title={g.phone ? 'Kirim via WhatsApp' : 'Nomor WA kosong'}
                        >
                          <Send size={11} /> Kirim WA
                        </button>
                        <button
                          type="button"
                          onClick={() => copyWaMessage(g)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-[#F6F8FB]"
                          title="Salin pesan WA lengkap siap tempel"
                        >
                          {copiedMsgId === g.id ? <Check size={11} className="text-emerald-600" /> : <MessageSquareText size={11} />}
                          {copiedMsgId === g.id ? 'Disalin' : 'Pesan WA'}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyLink(g)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-[#F6F8FB]"
                          title="Salin link personal"
                        >
                          {copiedId === g.id ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                          {copiedId === g.id ? 'Disalin' : 'Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(g)}
                          className="rounded-md border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100"
                          title="Edit tamu"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGuest(g)}
                          className="rounded-md border border-neutral-200 p-1 text-red-600 hover:bg-red-50"
                          title="Hapus tamu"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Bagikan Proyek Daftar Tamu ke Orang Lain */}
      {showShareModal && inv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 size={18} className="text-emerald-700" />
                <h2 className="text-base font-semibold">Bagikan Daftar ke Pengirim Lain</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-neutral-600">
              Aktifkan link berbagi agar pengantin, keluarga, atau panitia bisa membuka daftar tamu{' '}
              <strong>{inv.title}</strong> tanpa harus login ke akun admin Anda. Mereka bisa menyalin pesan WA atau langsung klik <strong>Kirim WA</strong>.
            </p>

            {inv.share_token ? (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800">Link Berbagi Aktif</span>
                  <button
                    type="button"
                    disabled={updatingShare}
                    onClick={() => setShareToken(null)}
                    className="text-[11px] font-medium text-red-600 hover:underline disabled:opacity-50"
                  >
                    Matikan Link
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-neutral-800"
                  />
                  <button
                    type="button"
                    onClick={copyShareUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
                  >
                    {copiedShareLink ? <Check size={13} /> : <Copy size={13} />}
                    {copiedShareLink ? 'Disalin' : 'Salin'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Halo, ini link daftar tamu undangan *${inv.title}* untuk dibantu kirim ke tamu:\n${shareUrl}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <Send size={12} /> Kirim Link ini via WA
                  </a>
                  <button
                    type="button"
                    disabled={updatingShare}
                    onClick={() => {
                      if (window.confirm('Buat ulang link? Link yang lama tidak akan bisa dipakai lagi.')) {
                        setShareToken(nanoid(24))
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-800"
                  >
                    <RefreshCw size={11} /> Reset Link
                  </button>
                </div>
              </div>
            ) : inv.plan_code === 'free' ? (
              <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-5 text-center">
                <p className="text-xs font-medium text-amber-900">
                  Fitur Link Berbagi (/share) tersedia mulai paket <strong>Silver</strong> ke atas.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-[#F6F8FB] p-5 text-center">
                <p className="text-xs text-neutral-500">Link berbagi belum diaktifkan untuk proyek ini.</p>
                <button
                  type="button"
                  disabled={updatingShare}
                  onClick={() => setShareToken(nanoid(24))}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#111315] px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  <Share2 size={14} />
                  {updatingShare ? 'Mengaktifkan…' : 'Aktifkan Link Berbagi'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Preview Import Excel */}
      {importPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Preview Impor Excel</h2>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
                <p className="text-lg font-bold">{importPreview.valid.length}</p>
                <p>Siap Impor</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
                <p className="text-lg font-bold">{importPreview.warnings.length}</p>
                <p>Peringatan</p>
              </div>
              <div className="rounded-xl bg-red-50 p-3 text-red-800">
                <p className="text-lg font-bold">{importPreview.errors.length}</p>
                <p>Dilewati</p>
              </div>
            </div>

            <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto text-xs">
              {importPreview.errors.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="font-semibold text-red-800">Baris dilewati:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-red-700">
                    {importPreview.errors.map((e, i) => (
                      <li key={i}>
                        Baris {e.row}: {e.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {importPreview.warnings.length > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="font-semibold text-emerald-800">Peringatan (tetap diimpor):</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-emerald-700">
                    {importPreview.warnings.map((w, i) => (
                      <li key={i}>
                        Baris {w.row}: {w.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {importPreview.valid.length > 0 && (
                <div className="rounded-lg border border-neutral-200">
                  <table className="w-full text-left">
                    <thead className="bg-[#F6F8FB] text-[11px] text-neutral-500">
                      <tr>
                        <th className="px-3 py-2">Nama</th>
                        <th className="px-3 py-2">No WA</th>
                        <th className="px-3 py-2">Grup</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {importPreview.valid.slice(0, 50).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5 font-medium">{r.name}</td>
                          <td className="px-3 py-1.5 font-mono text-neutral-600">{r.phone || '—'}</td>
                          <td className="px-3 py-1.5 text-neutral-600">{r.group || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {importPreview.valid.length > 50 && (
                    <p className="border-t border-neutral-100 p-2 text-center text-[11px] text-neutral-500">
                      Menampilkan 50 dari {importPreview.valid.length} baris.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-neutral-100 pt-4">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || importPreview.valid.length === 0}
                onClick={confirmImport}
                className="rounded-lg bg-[#111315] px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {importing ? 'Mengimpor…' : `Impor ${importPreview.valid.length} Tamu`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Tamu */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSaveGuest} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{editingGuest ? 'Edit Tamu' : 'Tambah Tamu'}</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-neutral-700">Nama Tamu</span>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Budi Santoso"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-neutral-700">Nomor WhatsApp (opsional)</span>
              <input
                type="text"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-neutral-700">Grup (opsional)</span>
              <input
                type="text"
                value={formGroup}
                onChange={(e) => setFormGroup(e.target.value)}
                placeholder="Keluarga / Teman Kantor"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingGuest}
                className="rounded-lg bg-[#111315] px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {savingGuest ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}
