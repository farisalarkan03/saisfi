import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  Copy,
  Heart,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { buildGuestWaMessage, formatGuestListForWa, guestUrl, waLink } from '@/lib/wa'
import type { GuestRow } from '@/types/db'

interface SharedPayload {
  id: string
  slug: string
  title: string
  wa_message_template: string
  is_published: boolean
  guests: GuestRow[]
}

type StatusFilter = 'all' | 'unsent' | 'sent' | 'unopened' | 'opened'

export default function SharedGuestsPage() {
  const { shareToken } = useParams<{ shareToken: string }>()
  const [data, setData] = useState<SharedPayload | null | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [groupFilter, setGroupFilter] = useState<string>('all')

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null)
  const [copiedList, setCopiedList] = useState(false)

  async function loadShared() {
    if (!shareToken) return
    setData(undefined)
    const { data: res, error } = await supabase.rpc('get_shared_guests', {
      p_share_token: shareToken,
    })
    if (error || !res) {
      setData(null)
      return
    }
    setData(res as SharedPayload)
  }

  useEffect(() => {
    loadShared()
  }, [shareToken])

  const guests = data?.guests ?? []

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
    if (!g.phone || !data || !shareToken) return
    const text = buildGuestWaMessage(data.wa_message_template, data.slug, data.title, g)
    window.open(waLink(g.phone, text), '_blank', 'noopener')

    const { data: sentAt, error } = await supabase.rpc('mark_shared_guest_sent', {
      p_share_token: shareToken,
      p_guest_id: g.id,
    })
    if (!error && sentAt) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              guests: prev.guests.map((x) =>
                x.id === g.id ? { ...x, wa_sent_at: String(sentAt) } : x,
              ),
            }
          : prev,
      )
    }
  }

  async function copyLink(g: GuestRow) {
    if (!data) return
    try {
      await navigator.clipboard.writeText(guestUrl(data.slug, g.slug))
      setCopiedId(g.id)
      setTimeout(() => setCopiedId(null), 1600)
    } catch {
      // abaikan
    }
  }

  async function copyWaMessage(g: GuestRow) {
    if (!data) return
    try {
      const text = buildGuestWaMessage(data.wa_message_template, data.slug, data.title, g)
      await navigator.clipboard.writeText(text)
      setCopiedMsgId(g.id)
      setTimeout(() => setCopiedMsgId(null), 1600)
    } catch {
      // abaikan
    }
  }

  async function copyFilteredList() {
    if (!data || filtered.length === 0) return
    try {
      const text = formatGuestListForWa(data.slug, data.title, filtered)
      await navigator.clipboard.writeText(text)
      setCopiedList(true)
      setTimeout(() => setCopiedList(false), 2000)
    } catch {
      // abaikan
    }
  }

  if (data === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] p-8 text-sm text-neutral-500">
        Memuat daftar tamu…
      </div>
    )
  }

  if (data === null) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FB] px-6 text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-neutral-400 uppercase">Link Tidak Valid</p>
        <h1 className="mt-2 text-xl font-semibold text-neutral-900">Akses Daftar Tamu Tidak Tersedia</h1>
        <p className="mt-2 max-w-sm text-xs text-neutral-500">
          Link berbagi ini tidak ditemukan atau sudah dinonaktifkan oleh admin undangan.
        </p>
      </div>
    )
  }

  const totalCount = guests.length
  const sentCount = guests.filter((g) => Boolean(g.wa_sent_at)).length
  const openedCount = guests.filter((g) => Boolean(g.opened_at)).length

  return (
    <div className="min-h-dvh bg-[#F6F8FB] text-neutral-900">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Heart size={16} className="fill-current" />
            </span>
            <div>
              <h1 className="text-sm font-semibold text-neutral-900">Daftar Tamu — {data.title}</h1>
              <p className="text-[11px] text-neutral-500">Mode Pengirim Undangan (SAISFI)</p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadShared}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <RefreshCw size={13} /> Segarkan
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {!data.is_published && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            <AlertTriangle size={15} className="shrink-0" />
            Undangan masih berstatus Draft. Minta admin untuk mempublikasikan undangan sebelum dikirim ke tamu.
          </div>
        )}

        {/* Statistik */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
            <p className="text-xs text-neutral-500">Total Tamu</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900 tabular-nums">{totalCount}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
            <p className="text-xs text-neutral-500">Terkirim WA</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{sentCount}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
            <p className="text-xs text-neutral-500">Sudah Dibuka</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{openedCount}</p>
          </div>
        </div>

        {/* Tombol Kirim & Salin Daftar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
          <button
            type="button"
            disabled={!nextUnsent}
            onClick={() => nextUnsent && sendTo(nextUnsent)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send size={15} />
            {nextUnsent ? `Kirim Berikutnya (${nextUnsent.name})` : 'Semua Nomor Sudah Dikirim'}
          </button>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={copyFilteredList}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3.5 py-2 text-xs font-medium text-neutral-700 hover:bg-[#F6F8FB]"
            >
              {copiedList ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copiedList ? 'Daftar Disalin!' : `Salin Daftar WA (${filtered.length})`}
            </button>
          )}
        </div>

        {/* Filter & Search */}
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
            <p className="p-10 text-center text-xs text-neutral-500">Tidak ada tamu yang cocok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 bg-[#F6F8FB] text-[11px] uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">No WA</th>
                    <th className="px-4 py-3">Grup</th>
                    <th className="px-4 py-3">Status</th>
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
                        <div className="flex flex-wrap gap-1">
                          {g.wa_sent_at ? (
                            <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              Terkirim
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-500">
                              Belum dikirim
                            </span>
                          )}
                          {g.opened_at && (
                            <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                              Dibuka ({g.open_count}×)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={!g.phone}
                            onClick={() => sendTo(g)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Send size={11} /> Kirim WA
                          </button>
                          <button
                            type="button"
                            onClick={() => copyWaMessage(g)}
                            className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-[#F6F8FB]"
                          >
                            {copiedMsgId === g.id ? (
                              <Check size={11} className="text-emerald-600" />
                            ) : (
                              <MessageSquareText size={11} />
                            )}
                            {copiedMsgId === g.id ? 'Disalin' : 'Pesan WA'}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyLink(g)}
                            className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-[#F6F8FB]"
                          >
                            {copiedId === g.id ? (
                              <Check size={11} className="text-emerald-600" />
                            ) : (
                              <Copy size={11} />
                            )}
                            {copiedId === g.id ? 'Disalin' : 'Link'}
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
      </main>
    </div>
  )
}
