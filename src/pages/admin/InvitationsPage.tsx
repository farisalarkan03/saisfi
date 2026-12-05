import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Crown,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  Pencil,
  Plus,
  QrCode,
  Send,
  Trash2,
  Users,
} from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import UpgradePlanModal from '@/components/UpgradePlanModal'
import { useProfile } from '@/hooks/useProfile'
import { getAppRoutes, publicUrl } from '@/lib/domains'
import { getPlan } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import type { InvitationRow } from '@/types/db'

interface GuestStats {
  total: number
  sent: number
  opened: number
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export default function InvitationsPage() {
  const { profile } = useProfile()
  const [items, setItems] = useState<InvitationRow[]>([])
  const [stats, setStats] = useState<Record<string, GuestStats>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [upgradeInv, setUpgradeInv] = useState<InvitationRow | null>(null)

  async function load() {
    setLoading(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    // Tampilkan undangan milik akun yang sedang login di "Undangan Saya"
    const query = supabase
      .from('invitations')
      .select('*')
      .order('updated_at', { ascending: false })

    const { data, error: err } = user ? await query.eq('owner_id', user.id) : await query

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }
    const list = (data ?? []) as InvitationRow[]
    setItems(list)
    setLoading(false)

    if (list.length === 0) {
      setStats({})
      return
    }

    const ids = list.map((inv) => inv.id)
    const { data: batchData, error: batchErr } = await supabase.rpc('get_guest_stats_batch', {
      p_invitation_ids: ids,
    })

    if (!batchErr && Array.isArray(batchData)) {
      const nextStats: Record<string, GuestStats> = {}
      for (const row of batchData as { invitation_id: string; total: number; sent: number; opened: number }[]) {
        nextStats[row.invitation_id] = {
          total: Number(row.total ?? 0),
          sent: Number(row.sent ?? 0),
          opened: Number(row.opened ?? 0),
        }
      }
      setStats(nextStats)
      return
    }

    // Fallback single batched query jika migrasi 0018 belum dijalankan
    const { data: guestRows } = await supabase
      .from('guests')
      .select('invitation_id, wa_sent_at, opened_at')
      .in('invitation_id', ids)

    const fallbackStats: Record<string, GuestStats> = {}
    for (const g of (guestRows ?? []) as { invitation_id: string; wa_sent_at: string | null; opened_at: string | null }[]) {
      const cur = fallbackStats[g.invitation_id] ?? { total: 0, sent: 0, opened: 0 }
      cur.total += 1
      if (g.wa_sent_at) cur.sent += 1
      if (g.opened_at) cur.opened += 1
      fallbackStats[g.invitation_id] = cur
    }
    setStats(fallbackStats)
  }

  useEffect(() => {
    load()
  }, [])

  async function togglePublish(inv: InvitationRow) {
    if (!inv.is_published && inv.plan_code === 'free') {
      setUpgradeInv(inv)
      return
    }
    const next = !inv.is_published
    if (next) {
      const { error: err } = await supabase.rpc('publish_invitation_revision', {
        p_invitation_id: inv.id,
      })
      if (err) return setError(err.message)
    } else {
      const { error: err } = await supabase
        .from('invitations')
        .update({ is_published: false })
        .eq('id', inv.id)
      if (err) return setError(err.message)
    }
    setItems((prev) => prev.map((x) => (x.id === inv.id ? { ...x, is_published: next } : x)))
  }

  async function deleteInvitation(inv: InvitationRow) {
    if (!window.confirm(`Hapus undangan "${inv.title}" beserta seluruh daftar tamunya?`)) return
    const { error: err } = await supabase.from('invitations').delete().eq('id', inv.id)
    if (err) return setError(err.message)
    setItems((prev) => prev.filter((x) => x.id !== inv.id))
  }

  const totalGuests = Object.values(stats).reduce((s, x) => s + x.total, 0)
  const totalSent = Object.values(stats).reduce((s, x) => s + x.sent, 0)
  const totalOpened = Object.values(stats).reduce((s, x) => s + x.opened, 0)
  const publishedCount = items.filter((i) => i.is_published).length
  const firstName = (profile?.full_name || profile?.email || 'Member').split(' ')[0]

  return (
    <AdminLayout
      actions={
        <Link
          to={getAppRoutes().newInvitation}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3.5 py-2 text-xs font-bold text-[#111315] shadow-xs transition hover:brightness-95 sm:px-4"
        >
          <Plus size={14} /> <span className="hidden sm:inline">Buat Undangan</span><span className="sm:hidden">Buat</span>
        </Link>
      }
    >
      {/* Greeting Header ala SuperAdmin */}
      <div className="mb-5">
        <h1 className="truncate text-xl font-bold tracking-tight sm:text-3xl">
          {getGreeting()}, {firstName}
        </h1>
      </div>

      {/* Ringkasan KPI Bento (Finexy style) */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <div className="min-w-0 rounded-[20px] bg-[#D9F95F] p-3.5 text-[#111315] shadow-sm sm:rounded-[24px] sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-semibold text-[#111315]/80 sm:text-xs">Total Undangan</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111315]/10 sm:h-8 sm:w-8">
              <Heart size={14} />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tabular-nums sm:mt-3 sm:text-3xl">{items.length}</p>
          <p className="mt-1.5 inline-flex max-w-full items-center truncate rounded-full bg-[#111315]/10 px-2 py-0.5 text-[10px] font-semibold">
            {publishedCount} publik
          </p>
        </div>

        <div className="min-w-0 rounded-[20px] border border-black/[0.04] bg-white p-3.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] sm:rounded-[24px] sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-medium text-neutral-500 sm:text-xs">Total Tamu</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700 sm:h-8 sm:w-8">
              <Users size={14} />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-neutral-900 tabular-nums sm:mt-3 sm:text-3xl">{totalGuests}</p>
          <p className="mt-1.5 truncate text-[10px] text-neutral-500 sm:text-[11px]">Terdaftar di semua acara</p>
        </div>

        <div className="min-w-0 rounded-[20px] border border-black/[0.04] bg-white p-3.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] sm:rounded-[24px] sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-medium text-neutral-500 sm:text-xs">WA Terkirim</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700 sm:h-8 sm:w-8">
              <Send size={14} />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-neutral-900 tabular-nums sm:mt-3 sm:text-3xl">{totalSent}</p>
          <p className="mt-1.5 truncate text-[10px] font-medium text-emerald-600 sm:text-[11px]">Siap pantau status baca</p>
        </div>

        <div className="min-w-0 rounded-[20px] border border-black/[0.04] bg-white p-3.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] sm:rounded-[24px] sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-medium text-neutral-500 sm:text-xs">Undangan Dibuka</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700 sm:h-8 sm:w-8">
              <Eye size={14} />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-neutral-900 tabular-nums sm:mt-3 sm:text-3xl">{totalOpened}</p>
          <p className="mt-1.5 truncate text-[10px] text-neutral-500 sm:text-[11px]">Tamu sudah membuka link</p>
        </div>
      </div>

      {error && <p className="mb-4 rounded-2xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{error}</p>}

      {loading ? (
        <div className="rounded-[24px] bg-white p-12 text-center text-sm text-neutral-500 shadow-xs">
          Memuat daftar undangan…
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-neutral-300 bg-white p-12 text-center">
          <h2 className="text-base font-bold text-neutral-900">Belum ada undangan</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Mulai buat undangan pernikahan digital pertama Anda secara gratis di Builder.
          </p>
          <Link
            to={getAppRoutes().newInvitation}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600"
          >
            <Plus size={14} /> Buat Undangan Baru
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((inv) => {
            const st = stats[inv.id]
            const plan = getPlan(inv.plan_code)
            return (
              <div
                key={inv.id}
                className="flex flex-col justify-between rounded-[24px] border border-black/[0.04] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-neutral-900">{inv.title}</h2>
                      <p className="mt-0.5 font-mono text-xs text-neutral-500">/{inv.slug}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePublish(inv)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        inv.is_published
                          ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25'
                          : 'bg-[#F6F8FB] text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      <Globe size={11} />
                      {inv.is_published ? 'Publik' : 'Draft'}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <span className="rounded-full bg-[#F6F8FB] px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                      {inv.template_id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUpgradeInv(inv)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 hover:bg-emerald-500/20"
                    >
                      <Crown size={11} /> {plan.name}
                    </button>
                  </div>

                  {st && (
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#F6F8FB] p-3 text-center text-xs">
                      <div>
                        <p className="text-sm font-bold text-neutral-900 tabular-nums">{st.total}</p>
                        <p className="text-[10px] text-neutral-500">Tamu</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-neutral-900 tabular-nums">{st.sent}</p>
                        <p className="text-[10px] text-neutral-500">Terkirim</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-emerald-600 tabular-nums">{st.opened}</p>
                        <p className="text-[10px] text-neutral-500">Dibuka</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                  <Link
                    to={getAppRoutes().invitationBuilder(inv.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
                  >
                    <Pencil size={13} /> Builder
                  </Link>
                  <Link
                    to={getAppRoutes().invitationGuests(inv.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F6F8FB] px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-200"
                  >
                    <Users size={13} /> Tamu
                  </Link>
                  <Link
                    to={getAppRoutes().invitationCheckin(inv.id)}
                    className="rounded-full bg-[#F6F8FB] p-2 text-neutral-700 hover:bg-neutral-200"
                    title="QR Code Check-in Tamu"
                  >
                    <QrCode size={14} />
                  </Link>
                  {inv.is_published && (
                    <a
                      href={publicUrl(`/${inv.slug}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#F6F8FB] p-2 text-neutral-700 hover:bg-neutral-200"
                      title="Buka halaman publik"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteInvitation(inv)}
                    className="rounded-full bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                    title="Hapus undangan"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {upgradeInv && (
        <UpgradePlanModal
          invitationId={upgradeInv.id}
          invitationTitle={upgradeInv.title}
          invitationSlug={upgradeInv.slug}
          currentPlan={upgradeInv.plan_code ?? 'free'}
          onClose={() => setUpgradeInv(null)}
        />
      )}
    </AdminLayout>
  )
}
