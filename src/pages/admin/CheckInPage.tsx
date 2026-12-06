import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  Search,
  UserCheck,
  Users,
} from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getAppRoutes } from '@/lib/domains'
import { getPlan } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import type { GuestRow, InvitationRow } from '@/types/db'

export default function CheckInPage() {
  const { id } = useParams<{ id: string }>()
  const [inv, setInv] = useState<InvitationRow | null>(null)
  const [guests, setGuests] = useState<GuestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [pax, setPax] = useState(1)

  const [scanning, setScanning] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)

  async function load() {
    if (!id) return
    setLoading(true)
    const [invRes, gRes] = await Promise.all([
      supabase.from('invitations').select('*').eq('id', id).single(),
      supabase.from('guests').select('*').eq('invitation_id', id).order('name').limit(2000),
    ])
    if (invRes.data) setInv(invRes.data as InvitationRow)
    if (gRes.data) setGuests(gRes.data as GuestRow[])
    setLoading(false)
  }

  useEffect(() => {
    load()
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => undefined)
      }
    }
  }, [id])

  async function handleQrSuccess(token: string) {
    if (!id) return
    setFeedback(null)
    const { data, error } = await supabase.rpc('checkin_guest_by_qr', {
      p_invitation_id: id,
      p_qr_token: token.trim(),
      p_pax: pax,
    })
    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }
    const row = data as { id: string; name: string; checked_in_at: string; checked_in_pax: number }
    setGuests((prev) =>
      prev.map((g) =>
        g.id === row.id
          ? { ...g, checked_in_at: row.checked_in_at, checked_in_pax: row.checked_in_pax }
          : g,
      ),
    )
    setFeedback({ type: 'ok', text: `Check-in berhasil: ${row.name} (${row.checked_in_pax} orang)` })
  }

  async function toggleScanner() {
    if (scanning) {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop().catch(() => undefined)
      }
      setScanning(false)
      return
    }
    setFeedback(null)
    setScanning(true)
    setTimeout(async () => {
      try {
        const scanner = new Html5Qrcode('qr-reader-box')
        scannerRef.current = scanner
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decoded) => {
            handleQrSuccess(decoded)
          },
          () => undefined,
        )
      } catch (err) {
        setScanning(false)
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal mengakses kamera perangkat',
        })
      }
    }, 100)
  }

  async function manualCheckIn(guest: GuestRow) {
    setFeedback(null)
    const { data, error } = await supabase.rpc('manual_checkin_guest', {
      p_guest_id: guest.id,
      p_pax: pax,
    })
    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }
    const row = data as { id: string; name: string; checked_in_at: string; checked_in_pax: number }
    setGuests((prev) =>
      prev.map((g) =>
        g.id === row.id
          ? { ...g, checked_in_at: row.checked_in_at, checked_in_pax: row.checked_in_pax }
          : g,
      ),
    )
    setFeedback({ type: 'ok', text: `Check-in manual: ${row.name} (${row.checked_in_pax} orang)` })
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return guests
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.group_name ?? '').toLowerCase().includes(q) ||
        (g.qr_token ?? '').toLowerCase().includes(q),
    )
  }, [guests, search])

  const checkedInCount = guests.filter((g) => Boolean(g.checked_in_at)).length
  const totalPax = guests.reduce((acc, g) => acc + (g.checked_in_pax ?? 0), 0)
  const unlocked = getPlan(inv?.plan_code).qrCheckin

  return (
    <AdminLayout
      title={inv ? `Check-in QR · ${inv.title}` : 'Check-in QR Tamu'}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to={getAppRoutes().invitationBuilder(id ?? '')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ArrowLeft size={14} /> Builder
          </Link>
          <Link
            to={getAppRoutes().invitationGuests(id ?? '')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <Users size={14} /> Daftar Tamu
          </Link>
        </div>
      }
    >
      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat data check-in…</p>
      ) : (
        <div className="space-y-5">
          {!unlocked && (
            <PlanLockBanner required="platinum" featureName="QR Code Check-in Tamu & Scanner Kamera" />
          )}

          {/* Statistik Hadir */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
              <p className="text-xs text-neutral-500">Total Undangan</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{guests.length}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
              <p className="text-xs text-neutral-500">Sudah Check-in</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{checkedInCount}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
              <p className="text-xs text-neutral-500">Total Tamu Hadir</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{totalPax} org</p>
            </div>
          </div>

          {/* Scanner Kamera */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                  <QrCode size={16} /> Scanner Kamera QR Tamu
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Arahkan kamera ke E-Pass QR yang ditunjukkan tamu di meja penerima tamu.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-neutral-600">
                  Jumlah Tamu:
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={pax}
                    onChange={(e) => setPax(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-14 rounded-lg border border-neutral-300 px-2 py-1 text-center text-xs"
                  />
                </label>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={toggleScanner}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-45 ${
                    scanning ? 'bg-red-600 hover:bg-red-700' : 'bg-[#111315] hover:bg-emerald-600'
                  }`}
                >
                  {scanning ? <CameraOff size={14} /> : <Camera size={14} />}
                  {scanning ? 'Matikan Kamera' : 'Buka Kamera Scanner'}
                </button>
              </div>
            </div>

            {scanning && (
              <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-black/5 p-3">
                <div id="qr-reader-box" className="mx-auto max-w-sm" />
              </div>
            )}

            {feedback && (
              <div
                className={`mt-4 rounded-xl px-4 py-2.5 text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          {/* Daftar Tamu & Check-in Manual */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-neutral-900">Check-in Manual / Buku Hadir</h2>
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama tamu atau kode QR…"
                  className="w-full rounded-lg border border-neutral-300 py-1.5 pr-3 pl-8 text-xs focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-neutral-100">
              {filtered.map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-neutral-900">{g.name}</p>
                    <p className="text-[11px] text-neutral-500">
                      {g.group_name ? `${g.group_name} · ` : ''}
                      QR: <span className="font-mono">{g.qr_token ?? '—'}</span>
                    </p>
                  </div>
                  {g.checked_in_at ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 size={12} /> Hadir ({g.checked_in_pax ?? 1} org)
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => manualCheckIn(g)}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-[#F6F8FB] disabled:opacity-40"
                    >
                      <UserCheck size={12} /> Check-in
                    </button>
                  )}
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="py-6 text-center text-xs text-neutral-400">Tidak ada tamu yang cocok.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
