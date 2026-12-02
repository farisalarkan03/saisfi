import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Globe,
  Heart,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Mail,
} from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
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

type ProviderFilter = 'all' | 'google' | 'email'

export default function SuperAdminPage() {
  const [stats, setStats] = useState<SuperAdminStats | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all')

  async function loadData() {
    setLoading(true)
    setError(null)
    const [statsRes, custRes] = await Promise.all([
      supabase.rpc('get_superadmin_stats'),
      supabase.rpc('get_all_customers', { p_limit: 200, p_offset: 0 }),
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
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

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
          Panel <strong>Super Admin SAISFI</strong> — memantau seluruh member/customer yang mendaftar melalui Google maupun Email.
        </span>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Memuat data member…</p>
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

          {/* Filter & Search */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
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

          {/* Tabel Customer */}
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
                      <th className="px-4 py-3">Paket</th>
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
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium uppercase text-amber-800">
                            {c.plan}
                          </span>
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
    </AdminLayout>
  )
}
