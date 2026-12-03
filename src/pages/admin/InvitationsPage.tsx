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

    const entries = await Promise.all(
      list.map(async (inv) => {
        const { data: st } = await supabase.rpc('get_guest_stats', { p_invitation_id: inv.id })
        const row = Array.isArray(st) ? st[0] : st
        return [
          inv.id,
          {
            total: Number(row?.total ?? 0),
            sent: Number(row?.sent ?? 0),
            opened: Number(row?.opened ?? 0),
          },
        ] as const
      }),
    )
    setStats(Object.fromEntries(entries))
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
          to="/admin/invitations/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-600"
        >
          <Plus size={14} /> Buat Undangan
        </Link>
      }
    >
      {/* Greeting Header ala Finexy */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          {getGreeting()}, {firstName}
        </h1>
        <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
          Kelola desain undangan pernikahan digital, daftar tamu, dan statistik sebaran Anda.
        </p>
      </div>

      {/* Ringkasan KPI Bento (Finexy style) */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[24px] bg-gradient-to-br from-[#059669] to-[#10B981] p-5 text-white shadow-md shadow-emerald-500/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/90">Total Undangan</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
              <Heart size={15} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">{items.length}</p>
          <p className="mt-1.5 inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-medium">
            {publishedCount} dipublikasikan
          </p>
        </div>

        <div className="rounded-[24px] border border-black/[0.04] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Total Tamu</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700">
              <Users size={15} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-neutral-900 tabular-nums">{totalGuests}</p>
          <p className="mt-1.5 text-[11px] text-neutral-500">Terdaftar di semua acara</p>
        </div>

        <div className="rounded-[24px] border border-black/[0.04] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">WA Terkirim</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700">
              <Send size={15} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-neutral-900 tabular-nums">{totalSent}</p>
          <p className="mt-1.5 text-[11px] text-emerald-600 font-medium">Siap pantau status baca</p>
        </div>

        <div className="rounded-[24px] border border-black/[0.04] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Undangan Dibuka</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F8FB] text-neutral-700">
              <Eye size={15} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-neutral-900 tabular-nums">{totalOpened}</p>
          <p className="mt-1.5 text-[11px] text-neutral-500">Tamu sudah membuka link</p>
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
            to="/admin/invitations/new"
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
                    to={`/admin/invitations/${inv.id}/builder`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
                  >
                    <Pencil size={13} /> Builder
                  </Link>
                  <Link
                    to={`/admin/invitations/${inv.id}/guests`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F6F8FB] px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-200"
                  >
                    <Users size={13} /> Tamu
                  </Link>
                  <Link
                    to={`/admin/invitations/${inv.id}/checkin`}
                    className="rounded-full bg-[#F6F8FB] p-2 text-neutral-700 hover:bg-neutral-200"
                    title="QR Code Check-in Tamu"
                  >
                    <QrCode size={14} />
                  </Link>
                  {inv.is_published && (
                    <a
                      href={`/${inv.slug}`}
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
