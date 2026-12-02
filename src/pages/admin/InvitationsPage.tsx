import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, ExternalLink, Globe, Pencil, Plus, QrCode, Trash2, Users } from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import UpgradePlanModal from '@/components/UpgradePlanModal'
import { getPlan } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import type { InvitationRow } from '@/types/db'

interface GuestStats {
  total: number
  sent: number
  opened: number
}

export default function InvitationsPage() {
  const [items, setItems] = useState<InvitationRow[]>([])
  const [stats, setStats] = useState<Record<string, GuestStats>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [upgradeInv, setUpgradeInv] = useState<InvitationRow | null>(null)

  async function load() {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('invitations')
      .select('*')
      .order('updated_at', { ascending: false })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }
    const list = (data ?? []) as InvitationRow[]
    setItems(list)
    setLoading(false)

    // Ambil ringkasan statistik tamu tiap undangan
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

  return (
    <AdminLayout
      title="Daftar Undangan"
      actions={
        <Link
          to="/admin/invitations/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
        >
          <Plus size={14} /> Buat Undangan
        </Link>
      }
    >
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-xs text-red-700">{error}</p>}

      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat daftar undangan…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center">
          <h2 className="text-base font-semibold text-neutral-800">Belum ada undangan</h2>
          <p className="mt-1 text-xs text-neutral-500">Mulai buat undangan pernikahan digital pertama Anda.</p>
          <Link
            to="/admin/invitations/new"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Plus size={14} /> Buat Undangan Baru
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((inv) => {
            const st = stats[inv.id]
            return (
              <div
                key={inv.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-neutral-900">{inv.title}</h2>
                      <p className="mt-0.5 font-mono text-xs text-neutral-500">/{inv.slug}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePublish(inv)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        inv.is_published
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      <Globe size={11} />
                      {inv.is_published ? 'Publik' : 'Draft'}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <span>Template: {inv.template_id}</span>
                    <button
                      type="button"
                      onClick={() => setUpgradeInv(inv)}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <Crown size={11} /> {getPlan(inv.plan_code).name}
                    </button>
                  </div>

                  {st && (
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-neutral-50 p-2.5 text-center text-xs">
                      <div>
                        <p className="font-semibold text-neutral-900">{st.total}</p>
                        <p className="text-[11px] text-neutral-500">Tamu</p>
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-900">{st.sent}</p>
                        <p className="text-[11px] text-neutral-500">Terkirim</p>
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-900">{st.opened}</p>
                        <p className="text-[11px] text-neutral-500">Dibuka</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                  <Link
                    to={`/admin/invitations/${inv.id}/builder`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
                  >
                    <Pencil size={13} /> Builder
                  </Link>
                  <Link
                    to={`/admin/invitations/${inv.id}/guests`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    <Users size={13} /> Tamu
                  </Link>
                  <Link
                    to={`/admin/invitations/${inv.id}/checkin`}
                    className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100"
                    title="QR Code Check-in Tamu"
                  >
                    <QrCode size={14} />
                  </Link>
                  {inv.is_published && (
                    <a
                      href={`/${inv.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100"
                      title="Buka halaman publik"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteInvitation(inv)}
                    className="rounded-lg border border-neutral-200 p-1.5 text-red-600 hover:bg-red-50"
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
