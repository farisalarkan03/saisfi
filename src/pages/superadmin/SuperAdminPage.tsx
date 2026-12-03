import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronDown,
  Crown,
  Download,
  ExternalLink,
  Filter,
  Globe,
  Heart,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { useProfile } from '@/hooks/useProfile'
import { neutralizeSpreadsheetCell } from '@/lib/safeUrl'
import { PAID_PLAN_LIST, formatRupiah, type PlanCode } from '@/lib/plans'
import { supabase } from '@/lib/supabase'
import { MonthlyStackedChart, type MonthlyMetric } from './SuperAdminCharts'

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

type TabKey = 'overview' | 'orders' | 'invitations' | 'packages' | 'customers' | 'reports'
type OrderFilter = 'all' | 'pending' | 'paid'
type ProviderFilter = 'all' | 'google' | 'email'

const NAV_TABS: { key: TabKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'orders', label: 'Pesanan', icon: ShoppingBag },
  { key: 'invitations', label: 'Undangan', icon: Mail },
  { key: 'packages', label: 'Paket', icon: Crown },
  { key: 'customers', label: 'Customer', icon: Users },
  { key: 'reports', label: 'Laporan', icon: BarChart3 },
]

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export default function SuperAdminPage() {
  const navigate = useNavigate()
  const { profile } = useProfile()

  const { dark, setDark } = useDashboardTheme()
  const [tab, setTab] = useState<TabKey>('overview')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const [stats, setStats] = useState<SuperAdminStats | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [orders, setOrders] = useState<AdminOrderRow[]>([])
  const [invitations, setInvitations] = useState<AdminInvitationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all')
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all')
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([])
  const [monthlyTarget, setMonthlyTarget] = useState(3000000)

  // Modal Serah Terima ("Terima Beres")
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
      supabase.rpc('get_all_orders', { p_limit: 200, p_offset: 0 }),
      supabase.rpc('get_superadmin_invitations', { p_limit: 200 }),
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

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/admin/login', { replace: true })
  }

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

  async function deleteInvitationAsSuperAdmin(inv: AdminInvitationRow) {
    if (!window.confirm(`Hapus permanen undangan "${inv.title}" (/${inv.slug}) milik ${inv.owner_email || 'customer'} beserta seluruh daftar tamunya?`)) {
      return
    }
    setBusyId(inv.id)
    setError(null)
    setNotice(null)
    const { error: err } = await supabase.rpc('superadmin_delete_invitation', {
      p_invitation_id: inv.id,
    })
    setBusyId(null)
    if (err) return setError(err.message)
    setInvitations((prev) => prev.filter((x) => x.id !== inv.id))
    setNotice(`Undangan "${inv.title}" berhasil dihapus.`)
    await loadData()
  }

  async function deleteOrderAsSuperAdmin(ord: AdminOrderRow) {
    if (!window.confirm(`Hapus baris pesanan ${ord.plan_code.toUpperCase()} (${ord.invitation_title || ord.customer_email})?`)) {
      return
    }
    setBusyId(ord.id)
    setError(null)
    const { error: err } = await supabase.rpc('superadmin_delete_order', {
      p_order_id: ord.id,
    })
    setBusyId(null)
    if (err) return setError(err.message)
    setOrders((prev) => prev.filter((x) => x.id !== ord.id))
    setNotice('Pesanan berhasil dihapus.')
  }

  // Derivasi Metrik Bisnis
  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment_status === 'paid')
    const pendingOrders = orders.filter((o) => o.payment_status === 'pending')
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.amount_idr, 0)
    const pendingRevenue = pendingOrders.reduce((sum, o) => sum + o.amount_idr, 0)

    const now = new Date()
    const thisMonthRevenue = paidOrders
      .filter((o) => {
        const d = new Date(o.paid_at || o.created_at)
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      })
      .reduce((sum, o) => sum + o.amount_idr, 0)

    const planCounts: Record<PlanCode, number> = { free: 0, silver: 0, gold: 0, platinum: 0 }
    invitations.forEach((inv) => {
      const k: PlanCode = inv.plan_code ?? 'free'
      planCounts[k] = (planCounts[k] ?? 0) + 1
    })

    // 6 bulan terakhir untuk stacked chart
    const monthly: MonthlyMetric[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const m = d.getMonth()
      const y = d.getFullYear()
      const label = d.toLocaleDateString('id-ID', { month: 'short' })

      const mInv = invitations.filter((inv) => {
        const t = new Date(inv.updated_at)
        return t.getMonth() === m && t.getFullYear() === y
      }).length

      const mPaid = paidOrders.filter((ord) => {
        const t = new Date(ord.paid_at || ord.created_at)
        return t.getMonth() === m && t.getFullYear() === y
      })

      monthly.push({
        label,
        invitations: mInv,
        paidOrders: mPaid.length,
        revenue: mPaid.reduce((s, o) => s + o.amount_idr, 0),
      })
    }

    return {
      paidCount: paidOrders.length,
      pendingCount: pendingOrders.length,
      totalRevenue,
      pendingRevenue,
      thisMonthRevenue,
      planCounts,
      monthly,
    }
  }, [orders, invitations])

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.payment_status !== orderFilter) return false
      if (
        q &&
        !(o.customer_name ?? '').toLowerCase().includes(q) &&
        !(o.customer_email ?? '').toLowerCase().includes(q) &&
        !(o.invitation_title ?? '').toLowerCase().includes(q) &&
        !o.id.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [orders, search, orderFilter])

  const filteredCustomers = useMemo(() => {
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

  const filteredInvitations = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return invitations
    return invitations.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.slug.toLowerCase().includes(q) ||
        (i.owner_email ?? '').toLowerCase().includes(q) ||
        (i.owner_name ?? '').toLowerCase().includes(q),
    )
  }, [invitations, search])

  function exportCsvReport() {
    const csvCell = (val: string | null | undefined) =>
      `"${neutralizeSpreadsheetCell(val || '').replace(/"/g, '""')}"`
    const header = 'Order ID,Customer,Email,Undangan,Paket,Layanan,Nominal,Status,Tanggal\n'
    const rows = orders
      .map((o) =>
        [
          o.id,
          csvCell(o.customer_name),
          csvCell(o.customer_email),
          csvCell(o.invitation_title),
          o.plan_code,
          o.service_mode,
          o.amount_idr,
          o.payment_status,
          new Date(o.created_at).toISOString(),
        ].join(','),
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan-saisfi-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const firstName = (profile?.full_name || profile?.email || 'Admin').split(' ')[0]
  const targetPct = Math.min(100, Math.round((metrics.thisMonthRevenue / Math.max(monthlyTarget, 1)) * 100))

  // Class helpers untuk konsistensi Light & Dark Finexy
  const shellBg = dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F4F5F7] text-[#18181B]'
  const cardBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const pillBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'
  const subSurface = dark ? 'bg-[#111217]' : 'bg-[#F7F7F9]'

  return (
    <div className={`min-h-dvh overflow-x-hidden transition-colors duration-200 ${shellBg}`}>
      <div className="mx-auto max-w-[1440px] px-3 pt-3 pb-24 sm:px-6 sm:py-5 lg:pb-6">
        {/* TOP FLOATING NAVIGATION BAR */}
        <header className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <Link to="/superadmin" onClick={() => setTab('overview')} className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B3D] to-[#E9451E] text-white shadow-sm sm:h-10 sm:w-10">
              <Heart size={16} className="fill-white sm:h-[18px] sm:w-[18px]" />
            </div>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="text-base font-bold tracking-tight sm:text-lg">SAISFI</span>
              <span className="truncate rounded-full bg-[#FF5A2C]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF5A2C]">
                Admin
              </span>
            </div>
          </Link>

          {/* Center Floating Pill Nav (Finexy style) */}
          <nav className={`hidden items-center gap-1 rounded-full p-1.5 lg:flex ${pillBg}`}>
            {NAV_TABS.map((item) => {
              const active = tab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    active
                      ? dark
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'bg-[#18181B] text-white shadow-xs'
                      : `${mutedText} hover:text-[#FF5A2C]`
                  }`}
                >
                  {item.label}
                  {item.key === 'orders' && metrics.pendingCount > 0 && (
                    <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5A2C] px-1 text-[10px] font-bold text-white">
                      {metrics.pendingCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Utility Pill + Profile Pill */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div className={`flex items-center gap-0.5 rounded-full p-1 sm:gap-1 sm:p-1.5 ${pillBg}`}>
              <button
                type="button"
                onClick={loadData}
                title="Segarkan data"
                className={`rounded-full p-2 transition ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderFilter('pending')
                  setTab('orders')
                }}
                title="Pesanan Pending"
                className={`relative rounded-full p-2 transition ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
              >
                <Bell size={15} />
                {metrics.pendingCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF5A2C]" />
                )}
              </button>
              <Link
                to="/admin/invitations"
                title="Kelola Undangan Saya"
                className={`hidden rounded-full p-2 transition sm:inline-flex ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
              >
                <ExternalLink size={15} />
              </Link>
            </div>

            {/* Profile Dropdown Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className={`flex items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 text-left transition ${pillBg}`}
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name ?? 'Admin'}
                    className="h-8 w-8 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#18181B] text-xs font-bold text-white">
                    {firstName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-tight">{profile?.full_name || 'Super Admin'}</p>
                  <p className={`max-w-[135px] truncate text-[10px] ${mutedText}`}>{profile?.email || ''}</p>
                </div>
                <ChevronDown size={14} className={mutedText} />
              </button>

              {profileMenuOpen && (
                <div
                  className={`absolute right-0 z-30 mt-2 w-52 rounded-2xl p-2 shadow-xl ${cardBg}`}
                >
                  <Link
                    to="/admin/invitations"
                    onClick={() => setProfileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                  >
                    <Mail size={14} /> Dashboard Undangan Saya
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                  >
                    <Globe size={14} /> Lihat Landing Page
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDark(!dark)
                      setProfileMenuOpen(false)
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium lg:hidden ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                  >
                    {dark ? <Sun size={14} className="text-[#FF7A52]" /> : <Moon size={14} />}
                    {dark ? 'Mode Terang' : 'Mode Gelap'}
                  </button>
                  <hr className={`my-1.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`} />
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50/80"
                  >
                    <LogOut size={14} /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY: LEFT ICON RAIL + CONTENT */}
        <div className="mt-4 flex gap-5 sm:mt-6">
          {/* Left Floating Icon Rail (Finexy signature) */}
          <aside className="hidden w-14 shrink-0 flex-col items-center justify-between lg:flex">
            <div className="flex flex-col items-center gap-4">
              {/* Theme toggle pill */}
              <div className={`flex flex-col items-center gap-1 rounded-full p-1.5 ${pillBg}`}>
                <button
                  type="button"
                  onClick={() => setDark(false)}
                  title="Mode Terang"
                  className={`rounded-full p-2 transition ${!dark ? 'bg-[#F4F5F7] text-[#FF5A2C]' : 'text-zinc-400 hover:text-white'}`}
                >
                  <Sun size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDark(true)}
                  title="Mode Gelap"
                  className={`rounded-full p-2 transition ${dark ? 'bg-white/15 text-[#FF7A52]' : 'text-neutral-400 hover:text-neutral-700'}`}
                >
                  <Moon size={15} />
                </button>
              </div>

              {/* Main icon navigation pill */}
              <div className={`flex flex-col items-center gap-1.5 rounded-full p-1.5 ${pillBg}`}>
                {NAV_TABS.map((item) => {
                  const Icon = item.icon
                  const active = tab === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={item.label}
                      onClick={() => setTab(item.key)}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                        active
                          ? dark
                            ? 'bg-white text-neutral-900 shadow-sm'
                            : 'bg-[#18181B] text-white shadow-sm'
                          : `${mutedText} hover:bg-black/5`
                      }`}
                    >
                      <Icon size={17} />
                      {item.key === 'orders' && metrics.pendingCount > 0 && !active && (
                        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#FF5A2C]" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Bottom help & logout pill */}
            <div className={`mt-6 flex flex-col items-center gap-1.5 rounded-full p-1.5 ${pillBg}`}>
              <Link
                to="/contoh"
                title="Lihat Demo Template"
                className={`flex h-10 w-10 items-center justify-center rounded-full ${mutedText} hover:text-[#FF5A2C]`}
              >
                <HelpCircle size={17} />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title="Keluar"
                className={`flex h-10 w-10 items-center justify-center rounded-full ${mutedText} hover:text-rose-500`}
              >
                <LogOut size={17} />
              </button>
            </div>
          </aside>

          {/* MAIN WORKSPACE */}
          <main className="min-w-0 flex-1 space-y-5">
            {/* Greeting Row */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight sm:text-3xl">
                  {getGreeting()}, {firstName}
                </h1>
                <p className={`mt-1 text-xs sm:text-sm ${mutedText}`}>
                  Pantau pesanan paket, pertumbuhan customer, dan kelola undangan SAISFI di satu tempat.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/admin/invitations/new"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-neutral-800 sm:w-auto sm:py-2"
                >
                  <Plus size={14} /> Buat Undangan (Terima Beres)
                </Link>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                {notice}
              </div>
            )}

            {loading ? (
              <div className={`rounded-[24px] p-16 text-center text-sm ${cardBg} ${mutedText}`}>
                Memuat dashboard Super Admin…
              </div>
            ) : (
              <>
                {/* ═══════════════════════════════════════════════════
                    TAB 1: OVERVIEW (FINEXY BENTO GRID)
                ═══════════════════════════════════════════════════ */}
                {tab === 'overview' && (
                  <div className="space-y-5">
                    {/* Row 1: Balance/Revenue + 2x2 KPIs + Stacked Chart */}
                    <div className="grid gap-5 xl:grid-cols-[1.08fr_1fr_1.15fr]">
                      {/* Card 1: Total Pendapatan + Distribusi Paket (Finexy "Total Balance" card) */}
                      <div className={`flex flex-col justify-between rounded-[24px] p-5 ${cardBg}`}>
                        <div>
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-medium ${mutedText}`}>Total Pendapatan</span>
                            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${subSurface}`}>
                              🇮🇩 IDR
                            </span>
                          </div>

                          <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">
                            {formatRupiah(metrics.totalRevenue)}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-xs">
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
                              ↑ {metrics.paidCount} lunas
                            </span>
                            <span className={mutedText}>
                              {metrics.pendingCount > 0
                                ? `${metrics.pendingCount} menunggu aktivasi`
                                : 'semua pesanan terproses'}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setTab('invitations')}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#18181B] py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
                            >
                              <ArrowUpRight size={14} /> Serah Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderFilter('pending')
                                setTab('orders')
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition ${subSurface} hover:opacity-80`}
                            >
                              <ArrowDownLeft size={14} /> Cek Order
                            </button>
                          </div>
                        </div>

                        {/* Wallets -> Distribusi 3 Paket */}
                        <div className={`mt-5 rounded-2xl p-3 sm:p-3.5 ${subSurface}`}>
                          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold">Distribusi Paket</span>
                            <span className={`shrink-0 ${mutedText}`}>3 Paket Utama</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                            {PAID_PLAN_LIST.map((p) => (
                              <button
                                key={p.code}
                                type="button"
                                onClick={() => setTab('packages')}
                                className={`min-w-0 rounded-xl p-2 text-left transition hover:scale-[1.02] sm:p-2.5 ${
                                  dark ? 'bg-[#181A20]' : 'bg-white'
                                }`}
                              >
                                <p className="truncate text-[11px] font-bold">{p.name}</p>
                                <p className="mt-1 text-sm font-extrabold tabular-nums">
                                  {metrics.planCounts[p.code]}
                                </p>
                                <p className={`truncate text-[10px] ${mutedText}`}>{p.priceLabel}</p>
                                <span className="mt-1 inline-block text-[10px] font-semibold text-emerald-600">
                                  Active
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Card 2: 2x2 KPI Grid (Signature Orange Card Top-Left!) */}
                      <div className={`grid grid-cols-2 gap-2.5 rounded-[24px] p-3 sm:gap-3.5 sm:p-4 ${cardBg}`}>
                        {/* Orange Hero Card */}
                        <button
                          type="button"
                          onClick={() => setTab('customers')}
                          className="flex min-w-0 flex-col justify-between rounded-[20px] bg-gradient-to-br from-[#FF6B3D] to-[#E9451E] p-3.5 text-left text-white shadow-md shadow-[#FF5A2C]/20 transition hover:brightness-105 sm:p-4"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[11px] font-medium text-white/90 sm:text-xs">Total Customer</span>
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 sm:h-8 sm:w-8">
                              <Users size={14} />
                            </span>
                          </div>
                          <div className="mt-3 sm:mt-4">
                            <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                              {stats?.total_customers ?? 0}
                            </p>
                            <p className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium">
                              ↑ {stats?.google_customers ?? 0} Google
                            </p>
                          </div>
                        </button>

                        {/* Pending Orders Card */}
                        <button
                          type="button"
                          onClick={() => {
                            setOrderFilter('pending')
                            setTab('orders')
                          }}
                          className={`flex min-w-0 flex-col justify-between rounded-[20px] p-3.5 text-left transition hover:opacity-90 sm:p-4 ${subSurface}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`truncate text-[11px] font-medium sm:text-xs ${mutedText}`}>Order Pending</span>
                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${dark ? 'bg-white/10' : 'bg-white'}`}>
                              <ShoppingBag size={14} />
                            </span>
                          </div>
                          <div className="mt-3 sm:mt-4">
                            <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{metrics.pendingCount}</p>
                            <p className="mt-1.5 inline-flex max-w-full items-center truncate rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                              {formatRupiah(metrics.pendingRevenue)}
                            </p>
                          </div>
                        </button>

                        {/* Total Invitations Card */}
                        <button
                          type="button"
                          onClick={() => setTab('invitations')}
                          className={`flex min-w-0 flex-col justify-between rounded-[20px] p-3.5 text-left transition hover:opacity-90 sm:p-4 ${subSurface}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`truncate text-[11px] font-medium sm:text-xs ${mutedText}`}>Total Undangan</span>
                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${dark ? 'bg-white/10' : 'bg-white'}`}>
                              <Heart size={14} />
                            </span>
                          </div>
                          <div className="mt-3 sm:mt-4">
                            <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                              {stats?.total_invitations ?? 0}
                            </p>
                            <p className="mt-1.5 inline-flex max-w-full items-center truncate rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                              ↑ {stats?.published_inv ?? 0} publik
                            </p>
                          </div>
                        </button>

                        {/* Total Guests Card */}
                        <div className={`flex min-w-0 flex-col justify-between rounded-[20px] p-3.5 text-left sm:p-4 ${subSurface}`}>
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`truncate text-[11px] font-medium sm:text-xs ${mutedText}`}>Total Tamu</span>
                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${dark ? 'bg-white/10' : 'bg-white'}`}>
                              <Mail size={14} />
                            </span>
                          </div>
                          <div className="mt-3 sm:mt-4">
                            <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                              {stats?.total_guests ?? 0}
                            </p>
                            <p className="mt-1.5 inline-flex max-w-full items-center truncate rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600">
                              Tamu terdaftar
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Card 3: Stacked Chart ("Total Income / Profit and Loss" style) */}
                      <div className={`flex flex-col justify-between rounded-[24px] p-5 ${cardBg}`}>
                        <div className="mb-3">
                          <h2 className="text-base font-bold">Statistik Bulanan</h2>
                          <p className={`text-xs ${mutedText}`}>
                            Aktivitas undangan &amp; transaksi 6 bulan terakhir
                          </p>
                        </div>
                        <MonthlyStackedChart data={metrics.monthly} dark={dark} />
                      </div>
                    </div>

                    {/* Row 2: Monthly Target + Featured Plan Cards (Left) & Recent Activities Table (Right) */}
                    <div className="grid gap-5 xl:grid-cols-[1.08fr_2.15fr]">
                      {/* Left Column */}
                      <div className="space-y-5">
                        {/* Monthly Revenue Target (Finexy "Monthly Spending Limit" style) */}
                        <div className={`rounded-[24px] p-5 ${cardBg}`}>
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold">Target Pendapatan Bulanan</h3>
                            <button
                              type="button"
                              onClick={() => {
                                const input = window.prompt(
                                  'Masukkan target bulanan (Rp):',
                                  String(monthlyTarget),
                                )
                                const n = Number(input?.replace(/[^0-9]/g, ''))
                                if (n > 0) setMonthlyTarget(n)
                              }}
                              className="text-[11px] font-medium text-[#FF5A2C] hover:underline"
                            >
                              Ubah Target
                            </button>
                          </div>

                          <div
                            className="mt-4 h-3.5 w-full overflow-hidden rounded-full"
                            style={{
                              backgroundImage: dark
                                ? 'repeating-linear-gradient(-45deg, #27272A, #27272A 5px, #1F1F23 5px, #1F1F23 10px)'
                                : 'repeating-linear-gradient(-45deg, #EFEFF2, #EFEFF2 5px, #E4E4E9 5px, #E4E4E9 10px)',
                            }}
                          >
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FF6B3D] to-[#E9451E] transition-all duration-500"
                              style={{ width: `${Math.max(targetPct, metrics.thisMonthRevenue > 0 ? 8 : 0)}%` }}
                            />
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-xs">
                            <span>
                              <strong className="tabular-nums">{formatRupiah(metrics.thisMonthRevenue)}</strong>{' '}
                              <span className={mutedText}>tercapai bulan ini</span>
                            </span>
                            <span className="font-semibold tabular-nums">{formatRupiah(monthlyTarget)}</span>
                          </div>
                        </div>

                        {/* Featured Tier Cards (Finexy "My Cards" Dark + Coral-Orange cards) */}
                        <div className={`rounded-[24px] p-5 ${cardBg}`}>
                          <div className="mb-4 flex items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-bold">
                              <Wallet size={15} /> Paket Unggulan
                            </h3>
                            <button
                              type="button"
                              onClick={() => setTab('packages')}
                              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${subSurface} hover:text-[#FF5A2C]`}
                            >
                              + Lihat Semua
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                            {/* Dark Platinum Card */}
                            <div className="relative min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br from-[#232429] to-[#111216] p-3.5 text-white sm:p-4">
                              <div className="flex items-center justify-between gap-1">
                                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                                  Active
                                </span>
                                <Crown size={14} className="shrink-0 text-amber-400" />
                              </div>
                              <p className="mt-4 truncate text-[11px] text-zinc-400 sm:mt-5 sm:text-xs">Paket Platinum</p>
                              <p className="truncate text-sm font-extrabold sm:text-base">Rp 150.000</p>
                              <p className="mt-1.5 truncate text-[10px] text-zinc-400 sm:mt-2">
                                {metrics.planCounts.platinum} undangan aktif
                              </p>
                            </div>

                            {/* Orange Gold Card */}
                            <div className="relative min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FF6B3D] to-[#E9451E] p-3.5 text-white sm:p-4">
                              <div className="flex items-center justify-between gap-1">
                                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                                  Terlaris
                                </span>
                                <Sparkles size={14} className="shrink-0" />
                              </div>
                              <p className="mt-4 truncate text-[11px] text-white/80 sm:mt-5 sm:text-xs">Paket Gold</p>
                              <p className="truncate text-sm font-extrabold sm:text-base">Rp 100.000</p>
                              <p className="mt-1.5 truncate text-[10px] text-white/85 sm:mt-2">
                                {metrics.planCounts.gold} undangan aktif
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Recent Activities & Orders Table (Finexy "Recent Activities") */}
                      <div className={`min-w-0 rounded-[24px] p-4 sm:p-5 ${cardBg}`}>
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <h3 className="text-base font-bold">Aktivitas &amp; Pesanan Terbaru</h3>
                          <div className="flex items-center gap-2">
                            <div className="relative min-w-0 flex-1 sm:flex-initial">
                              <Search size={13} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
                              <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari pesanan…"
                                className={`w-full rounded-full py-1.5 pr-3 pl-8 text-xs focus:outline-none sm:w-44 ${subSurface}`}
                              />
                            </div>
                            <div className="relative flex shrink-0 items-center">
                              <Filter size={12} className={`pointer-events-none absolute left-3 ${mutedText}`} />
                              <select
                                value={orderFilter}
                                onChange={(e) => setOrderFilter(e.target.value as OrderFilter)}
                                className={`rounded-full py-1.5 pr-3 pl-7 text-xs font-medium focus:outline-none ${subSurface}`}
                              >
                                <option value="all">Semua</option>
                                <option value="pending">Pending</option>
                                <option value="paid">Lunas</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        {filteredOrders.length === 0 ? (
                          <div className={`rounded-2xl p-10 text-center text-xs ${subSurface} ${mutedText}`}>
                            Belum ada pesanan masuk. Pesanan dari modal Upgrade Paket customer akan otomatis muncul di sini.
                          </div>
                        ) : (
                          <>
                            {/* Mobile Card List (< md) */}
                            <div className="space-y-2.5 md:hidden">
                              {filteredOrders.slice(0, 6).map((ord) => (
                                <div key={ord.id} className={`rounded-2xl p-3.5 text-xs ${subSurface}`}>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate font-semibold">
                                        {ord.plan_code.toUpperCase()} · {ord.invitation_title || 'Undangan'}
                                      </p>
                                      <p className={`mt-0.5 truncate text-[11px] ${mutedText}`}>
                                        {ord.customer_name || ord.customer_email}
                                      </p>
                                    </div>
                                    {ord.payment_status === 'paid' ? (
                                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                                        Lunas
                                      </span>
                                    ) : (
                                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF5A2C]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF5A2C]">
                                        Pending
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-2.5 flex items-center justify-between gap-2">
                                    <span className="font-bold tabular-nums">{formatRupiah(ord.amount_idr)}</span>
                                    <div className="flex items-center gap-1.5">
                                      {ord.invitation_id && (
                                        <Link
                                          to={`/admin/invitations/${ord.invitation_id}/builder`}
                                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${dark ? 'bg-white/10' : 'bg-white'}`}
                                        >
                                          Edit
                                        </Link>
                                      )}
                                      {ord.payment_status !== 'paid' && (
                                        <button
                                          type="button"
                                          disabled={busyId === ord.id}
                                          onClick={() => activateOrder(ord)}
                                          className="rounded-full bg-[#FF5A2C] px-3 py-1 text-[11px] font-semibold text-white"
                                        >
                                          {busyId === ord.id ? '…' : 'Aktifkan'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Desktop Table (md+) */}
                            <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className={`border-b text-[11px] ${dark ? 'border-white/10 text-zinc-400' : 'border-neutral-100 text-neutral-400'}`}>
                                  <th className="w-8 py-3 pr-2" />
                                  <th className="py-3 pr-3 font-medium">Order ID</th>
                                  <th className="py-3 pr-3 font-medium">Aktivitas / Undangan</th>
                                  <th className="py-3 pr-3 font-medium">Harga</th>
                                  <th className="py-3 pr-3 font-medium">Status</th>
                                  <th className="py-3 pr-3 font-medium">Tanggal</th>
                                  <th className="py-3 text-right font-medium">Aksi</th>
                                </tr>
                              </thead>
                              <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-neutral-100'}`}>
                                {filteredOrders.slice(0, 6).map((ord) => {
                                  const checked = selectedOrderIds.includes(ord.id)
                                  return (
                                    <tr key={ord.id} className={dark ? 'hover:bg-white/[0.02]' : 'hover:bg-neutral-50/80'}>
                                      <td className="py-3 pr-2">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setSelectedOrderIds((prev) =>
                                              checked ? prev.filter((x) => x !== ord.id) : [...prev, ord.id],
                                            )
                                          }
                                          className="h-3.5 w-3.5 rounded accent-[#18181B]"
                                        />
                                      </td>
                                      <td className="py-3 pr-3 font-mono text-[11px] font-semibold">
                                        ORD_{ord.id.slice(0, 6).toUpperCase()}
                                      </td>
                                      <td className="py-3 pr-3">
                                        <p className="font-semibold">
                                          Paket {ord.plan_code.toUpperCase()} · {ord.invitation_title || 'Undangan'}
                                        </p>
                                        <p className={`text-[10px] ${mutedText}`}>
                                          {ord.customer_name || ord.customer_email}
                                          {ord.service_mode === 'done_for_you' ? ' · Terima Beres' : ''}
                                        </p>
                                      </td>
                                      <td className="py-3 pr-3 font-semibold tabular-nums">
                                        {formatRupiah(ord.amount_idr)}
                                      </td>
                                      <td className="py-3 pr-3">
                                        {ord.payment_status === 'paid' ? (
                                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Lunas
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FF5A2C]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A2C]" /> Pending
                                          </span>
                                        )}
                                      </td>
                                      <td className={`py-3 pr-3 text-[11px] ${mutedText}`}>
                                        {new Date(ord.created_at).toLocaleDateString('id-ID', {
                                          day: '2-digit',
                                          month: 'short',
                                          year: 'numeric',
                                        })}
                                      </td>
                                      <td className="py-3 text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                          {ord.invitation_id && (
                                            <Link
                                              to={`/admin/invitations/${ord.invitation_id}/builder`}
                                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${subSurface} hover:text-[#FF5A2C]`}
                                              title="Edit undangan di Builder"
                                            >
                                              Edit
                                            </Link>
                                          )}
                                          {ord.payment_status !== 'paid' ? (
                                            <button
                                              type="button"
                                              disabled={busyId === ord.id}
                                              onClick={() => activateOrder(ord)}
                                              className="rounded-full bg-[#FF5A2C] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#E9451E] disabled:opacity-50"
                                            >
                                              {busyId === ord.id ? '…' : 'Aktifkan'}
                                            </button>
                                          ) : (
                                            <span className={`text-[11px] ${mutedText}`}>Selesai</span>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ═══════════════════════════════════════════════════
                    TAB 2: PESANAN PAKET
                ═══════════════════════════════════════════════════ */}
                {tab === 'orders' && (
                  <div className={`rounded-[24px] p-4 sm:p-6 ${cardBg}`}>
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold sm:text-lg">Manajemen Pesanan Paket</h2>
                        <p className={`text-xs ${mutedText}`}>
                          Konfirmasi pembayaran &amp; aktifkan paket Silver, Gold, atau Platinum dalam 1 klik.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="relative min-w-0 flex-1 sm:flex-initial">
                          <Search size={13} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
                          <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari pesanan…"
                            className={`w-full rounded-full py-2 pr-3 pl-8 text-xs focus:outline-none sm:w-48 ${subSurface}`}
                          />
                        </div>
                        <select
                          value={orderFilter}
                          onChange={(e) => setOrderFilter(e.target.value as OrderFilter)}
                          className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium focus:outline-none ${subSurface}`}
                        >
                          <option value="all">Semua</option>
                          <option value="pending">Pending ({metrics.pendingCount})</option>
                          <option value="paid">Lunas ({metrics.paidCount})</option>
                        </select>
                      </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                      <p className={`py-12 text-center text-xs ${mutedText}`}>Tidak ada pesanan yang cocok.</p>
                    ) : (
                      <>
                        {/* Mobile Cards (< md) */}
                        <div className="space-y-3 md:hidden">
                          {filteredOrders.map((ord) => (
                            <div key={ord.id} className={`rounded-2xl p-4 text-xs ${subSurface}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-bold">{ord.customer_name || 'Customer'}</p>
                                  <p className={`truncate text-[11px] ${mutedText}`}>{ord.customer_email}</p>
                                </div>
                                {ord.payment_status === 'paid' ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                                    <CheckCircle2 size={11} /> Lunas
                                  </span>
                                ) : (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                                    Pending
                                  </span>
                                )}
                              </div>

                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2.5">
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{ord.invitation_title || '—'}</p>
                                  <p className={`text-[11px] ${mutedText}`}>
                                    <span className="font-semibold uppercase text-[#FF5A2C]">{ord.plan_code}</span> ·{' '}
                                    {ord.service_mode === 'done_for_you' ? 'Terima Beres' : 'Edit Sendiri'}
                                  </p>
                                </div>
                                <p className="shrink-0 text-sm font-extrabold tabular-nums">
                                  {formatRupiah(ord.amount_idr)}
                                </p>
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                {ord.invitation_id && (
                                  <Link
                                    to={`/admin/invitations/${ord.invitation_id}/builder`}
                                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${dark ? 'bg-white/10' : 'bg-white'}`}
                                  >
                                    <Pencil size={11} /> Edit Builder
                                  </Link>
                                )}
                                {ord.payment_status !== 'paid' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyId === ord.id}
                                      onClick={() => activateOrder(ord)}
                                      className="rounded-full bg-[#18181B] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#FF5A2C] disabled:opacity-50"
                                    >
                                      {busyId === ord.id ? 'Memproses…' : 'Aktifkan Paket'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyId === ord.id}
                                      onClick={() => deleteOrderAsSuperAdmin(ord)}
                                      className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600"
                                      title="Hapus pesanan pending"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table (md+) */}
                        <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className={`border-b text-[11px] uppercase ${dark ? 'border-white/10 text-zinc-400' : 'border-neutral-100 text-neutral-400'}`}>
                              <th className="py-3 pr-3">Customer</th>
                              <th className="py-3 pr-3">Undangan</th>
                              <th className="py-3 pr-3">Paket &amp; Layanan</th>
                              <th className="py-3 pr-3">Nominal</th>
                              <th className="py-3 pr-3">Status</th>
                              <th className="py-3 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-neutral-100'}`}>
                            {filteredOrders.map((ord) => (
                              <tr key={ord.id}>
                                <td className="py-3 pr-3">
                                  <p className="font-semibold">{ord.customer_name || 'Customer'}</p>
                                  <p className={`text-[11px] ${mutedText}`}>{ord.customer_email}</p>
                                </td>
                                <td className="py-3 pr-3">
                                  <p className="font-medium">{ord.invitation_title || '—'}</p>
                                  {ord.invitation_slug && (
                                    <p className={`font-mono text-[11px] ${mutedText}`}>/{ord.invitation_slug}</p>
                                  )}
                                </td>
                                <td className="py-3 pr-3">
                                  <span className="rounded-full bg-[#FF5A2C]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#FF5A2C]">
                                    {ord.plan_code}
                                  </span>
                                  <p className={`mt-1 text-[11px] ${mutedText}`}>
                                    {ord.service_mode === 'done_for_you' ? 'Terima Beres Admin' : 'Edit Sendiri'}
                                  </p>
                                </td>
                                <td className="py-3 pr-3 font-semibold tabular-nums">{formatRupiah(ord.amount_idr)}</td>
                                <td className="py-3 pr-3">
                                  {ord.payment_status === 'paid' ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                                      <CheckCircle2 size={11} /> Lunas
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                                      Pending
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {ord.invitation_id && (
                                      <Link
                                        to={`/admin/invitations/${ord.invitation_id}/builder`}
                                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${subSurface} hover:text-[#FF5A2C]`}
                                      >
                                        <Pencil size={11} /> Edit Builder
                                      </Link>
                                    )}
                                    {ord.payment_status !== 'paid' && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busyId === ord.id}
                                          onClick={() => activateOrder(ord)}
                                          className="rounded-full bg-[#18181B] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#FF5A2C] disabled:opacity-50"
                                        >
                                          {busyId === ord.id ? 'Memproses…' : 'Aktifkan Paket'}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busyId === ord.id}
                                          onClick={() => deleteOrderAsSuperAdmin(ord)}
                                          className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600 hover:bg-rose-500 hover:text-white disabled:opacity-50"
                                          title="Hapus pesanan pending"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      </>
                    )}
                  </div>
                )}

                {/* ═══════════════════════════════════════════════════
                    TAB 3: SEMUA UNDANGAN & TERIMA BERES
                ═══════════════════════════════════════════════════ */}
                {tab === 'invitations' && (
                  <div className={`rounded-[24px] p-4 sm:p-6 ${cardBg}`}>
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold sm:text-lg">Semua Undangan &amp; Serah Terima</h2>
                        <p className={`text-xs ${mutedText}`}>
                          Ubah paket undangan secara langsung atau serahkan undangan Terima Beres ke email customer.
                        </p>
                      </div>
                      <div className="relative w-full sm:w-56">
                        <Search size={13} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Cari judul, slug, atau email…"
                          className={`w-full rounded-full py-2 pr-3 pl-8 text-xs focus:outline-none ${subSurface}`}
                        />
                      </div>
                    </div>

                    {/* Mobile Cards (< md) */}
                    <div className="space-y-3 md:hidden">
                      {filteredInvitations.map((inv) => (
                        <div key={inv.id} className={`rounded-2xl p-4 text-xs ${subSurface}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold">{inv.title}</p>
                              <a
                                href={`/${inv.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block truncate font-mono text-[11px] text-[#FF5A2C] hover:underline"
                              >
                                /{inv.slug}
                              </a>
                            </div>
                            {inv.is_published ? (
                              <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600">
                                Publik
                              </span>
                            ) : (
                              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${dark ? 'bg-white/10' : 'bg-white'} ${mutedText}`}>
                                Draft
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">{inv.owner_name || '—'}</p>
                              <p className={`truncate text-[11px] ${mutedText}`}>{inv.owner_email}</p>
                            </div>
                            <select
                              value={inv.plan_code}
                              disabled={busyId === inv.id}
                              onChange={(e) => changeInvitationPlan(inv.id, e.target.value as PlanCode)}
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${dark ? 'bg-[#181A20]' : 'bg-white'}`}
                            >
                              <option value="free">Free</option>
                              <option value="silver">Silver (50k)</option>
                              <option value="gold">Gold (100k)</option>
                              <option value="platinum">Platinum (150k)</option>
                            </select>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/admin/invitations/${inv.id}/builder`}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FF5A2C] px-3 py-1.5 text-[11px] font-semibold text-white"
                            >
                              <Pencil size={11} /> Edit
                            </Link>
                            <Link
                              to={`/admin/invitations/${inv.id}/guests`}
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${dark ? 'bg-white/10' : 'bg-white'}`}
                            >
                              <Users size={11} /> Tamu
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setTransferInv(inv)
                                setTransferPlan(inv.plan_code === 'free' ? 'gold' : inv.plan_code)
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 text-[11px] font-semibold text-white"
                            >
                              <Send size={11} /> Serahkan
                            </button>
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() => deleteInvitationAsSuperAdmin(inv)}
                              className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600"
                              title="Hapus undangan permanen"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table (md+) */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b text-[11px] uppercase ${dark ? 'border-white/10 text-zinc-400' : 'border-neutral-100 text-neutral-400'}`}>
                            <th className="py-3 pr-3">Undangan</th>
                            <th className="py-3 pr-3">Pemilik Saat Ini</th>
                            <th className="py-3 pr-3">Status</th>
                            <th className="py-3 pr-3">Paket Aktif</th>
                            <th className="py-3 text-right">Aksi (Edit / Terima Beres / Hapus)</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-neutral-100'}`}>
                          {filteredInvitations.map((inv) => (
                            <tr key={inv.id}>
                              <td className="py-3 pr-3">
                                <p className="font-semibold">{inv.title}</p>
                                <a
                                  href={`/${inv.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono text-[11px] text-[#FF5A2C] hover:underline"
                                >
                                  /{inv.slug}
                                </a>
                              </td>
                              <td className="py-3 pr-3">
                                <p className="font-medium">{inv.owner_name || '—'}</p>
                                <p className={`text-[11px] ${mutedText}`}>{inv.owner_email}</p>
                              </td>
                              <td className="py-3 pr-3">
                                {inv.is_published ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600">
                                    Publik
                                  </span>
                                ) : (
                                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${subSurface} ${mutedText}`}>
                                    Draft
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-3">
                                <select
                                  value={inv.plan_code}
                                  disabled={busyId === inv.id}
                                  onChange={(e) => changeInvitationPlan(inv.id, e.target.value as PlanCode)}
                                  className={`rounded-full px-3 py-1 text-xs font-semibold focus:outline-none ${subSurface}`}
                                >
                                  <option value="free">Free (Uji Coba)</option>
                                  <option value="silver">Silver (50k)</option>
                                  <option value="gold">Gold (100k)</option>
                                  <option value="platinum">Platinum (150k)</option>
                                </select>
                              </td>
                              <td className="py-3 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <Link
                                    to={`/admin/invitations/${inv.id}/builder`}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#FF5A2C] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#E9451E]"
                                    title="Edit undangan di Page Builder"
                                  >
                                    <Pencil size={11} /> Edit
                                  </Link>
                                  <Link
                                    to={`/admin/invitations/${inv.id}/guests`}
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold ${subSurface} hover:opacity-80`}
                                    title="Kelola daftar tamu"
                                  >
                                    <Users size={11} /> Tamu
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTransferInv(inv)
                                      setTransferPlan(inv.plan_code === 'free' ? 'gold' : inv.plan_code)
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-neutral-700"
                                    title="Serahkan ke akun customer"
                                  >
                                    <Send size={11} /> Serahkan
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === inv.id}
                                    onClick={() => deleteInvitationAsSuperAdmin(inv)}
                                    className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600 hover:bg-rose-500 hover:text-white disabled:opacity-50"
                                    title="Hapus undangan permanen"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ═══════════════════════════════════════════════════
                    TAB 4: PAKET (SILVER / GOLD / PLATINUM)
                ═══════════════════════════════════════════════════ */}
                {tab === 'packages' && (
                  <div className="grid gap-5 md:grid-cols-3">
                    {PAID_PLAN_LIST.map((p) => {
                      const count = metrics.planCounts[p.code]
                      const estRev = orders
                        .filter((o) => o.plan_code === p.code && o.payment_status === 'paid')
                        .reduce((s, o) => s + o.amount_idr, 0)
                      return (
                        <div
                          key={p.code}
                          className={`rounded-[24px] p-6 ${
                            p.popular
                              ? 'bg-gradient-to-br from-[#FF6B3D] to-[#E9451E] text-white shadow-lg shadow-[#FF5A2C]/20'
                              : cardBg
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-lg font-bold">{p.name}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                p.popular ? 'bg-white/20 text-white' : subSurface
                              }`}
                            >
                              {count} undangan
                            </span>
                          </div>
                          <p className={`mt-1 text-xs ${p.popular ? 'text-white/85' : mutedText}`}>
                            {p.tagline}
                          </p>
                          <p className="mt-4 text-3xl font-extrabold">{p.priceLabel}</p>
                          <p className={`mt-1 text-xs ${p.popular ? 'text-white/80' : mutedText}`}>
                            Total terbayar: <strong>{formatRupiah(estRev)}</strong>
                          </p>
                          <ul className="mt-5 space-y-2 text-xs">
                            {p.features
                              .filter((f) => f.included)
                              .slice(0, 7)
                              .map((f) => (
                                <li key={f.label} className="flex items-start gap-2">
                                  <CheckCircle2
                                    size={14}
                                    className={`mt-0.5 shrink-0 ${p.popular ? 'text-white' : 'text-emerald-600'}`}
                                  />
                                  <span>{f.label}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* ═══════════════════════════════════════════════════
                    TAB 5: CUSTOMER / MEMBER
                ═══════════════════════════════════════════════════ */}
                {tab === 'customers' && (
                  <div className={`rounded-[24px] p-4 sm:p-6 ${cardBg}`}>
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold sm:text-lg">Daftar Member &amp; Customer</h2>
                        <p className={`text-xs ${mutedText}`}>
                          Seluruh akun Google OAuth dan Email yang terdaftar di SAISFI.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="relative min-w-0 flex-1 sm:flex-initial">
                          <Search size={13} className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedText}`} />
                          <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama/email…"
                            className={`w-full rounded-full py-2 pr-3 pl-8 text-xs focus:outline-none sm:w-48 ${subSurface}`}
                          />
                        </div>
                        <select
                          value={providerFilter}
                          onChange={(e) => setProviderFilter(e.target.value as ProviderFilter)}
                          className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium focus:outline-none ${subSurface}`}
                        >
                          <option value="all">Semua</option>
                          <option value="google">Google</option>
                          <option value="email">Email</option>
                        </select>
                      </div>
                    </div>

                    {/* Mobile Cards (< md) */}
                    <div className="space-y-2.5 md:hidden">
                      {filteredCustomers.map((c) => (
                        <div key={c.id} className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 text-xs ${subSurface}`}>
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {c.avatar_url ? (
                              <img
                                src={c.avatar_url}
                                alt={c.full_name ?? ''}
                                className="h-9 w-9 shrink-0 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${dark ? 'bg-white/10' : 'bg-white'}`}>
                                {(c.full_name || c.email || '?').slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{c.full_name || 'Tanpa Nama'}</p>
                              <p className={`truncate text-[11px] ${mutedText}`}>{c.email || '—'}</p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="inline-block rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                              {c.provider === 'google' ? 'Google' : 'Email'}
                            </span>
                            <p className={`mt-1 text-[10px] ${mutedText}`}>
                              {c.invitation_count} und · {c.guest_count} tamu
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table (md+) */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b text-[11px] uppercase ${dark ? 'border-white/10 text-zinc-400' : 'border-neutral-100 text-neutral-400'}`}>
                            <th className="py-3 pr-3">Customer</th>
                            <th className="py-3 pr-3">Metode Daftar</th>
                            <th className="py-3 pr-3 text-center">Undangan</th>
                            <th className="py-3 pr-3 text-center">Tamu</th>
                            <th className="py-3 text-right">Tanggal Daftar</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-neutral-100'}`}>
                          {filteredCustomers.map((c) => (
                            <tr key={c.id}>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-3">
                                  {c.avatar_url ? (
                                    <img
                                      src={c.avatar_url}
                                      alt={c.full_name ?? ''}
                                      className="h-8 w-8 rounded-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${subSurface}`}>
                                      {(c.full_name || c.email || '?').slice(0, 1).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <p className="font-semibold">{c.full_name || 'Tanpa Nama'}</p>
                                    <p className={`text-[11px] ${mutedText}`}>{c.email || '—'}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-3">
                                {c.provider === 'google' ? (
                                  <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-600">
                                    Google
                                  </span>
                                ) : (
                                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${subSurface} ${mutedText}`}>
                                    Email
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-3 text-center font-semibold tabular-nums">{c.invitation_count}</td>
                              <td className="py-3 pr-3 text-center font-semibold tabular-nums">{c.guest_count}</td>
                              <td className={`py-3 text-right ${mutedText}`}>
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
                  </div>
                )}

                {/* ═══════════════════════════════════════════════════
                    TAB 6: LAPORAN & EXPORT
                ═══════════════════════════════════════════════════ */}
                {tab === 'reports' && (
                  <div className={`space-y-5 rounded-[24px] p-6 ${cardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold">Laporan Keuangan &amp; Pertumbuhan</h2>
                        <p className={`text-xs ${mutedText}`}>
                          Ringkasan 6 bulan terakhir dan unduh laporan transaksi CSV.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={exportCsvReport}
                        className="inline-flex items-center gap-2 rounded-full bg-[#FF5A2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E9451E]"
                      >
                        <Download size={14} /> Unduh CSV Transaksi
                      </button>
                    </div>

                    <MonthlyStackedChart data={metrics.monthly} dark={dark} />

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className={`rounded-2xl p-4 ${subSurface}`}>
                        <p className={`text-xs ${mutedText}`}>Total Pendapatan Lunas</p>
                        <p className="mt-1 text-2xl font-extrabold">{formatRupiah(metrics.totalRevenue)}</p>
                      </div>
                      <div className={`rounded-2xl p-4 ${subSurface}`}>
                        <p className={`text-xs ${mutedText}`}>Pendapatan Bulan Ini</p>
                        <p className="mt-1 text-2xl font-extrabold text-[#FF5A2C]">{formatRupiah(metrics.thisMonthRevenue)}</p>
                      </div>
                      <div className={`rounded-2xl p-4 ${subSurface}`}>
                        <p className={`text-xs ${mutedText}`}>Konversi Paket Berbayar</p>
                        <p className="mt-1 text-2xl font-extrabold">
                          {metrics.planCounts.silver + metrics.planCounts.gold + metrics.planCounts.platinum} / {invitations.length}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* FIXED BOTTOM NAVIGATION BAR KHUSUS MOBILE (< lg) */}
      <nav
        className={`fixed right-0 bottom-0 left-0 z-40 border-t px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden ${
          dark ? 'border-white/10 bg-[#181A20]/95' : 'border-neutral-200/80 bg-white/95'
        }`}
      >
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-1">
          {NAV_TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-[#FF5A2C] text-white shadow-xs'
                    : `${mutedText} hover:bg-black/5`
                }`}
              >
                <Icon size={16} />
                <span className="max-w-full truncate px-0.5">{item.label}</span>
                {item.key === 'orders' && metrics.pendingCount > 0 && (
                  <span
                    className={`absolute top-1 right-2 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                      active ? 'bg-white text-[#FF5A2C]' : 'bg-[#FF5A2C] text-white'
                    }`}
                  >
                    {metrics.pendingCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Modal Serah Terima Undangan (Terima Beres) */}
      {transferInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className={`w-full max-w-md rounded-[24px] p-6 shadow-xl ${cardBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Serahkan Undangan &ldquo;{transferInv.title}&rdquo;
              </h3>
              <button
                type="button"
                onClick={() => setTransferInv(null)}
                className="rounded-full p-1.5 text-neutral-400 hover:bg-black/5"
              >
                <X size={16} />
              </button>
            </div>
            <p className={`mt-1 text-xs ${mutedText}`}>
              Pindahkan kepemilikan undangan ini ke akun customer (layanan Terima Beres Dibuatin Admin).
            </p>
            <div className="mt-4 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium">Email Akun Google/SAISFI Customer</span>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="emailcustomer@gmail.com"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${subSurface}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Aktifkan Sekaligus Paket</span>
                <select
                  value={transferPlan}
                  onChange={(e) => setTransferPlan(e.target.value as 'silver' | 'gold' | 'platinum')}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${subSurface}`}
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
                className={`rounded-full px-4 py-2 text-xs font-medium ${subSurface}`}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!targetEmail.trim() || busyId === transferInv.id}
                onClick={submitTransfer}
                className="rounded-full bg-[#FF5A2C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#E9451E] disabled:opacity-50"
              >
                Serahkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
