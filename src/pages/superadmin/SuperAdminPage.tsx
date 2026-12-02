import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Crown,
  Globe,
  Heart,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import { formatRupiah, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

interface SuperAdminStats {
  total_customers: number
  total_invitations: number
  total_guests: number
  published_inv: number
  google_customers: number
}

interface CustomerRow {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  plan: string
  joined_at: string
  provider: string
  invitation_count: number
  guest_count: number
  last_updated: string
}

interface AdminOrderRow {
  id: string
  user_id: string
  customer_email: string | null
  customer_name: string | null
  invitation_id: string | null
  invitation_title: string | null
  invitation_slug: string | null
  plan_code: 'silver' | 'gold' | 'platinum'
  service_mode: 'self_service' | 'done_for_you'
  amount_idr: number
  payment_method: string
  payment_status: 'pending' | 'paid' | 'expired' | 'failed'
  customer_note: string | null
  paid_at: string | null
  created_at: string
}

interface AdminInvitationRow {
  id: string
  slug: string
  title: string
  owner_id: string
  owner_email: string | null
  owner_name: string | null
  plan_code: PlanCode
  is_published: boolean
  created_by_admin: boolean
  updated_at: string
}

type ProviderFilter = 'all' | 'google' | 'email'
type TabKey = 'customers' | 'orders' | 'invitations'

export default function SuperAdminPage() {
  const [tab, setTab] = useState<TabKey>('customers')
  const [stats, setStats] = useState<SuperAdminStats | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [orders, setOrders] = useState<AdminOrderRow[]>([])
  const [invitations, setInvitations] = useState<AdminInvitationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all')

  const [transferInv, setTransferInv] = useState<AdminInvitationRow | null>(null)
  const [targetEmail, setTargetEmail] = useState('')
  const [transferPlan, setTransferPlan] = useState<'silver' | 'gold' | 'platinum'>('gold')
  const [busyId, setBusyId] = useState<string | null>(null)

  async function loadData() {
    setLoading(true)
    setError(null)
    const [statsRes, custRes, ordRes, invRes] = await Promise.all([
      supabase.rpc('get_superadmin_stats'),
      supabase.rpc('get_all_customers', { p_limit: 200, p_offset: 0 }),
      supabase.rpc('get_all_orders', { p_limit: 100, p_offset: 0 }),
      supabase.rpc('get_superadmin_invitations', { p_limit: 100 }),
    ])

    if (statsRes.error) {
      setError(statsRes.error.message)
      setLoading(false)
      return
    }
    if (custRes.error) {
      setError(custRes.error.message)
      setLoading(false)
      return
    }

    const stRow = Array.isArray(statsRes.data) ? statsRes.data[0] : statsRes.data
    setStats(stRow as SuperAdminStats)
    setCustomers((custRes.data ?? []) as CustomerRow[])
    if (!ordRes.error && ordRes.data) setOrders(ordRes.data as AdminOrderRow[])
    if (!invRes.error && invRes.data) setInvitations(invRes.data as AdminInvitationRow[])
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  async function activateOrder(ord: AdminOrderRow) {
    setBusyId(ord.id)
    setError(null)
    setNotice(null)
    const { error: err } = await supabase.rpc('superadmin_activate_invitation_plan', {
      p_invitation_id: ord.invitation_id,
      p_plan_code: ord.plan_code,
      p_order_id: ord.id,
    })
    setBusyId(null)
    if (err) return setError(err.message)
    setNotice(`Paket ${ord.plan_code.toUpperCase()} untuk ${ord.invitation_title || ord.customer_email} berhasil diaktifkan!`)
    await loadData()
  }

  async function changeInvitationPlan(invId: string, planCode: PlanCode) {
    setBusyId(invId)
    setError(null)
    setNotice(null)
    const { error: err } = await supabase.rpc('superadmin_activate_invitation_plan', {
      p_invitation_id: invId,
      p_plan_code: planCode,
      p_order_id: null,
    })
    setBusyId(null)
    if (err) return setError(err.message)
    setInvitations((prev) => prev.map((x) => (x.id === invId ? { ...x, plan_code: planCode } : x)))
    setNotice(`Paket undangan diperbarui ke ${planCode.toUpperCase()}.`)
  }

  async function submitTransfer() {
    if (!transferInv || !targetEmail.trim()) return
    setBusyId(transferInv.id)
    setError(null)
    const { error: err } = await supabase.rpc('superadmin_transfer_invitation', {
      p_invitation_id: transferInv.id,
      p_target_email: targetEmail.trim(),
      p_plan_code: transferPlan,
    })
    setBusyId(null)
    if (err) return setError(err.message)
    setNotice(`Undangan "${transferInv.title}" berhasil diserahkan ke ${targetEmail.trim()} (${transferPlan.toUpperCase()}).`)
    setTransferInv(null)
    setTargetEmail('')
    await loadData()
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers.filter((c) => {
      if (providerFilter === 'google' && c.provider !== 'google') return false
      if (providerFilter === 'email' && c.provider === 'google') return false
      if (
        q &&
        !(c.full_name ?? '').toLowerCase().includes(q) &&
        !(c.email ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [customers, search, providerFilter])

  const pendingOrdersCount = orders.filter((o) => o.payment_status === 'pending').length

  return (
    <AdminLayout
      title="Super Admin"
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/invitations"
            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Undangan Saya
          </Link>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <RefreshCw size={13} /> Segarkan
          </button>
        </div>
      }
    >
      <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
        <ShieldCheck size={16} className="shrink-0 text-amber-700" />
        <span>
          Panel <strong>Super Admin SAISFI</strong> — pantau member Google/Email, aktivasi paket Silver/Gold/Platinum, dan serah-terima layanan Terima Beres.
        </span>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}
      {notice && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">{notice}</p>}

      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat data Super Admin…</p>
      ) : (
        <>
          {/* Statistik Global */}
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Total Customer</span>
                  <Users size={14} />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-neutral-900 tabular-nums">{stats.total_customers}</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Daftar via Google</span>
                  <Globe size={14} />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-blue-600 tabular-nums">{stats.google_customers}</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Total Undangan</span>
                  <Heart size={14} />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-neutral-900 tabular-nums">{stats.total_invitations}</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Dipublikasikan</span>
                  <Globe size={14} />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">{stats.published_inv}</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:col-span-1">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Total Tamu</span>
                  <Mail size={14} />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">{stats.total_guests}</p>
              </div>
            </div>
          )}

          {/* Tab Switcher */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
            <button
              type="button"
              onClick={() => setTab('customers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'customers' ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <Users size={14} /> Member / Customer ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'orders' ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <ShoppingBag size={14} /> Pesanan Paket ({orders.length})
              {pendingOrdersCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] text-white">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('invitations')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'invitations' ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <Crown size={14} /> Semua Undangan &amp; Terima Beres ({invitations.length})
            </button>
          </div>

          {tab === 'customers' && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau email customer…"
                    className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-3 pl-8 text-xs focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                <select
                  value={providerFilter}
                  onChange={(e) => setProviderFilter(e.target.value as ProviderFilter)}
                  className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
                >
                  <option value="all">Semua Metode Daftar</option>
                  <option value="google">Google OAuth</option>
                  <option value="email">Email &amp; Password</option>
                </select>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
                {filtered.length === 0 ? (
                  <p className="p-10 text-center text-xs text-neutral-500">
                    {customers.length === 0 ? 'Belum ada customer yang terdaftar.' : 'Tidak ada customer yang cocok.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase text-neutral-500">
                        <tr>
                          <th className="px-4 py-3">Customer / Member</th>
                          <th className="px-4 py-3">Metode Daftar</th>
                          <th className="px-4 py-3 text-center">Undangan</th>
                          <th className="px-4 py-3 text-center">Tamu</th>
                          <th className="px-4 py-3">Tanggal Daftar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filtered.map((c) => (
                          <tr key={c.id} className="hover:bg-neutral-50/70">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {c.avatar_url ? (
                                  <img
                                    src={c.avatar_url}
                                    alt={c.full_name ?? ''}
                                    className="h-8 w-8 rounded-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-600">
                                    {(c.full_name || c.email || '?').slice(0, 1).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-neutral-900">{c.full_name || 'Tanpa Nama'}</p>
                                  <p className="text-[11px] text-neutral-500">{c.email || '—'}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {c.provider === 'google' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
                                  Google
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                                  Email
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center font-semibold tabular-nums">{c.invitation_count}</td>
                            <td className="px-4 py-3 text-center font-semibold tabular-nums">{c.guest_count}</td>
                            <td className="px-4 py-3 text-neutral-500">
                              {new Date(c.joined_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
              {orders.length === 0 ? (
                <p className="p-10 text-center text-xs text-neutral-500">Belum ada pesanan masuk.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase text-neutral-500">
                      <tr>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Undangan</th>
                        <th className="px-4 py-3">Paket &amp; Layanan</th>
                        <th className="px-4 py-3">Nominal</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-neutral-900">{ord.customer_name || 'Customer'}</p>
                            <p className="text-[11px] text-neutral-500">{ord.customer_email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-neutral-800">{ord.invitation_title || '—'}</p>
                            {ord.invitation_slug && (
                              <p className="font-mono text-[11px] text-neutral-500">/{ord.invitation_slug}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-amber-800">
                              {ord.plan_code}
                            </span>
                            <p className="mt-1 text-[11px] text-neutral-500">
                              {ord.service_mode === 'done_for_you' ? 'Terima Beres Admin' : 'Edit Sendiri'}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums">{formatRupiah(ord.amount_idr)}</td>
                          <td className="px-4 py-3">
                            {ord.payment_status === 'paid' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 size={11} /> Lunas
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                {ord.payment_status}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {ord.payment_status !== 'paid' && (
                              <button
                                type="button"
                                disabled={busyId === ord.id}
                                onClick={() => activateOrder(ord)}
                                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                {busyId === ord.id ? 'Memproses…' : 'Aktifkan Paket'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'invitations' && (
            <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
              {invitations.length === 0 ? (
                <p className="p-10 text-center text-xs text-neutral-500">Belum ada undangan.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase text-neutral-500">
                      <tr>
                        <th className="px-4 py-3">Undangan</th>
                        <th className="px-4 py-3">Pemilik Saat Ini</th>
                        <th className="px-4 py-3">Ubah Paket</th>
                        <th className="px-4 py-3 text-right">Serah Terima (Terima Beres)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {invitations.map((inv) => (
                        <tr key={inv.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-neutral-900">{inv.title}</p>
                            <p className="font-mono text-[11px] text-neutral-500">/{inv.slug}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium">{inv.owner_name || '—'}</p>
                            <p className="text-[11px] text-neutral-500">{inv.owner_email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={inv.plan_code}
                              disabled={busyId === inv.id}
                              onChange={(e) => changeInvitationPlan(inv.id, e.target.value as PlanCode)}
                              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium"
                            >
                              <option value="free">Free (Uji Coba)</option>
                              <option value="silver">Silver (50k)</option>
                              <option value="gold">Gold (100k)</option>
                              <option value="platinum">Platinum (150k)</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setTransferInv(inv)
                                setTransferPlan(inv.plan_code === 'free' ? 'gold' : inv.plan_code)
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
                            >
                              <Send size={11} /> Serahkan ke Customer
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {transferInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900">
                Serahkan Undangan &ldquo;{transferInv.title}&rdquo;
              </h3>
              <button
                type="button"
                onClick={() => setTransferInv(null)}
                className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
              >
                <X size={16} />
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Pindahkan kepemilikan undangan ini ke akun customer (layanan Terima Beres Dibuatin Admin).
            </p>
            <div className="mt-4 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-700">Email Akun Google/SAISFI Customer</span>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="emailcustomer@gmail.com"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-700">Aktifkan Sekaligus Paket</span>
                <select
                  value={transferPlan}
                  onChange={(e) => setTransferPlan(e.target.value as 'silver' | 'gold' | 'platinum')}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                >
                  <option value="silver">Silver (Rp 50.000)</option>
                  <option value="gold">Gold (Rp 100.000)</option>
                  <option value="platinum">Platinum (Rp 150.000)</option>
                </select>
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferInv(null)}
                className="rounded-lg border border-neutral-200 px-3.5 py-2 text-xs font-medium text-neutral-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!targetEmail.trim() || busyId === transferInv.id}
                onClick={submitTransfer}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                Serahkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
