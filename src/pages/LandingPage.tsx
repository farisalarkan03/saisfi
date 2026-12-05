import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  Blocks,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FolderHeart,
  GripVertical,
  Heart,
  Layers,
  Menu,
  MessageCircle,
  Minus,
  Monitor,
  MousePointerClick,
  Plus,
  QrCode,
  Send,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { getRoleRedirectPath } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { appUrl, isSplitDomainMode, superAdminUrl } from '@/lib/domains'
import { PAID_PLAN_LIST } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

function AppLink({
  to,
  className,
  children,
}: {
  to: '/' | '/login' | '/pages'
  className?: string
  children: ReactNode
}) {
  if (isSplitDomainMode()) {
    return (
      <a href={appUrl(to)} className={className}>
        {children}
      </a>
    )
  }
  const legacy = to === '/' ? '/admin' : `/admin${to}`
  return (
    <Link to={legacy} className={className}>
      {children}
    </Link>
  )
}
import { FEATURED_TEMPLATES, TEMPLATE_CATALOG } from '@/templates'

const ADMIN_WA = '6281234567890'

const EDITORIAL_SERIF = { fontFamily: "'Playfair Display', serif" }

const FAQ_ITEMS = [
  {
    q: 'Apakah saya bisa mencoba buat undangan gratis terlebih dahulu?',
    a: 'Bisa! Kamu cukup daftar memakai akun Google, lalu bebas menyusun undangan, memilih tema, dan melihat preview langsung di Page Builder tanpa biaya. Pembayaran hanya dilakukan saat undangan siap dipublikasikan dan disebar ke tamu.',
  },
  {
    q: 'Berapa lama masa aktif undangan digital di SAISFI?',
    a: 'Semua paket berbayar (Silver, Gold, dan Platinum) berlaku sekali bayar tanpa masa aktif, sehingga undangan dan kenangan ucapan tamu tetap bisa dibuka kapan saja.',
  },
  {
    q: 'Apa bedanya mode Edit Sendiri dan Terima Beres Dibuatin Admin?',
    a: 'Pada mode Edit Sendiri, kamu menyusun sendiri melalui Builder yang sangat mudah. Pada layanan Terima Beres, cukup kirim data acara & foto via WhatsApp — tim Super Admin SAISFI akan menyusun hingga selesai lalu menyerahkan aksesnya ke akunmu.',
  },
  {
    q: 'Bisakah keluarga atau panitia membantu menyebarkan undangan ke WhatsApp tamu?',
    a: 'Bisa banget! Di halaman Daftar Tamu ada fitur "Bagikan ke Pengirim Lain" yang menghasilkan 1 link khusus (/share) sehingga keluarga atau panitia bisa langsung klik Kirim WA per tamu tanpa perlu login admin.',
  },
  {
    q: 'Apakah paket bisa di-upgrade di kemudian hari?',
    a: 'Tentu bisa. Jika kamu mulai dari Silver lalu ingin menambah kuota galeri, Auto Scroll, Love Story, atau QR Code Check-in Tamu di paket Gold/Platinum, kamu bisa langsung upgrade tanpa kehilangan data yang sudah diisi.',
  },
]

const CORE_FEATURES = [
  {
    title: 'Page Builder Drag & Drop Interaktif',
    desc: 'Atur urutan section, musik preset/MP3, Auto Scroll, Streaming Video, hingga warna & font langsung dengan live preview HP.',
    icon: Layers,
  },
  {
    title: 'Impor Excel & Bagikan Tugas Kirim WA',
    desc: 'Impor ratusan nama tamu dari Excel sekaligus, lalu bagikan link pengirim ke panitia atau keluarga agar sebar WA lebih cepat.',
    icon: Share2,
  },
  {
    title: 'RSVP Stiker Ucapan & QR Code Check-in',
    desc: 'Tamu mengirim doa dengan stiker lucu, mempelai bisa membalas ucapan, dan panitia cukup scan QR E-Pass tamu di meja resepsi.',
    icon: QrCode,
  },
]

export default function LandingPage() {
  const { session, loading } = useSession()
  const navigate = useNavigate()
  const [redirecting, setRedirecting] = useState(false)
  const sawAuthCallback = useRef(
    typeof window !== 'undefined' &&
      (window.location.search.includes('code=') || window.location.hash.includes('access_token=')),
  )

  const [mobileMenu, setMobileMenu] = useState(false)
  const [activeCoreIdx, setActiveCoreIdx] = useState(0)
  const [sampleGuest, setSampleGuest] = useState('Bapak Budi Santoso')
  const [serviceTab, setServiceTab] = useState<'self' | 'admin'>('self')
  const [pricingExpanded, setPricingExpanded] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // Jika callback OAuth jatuh ke '/', langsung arahkan sesuai role (superadmin / admin)
  useEffect(() => {
    if (!sawAuthCallback.current) return
    if (loading) {
      setRedirecting(true)
      return
    }
    if (!session?.user) {
      setRedirecting(false)
      return
    }
    setRedirecting(true)
    if (isSplitDomainMode()) {
      supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()
        .then(
          ({ data }) => {
            window.location.replace(data?.role === 'superadmin' ? superAdminUrl('/') : appUrl('/'))
          },
          () => setRedirecting(false),
        )
      return
    }
    getRoleRedirectPath(session.user.id)
      .then((dest) => {
        navigate(dest, { replace: true })
      })
      .catch(() => setRedirecting(false))
  }, [session, loading, navigate])

  if (redirecting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  const sampleSlug = sampleGuest
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'tamu-undangan'

  const waOrderUrl = (planName?: string) =>
    `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(
      planName
        ? `Halo Admin SAISFI, saya tertarik paket ${planName} (layanan ${serviceTab === 'admin' ? 'Terima Beres Dibuatin Admin' : 'Edit Sendiri'}).`
        : 'Halo Admin SAISFI, saya ingin konsultasi layanan Terima Beres Dibuatin Admin.',
    )}`

  return (
    <div className="min-h-dvh bg-white text-[#111315] antialiased">
      {/* ═══════════════════════════════════════════════════════════════════════
          1. HERO SECTION (Finexa Sky-Blue Full-Bleed Atmospheric Banner)
      ═══════════════════════════════════════════════════════════════════════ */}
      <div className="p-2 sm:p-4">
        <section className="relative overflow-hidden rounded-[28px] bg-[#1D8CE0] shadow-lg sm:rounded-[36px]">
          {/* Generated Sky & Wedding Garden Photo Background */}
          <img
            src="/images/hero-sky.jpg"
            alt="Langit biru cerah dan taman bunga SAISFI"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Subtle readability overlay */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-900/25 via-sky-700/15 to-sky-950/35" />

          {/* Floating Glass Navbar inside Hero */}
          <header className="relative z-20 mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5">
            <div className="flex items-center justify-between rounded-2xl border border-white/50 bg-white/85 px-4 py-2.5 shadow-sm backdrop-blur-md">
              {/* Brand */}
              <Link to="/" className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315] shadow-xs">
                  <Heart size={16} className="fill-current" />
                </span>
                <span className="text-base font-extrabold tracking-tight text-[#111315]">SAISFI</span>
              </Link>

              {/* Desktop Links */}
              <nav className="hidden items-center gap-7 text-xs font-medium text-neutral-600 md:flex">
                <a href="#tentang" className="transition hover:text-[#111315]">Tentang</a>
                <a href="#fitur" className="transition hover:text-[#111315]">Fitur</a>
                <a href="#cara-kerja" className="transition hover:text-[#111315]">Cara Kerja</a>
                <Link to="/contoh" className="transition hover:text-[#111315]">Contoh</Link>
                <a href="#harga" className="transition hover:text-[#111315]">Harga</a>
                <a href="#faq" className="transition hover:text-[#111315]">FAQ</a>
              </nav>

              {/* Desktop Actions */}
              <div className="hidden items-center gap-2.5 md:flex">
                <AppLink
                  to={session ? '/' : '/login'}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-black/5"
                >
                  {session ? 'Dashboard' : 'Masuk'}
                </AppLink>
                <AppLink
                  to={session ? '/' : '/login'}
                  className="rounded-xl bg-[#111315] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
                >
                  Mulai Gratis
                </AppLink>
              </div>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenu((v) => !v)}
                className="rounded-lg p-1.5 text-neutral-800 md:hidden"
                aria-label="Menu"
              >
                {mobileMenu ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

            {mobileMenu && (
              <div className="mt-2 rounded-2xl border border-white/60 bg-white/95 p-4 shadow-lg backdrop-blur-md md:hidden">
                <div className="flex flex-col gap-2 text-xs font-medium text-neutral-700">
                  <a href="#tentang" onClick={() => setMobileMenu(false)} className="py-1.5">Tentang</a>
                  <a href="#fitur" onClick={() => setMobileMenu(false)} className="py-1.5">Fitur</a>
                  <a href="#cara-kerja" onClick={() => setMobileMenu(false)} className="py-1.5">Cara Kerja</a>
                  <Link to="/contoh" onClick={() => setMobileMenu(false)} className="py-1.5">Contoh Desain</Link>
                  <a href="#harga" onClick={() => setMobileMenu(false)} className="py-1.5">Harga</a>
                  <a href="#faq" onClick={() => setMobileMenu(false)} className="py-1.5">FAQ</a>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-neutral-100 pt-3">
                  <AppLink
                    to={session ? '/' : '/login'}
                    className="rounded-xl border border-neutral-300 py-2 text-center text-xs font-semibold"
                  >
                    Masuk
                  </AppLink>
                  <AppLink
                    to={session ? '/' : '/login'}
                    className="rounded-xl bg-[#111315] py-2 text-center text-xs font-semibold text-white"
                  >
                    Mulai Gratis
                  </AppLink>
                </div>
              </div>
            )}
          </header>

          {/* Hero Copy & Mockups */}
          <div className="relative z-10 mx-auto max-w-5xl px-4 pt-12 pb-0 text-center sm:px-6 sm:pt-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-3.5 py-1 text-[11px] font-semibold text-[#111315] shadow-xs">
              <Sparkles size={12} className="text-sky-600" /> Platform Undangan Pernikahan Digital Modern
            </span>

            <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-semibold leading-[1.12] tracking-tight text-white drop-shadow-xs sm:text-5xl lg:text-[56px]">
              Buat Undangan{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                Digital Elegan,
              </span>
              <br />
              Siap Sebar Tanpa Ribet
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-xs leading-relaxed text-white/90 sm:text-sm">
              Susun desain undangan dengan Page Builder, impor daftar tamu dari Excel, bagikan tugas kirim WA ke panitia, hingga QR Code Check-in dalam satu dashboard.
            </p>

            {/* Hero CTA Pills (Acid-Lime + White) */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <AppLink
                to={session ? '/' : '/login'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D9F95F] px-5 py-3 text-xs font-bold text-[#111315] shadow-md transition hover:brightness-95 sm:text-sm"
              >
                Buat Undangan Gratis <ArrowUpRight size={15} />
              </AppLink>
              <Link
                to="/contoh"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-5 py-3 text-xs font-semibold text-[#111315] shadow-sm transition hover:bg-white sm:text-sm"
              >
                Lihat Contoh <ArrowUpRight size={15} />
              </Link>
            </div>

            {/* Bottom Hero Phone Mockup + 2 Floating Glass Cards */}
            <div className="relative mx-auto mt-10 grid max-w-4xl items-end gap-4 pb-0 md:grid-cols-[1fr_270px_1fr]">
              {/* Left Floating Card: Progress Tamu */}
              <div className="mb-8 hidden rounded-2xl border border-white/60 bg-white/92 p-4 text-left shadow-xl backdrop-blur-md md:block">
                <p className="text-[11px] font-bold text-neutral-800">Ringkasan Sebaran Tamu</p>
                <div className="mt-3 space-y-2.5">
                  <div className="rounded-xl bg-[#F6F8FB] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-neutral-800">Konfirmasi Hadir</span>
                      <span className="font-bold text-emerald-600">85%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div className="h-full w-[85%] rounded-full bg-[#D9F95F]" />
                    </div>
                    <p className="mt-1 text-[10px] text-neutral-500">214 dari 250 tamu merespons</p>
                  </div>
                  <div className="rounded-xl bg-[#F6F8FB] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-neutral-800">WA Terkirim</span>
                      <span className="font-bold text-sky-600">94%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div className="h-full w-[94%] rounded-full bg-sky-500" />
                    </div>
                    <p className="mt-1 text-[10px] text-neutral-500">Dibantu 3 panitia via /share</p>
                  </div>
                </div>
              </div>

              {/* Center iPhone Frame */}
              <div className="mx-auto w-[260px] rounded-t-[36px] border-[6px] border-b-0 border-[#111315] bg-[#111315] p-1.5 shadow-2xl">
                <div className="overflow-hidden rounded-t-[28px] bg-white">
                  {/* Dynamic Island */}
                  <div className="bg-gradient-to-b from-[#1E7AD2] to-[#3DA2EC] px-4 pt-3 pb-5 text-white">
                    <div className="mx-auto mb-3 h-4 w-20 rounded-full bg-black/80" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-white/80">The Wedding of</p>
                    <p className="mt-1 text-2xl font-semibold italic" style={EDITORIAL_SERIF}>
                      Angel &amp; Anton
                    </p>
                    <p className="mt-0.5 text-[10px] text-white/85">Minggu, 24 Mei 2026 · Jakarta</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <span className="rounded-full bg-white py-1.5 text-[10px] font-bold text-[#111315]">
                        Buka Undangan
                      </span>
                      <span className="rounded-full bg-white/20 py-1.5 text-[10px] font-semibold text-white">
                        QR E-Pass
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 text-left">
                    <div className="flex items-center justify-between text-[10px] text-neutral-500">
                      <span className="font-semibold text-neutral-800">Tamu Baru Membuka</span>
                      <span>Lihat semua</span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      {[
                        { name: 'Budi', avatar: '/images/guests/budi.jpg' },
                        { name: 'Siti', avatar: '/images/guests/siti.jpg' },
                        { name: 'Ahmad', avatar: '/images/guests/ahmad.jpg' },
                        { name: 'Rina', avatar: '/images/guests/rina.jpg' },
                        { name: 'Dani', avatar: '/images/guests/dani.jpg' },
                      ].map((g) => (
                        <div key={g.name} className="flex flex-col items-center gap-1">
                          <img
                            src={g.avatar}
                            alt={g.name}
                            className="h-8 w-8 rounded-full border border-neutral-200 object-cover object-top shadow-2xs"
                          />
                          <span className="text-[9px] text-neutral-500">{g.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Floating Card: Aktivitas Tamu */}
              <div className="mb-8 hidden rounded-2xl border border-white/60 bg-white/92 p-4 text-left shadow-xl backdrop-blur-md md:block">
                <p className="text-[11px] font-bold text-neutral-800">Aktivitas Tamu Live</p>
                <div className="mt-3 space-y-2.5 text-[11px]">
                  {[
                    { name: 'Budi Santoso', status: 'Konfirmasi Hadir (2 org)', badge: 'Hadir', color: 'text-emerald-600' },
                    { name: 'Siti Rahmawati', status: 'Mengirim Stiker Barakallah', badge: 'Ucapan', color: 'text-sky-600' },
                    { name: 'Ahmad Fauzi', status: 'Check-in via QR Code', badge: 'QR OK', color: 'text-violet-600' },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-2 rounded-xl bg-[#F6F8FB] px-2.5 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-neutral-800">{item.name}</p>
                        <p className="truncate text-[10px] text-neutral-500">{item.status}</p>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold ${item.color}`}>{item.badge}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          2. ABOUT SAISFI + 3 BENTO CARDS (Matches Finexa About Section)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="tentang" className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
          <span>/ Tentang SAISFI /</span>
          <span>© {new Date().getFullYear()} SAISFI · Undangan Digital Indonesia</span>
        </div>

        <h2 className="mt-6 max-w-4xl text-2xl font-semibold leading-snug tracking-tight text-[#111315] sm:text-4xl">
          <span className="inline-flex items-center gap-2">
            SAISFI
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9F95F] align-middle text-[#111315]">
              <Heart size={14} className="fill-current" />
            </span>
          </span>{' '}
          adalah platform undangan pernikahan digital yang mempermudah persiapan hari bahagiamu.{' '}
          <span className="font-normal text-neutral-400">
            Dari desain elegan, impor daftar tamu, hingga QR check-in di lokasi — semua rapi dan tanpa ribet.
          </span>
        </h2>

        {/* 3 Editorial Bento Cards */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {/* Card 1: Generated Photo Card */}
          <div className="relative min-h-[290px] overflow-hidden rounded-[26px] bg-sky-100">
            <img
              src="/images/couple-phone.jpg"
              alt="Pasangan melihat undangan digital SAISFI di smartphone"
              className="h-full w-full object-cover"
            />
            <div className="absolute right-3 bottom-3 left-3 rounded-2xl bg-white/95 p-4 shadow-md backdrop-blur-xs">
              <p className="text-2xl font-extrabold text-[#111315]">12 Tema</p>
              <p className="mt-1 text-xs text-neutral-500">
                Koleksi desain terbaru dengan aset bunga &amp; amplop PNG transparan yang elegan.
              </p>
            </div>
          </div>

          {/* Card 2: Satisfaction 100% + Avatars + Editorial Quote */}
          <div className="flex flex-col justify-between rounded-[26px] border border-neutral-100 bg-[#F7F9FC] p-6">
            <div>
              <p className="text-xs font-medium text-neutral-500">Kepuasan Pasangan</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#111315]">100%</p>
              <div className="mt-4 flex -space-x-2">
                {['/images/testi-1.jpg', '/images/testi-2.jpg', '/images/couple-phone.jpg'].map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt="Pasangan SAISFI"
                    className="h-9 w-9 rounded-full border-2 border-white object-cover"
                  />
                ))}
                <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#D9F95F] text-[10px] font-bold text-[#111315]">
                  500+
                </span>
              </div>
            </div>

            <p className="mt-6 text-base leading-relaxed text-neutral-700">
              &ldquo;Semua urusan undangan di{' '}
              <span className="italic font-semibold text-[#111315]" style={EDITORIAL_SERIF}>
                satu tempat
              </span>{' '}
              membuat sebar link ke ratusan tamu jauh lebih{' '}
              <span className="italic font-semibold text-[#111315]" style={EDITORIAL_SERIF}>
                simpel dan bebas stres.
              </span>
              &rdquo;
            </p>
          </div>

          {/* Card 3: Stats + Dark Footer Pill */}
          <div className="flex flex-col justify-between overflow-hidden rounded-[26px] border border-neutral-100 bg-[#F7F9FC] p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold tracking-tight">SAISFI</span>
                <Link
                  to="/contoh"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111315] shadow-xs hover:bg-[#D9F95F]"
                >
                  <ArrowUpRight size={14} />
                </Link>
              </div>

              <div className="mt-8">
                <p className="text-xs text-neutral-500">Undangan &amp; Tamu Tersebar</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-3xl font-extrabold tracking-tight text-[#111315]">10.000+</p>
                  <span className="rounded-full bg-[#111315] px-2 py-0.5 text-[10px] font-bold text-[#D9F95F]">
                    Aktif
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between rounded-2xl bg-[#111315] p-3 text-white">
              <div>
                <p className="text-[10px] text-neutral-400">Mulai dari</p>
                <p className="text-base font-bold">Rp 50.000</p>
              </div>
              <AppLink
                to="/login"
                className="inline-flex items-center gap-1 rounded-xl bg-[#D9F95F] px-3.5 py-2 text-xs font-bold text-[#111315] hover:brightness-95"
              >
                Coba Gratis <ArrowUpRight size={13} />
              </AppLink>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          3. CORE FEATURES (Left Interactive List + Right Sky-Blue Framed Preview)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="fitur" className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs text-neutral-400">/ Fitur Utama /</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Dirancang untuk Pasangan{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                dan
              </span>{' '}
              Panitia Acara
            </h2>

            <div className="mt-8 divide-y divide-neutral-100">
              {CORE_FEATURES.map((feat, idx) => {
                const active = activeCoreIdx === idx
                const Icon = feat.icon
                return (
                  <button
                    key={feat.title}
                    type="button"
                    onClick={() => setActiveCoreIdx(idx)}
                    className="flex w-full items-start gap-3.5 py-4 text-left transition"
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                        active ? 'bg-[#D9F95F] text-[#111315]' : 'bg-[#F5F7FA] text-neutral-500'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <div>
                      <p className={`text-sm font-bold ${active ? 'text-[#111315]' : 'text-neutral-600'}`}>
                        {feat.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-500">{feat.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            <AppLink
              to="/login"
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#111315] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              Coba Builder Sekarang <ArrowUpRight size={14} />
            </AppLink>
          </div>

          {/* Right Sky-Blue Framed Showcase + Acid-Lime Floating Insight Card */}
          <div className="relative pb-8 pl-4 sm:pl-10">
            <div className="rounded-[28px] border-[6px] border-[#9AD2FC] bg-white p-5 shadow-xl shadow-sky-200/40">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800">Status Tamu &amp; Check-in</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Real-time Sync
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { code: 'TAMU-01', name: 'Bapak Budi Santoso', group: 'VIP Keluarga', status: 'Check-in QR', tone: 'bg-emerald-50 text-emerald-700' },
                  { code: 'TAMU-02', name: 'Ibu Siti Rahmawati', group: 'Rekan Kerja', status: 'Hadir (2 org)', tone: 'bg-sky-50 text-sky-700' },
                  { code: 'TAMU-03', name: 'Mas Ahmad Fauzi', group: 'Sahabat', status: 'WA Terkirim', tone: 'bg-amber-50 text-amber-700' },
                ].map((row) => (
                  <div
                    key={row.code}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-[#F9FBFE] px-3.5 py-3 text-xs"
                  >
                    <div>
                      <p className="font-mono text-[10px] text-neutral-400">{row.code}</p>
                      <p className="font-bold text-neutral-900">{row.name}</p>
                      <p className="text-[10px] text-neutral-500">{row.group}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${row.tone}`}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Overlapping Acid-Lime Mini Metric Card */}
            <div className="absolute bottom-0 left-0 w-44 rounded-2xl border-[4px] border-[#D9F95F] bg-white p-3.5 shadow-lg">
              <p className="text-[10px] font-medium text-neutral-500">Tingkat Buka Undangan</p>
              <p className="mt-0.5 text-2xl font-extrabold text-[#111315]">94%</p>
              <svg viewBox="0 0 120 32" className="mt-1.5 h-7 w-full fill-none stroke-[#111315]" strokeWidth="2.5">
                <path d="M2 26 C22 24, 30 12, 48 16 C66 20, 82 6, 118 4" strokeLinecap="round" />
              </svg>
              <p className="text-[10px] font-semibold text-emerald-600">Terpantau otomatis</p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          4. INTERACTIVE WA & EVENT SHOWCASE (Matches Finexa "Achieve Goals")
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F9FF] via-white to-white py-20">
        <div className="mx-auto max-w-5xl px-5">
          <div className="text-center">
            <p className="text-xs text-neutral-400">/ Personalisasi &amp; Sebar /</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Wujudkan Momen{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                Pernikahan
              </span>{' '}
              Penuh Kesan
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Setiap tamu mendapat nama &amp; link khusus secara otomatis. Coba ketik nama tamu di bawah untuk melihat hasilnya!
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Left Interactive Personal Link Generator Card */}
            <div className="rounded-[26px] border border-sky-100 bg-white p-6 shadow-lg shadow-sky-100/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800">Simulasi Link Tamu Personal</span>
                <span className="rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
                  Live Demo
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="text-[11px] font-medium text-neutral-500">Ketik Nama Tamu</span>
                  <input
                    type="text"
                    value={sampleGuest}
                    onChange={(e) => setSampleGuest(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#111315] focus:border-sky-400 focus:outline-none"
                  />
                </label>

                <div className="rounded-xl border border-dashed border-sky-200 bg-[#F4F9FF] p-3.5 text-xs">
                  <p className="text-[11px] text-neutral-500">Preview Pesan WhatsApp:</p>
                  <p className="mt-1.5 leading-relaxed text-neutral-800">
                    Kepada Yth. <strong>{sampleGuest || 'Tamu Undangan'}</strong>, kami mengundang Anda menghadiri acara pernikahan kami:
                  </p>
                  <p className="mt-1 font-mono text-[11px] font-semibold text-sky-700 break-all">
                    https://saisfi.my.id/rizka-aal/{sampleSlug}
                  </p>
                </div>

                <AppLink
                  to="/login"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#111315] py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  <Send size={13} /> Buat Daftar Tamu Kamu
                </AppLink>
              </div>
            </div>

            {/* Right Schedule & Unlimited Guest Card */}
            <div className="flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between rounded-[24px] border border-sky-100 bg-white p-5 shadow-md shadow-sky-100/40">
                <div>
                  <p className="text-xs text-neutral-500">Kuota Penerima Undangan</p>
                  <p className="mt-1 text-3xl font-extrabold text-[#111315]">Unlimited</p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D9F95F] text-[#111315]">
                  <Users size={22} />
                </span>
              </div>

              <div className="rounded-[24px] border border-sky-100 bg-white p-5 shadow-md shadow-sky-100/40">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-800">
                    <CalendarDays size={14} className="text-sky-600" /> Rangkaian Acara &amp; Pengingat
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600">Save to Calendar</span>
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl bg-[#F7F9FC] px-3.5 py-2.5">
                    <div>
                      <p className="font-bold text-neutral-900">Akad Nikah</p>
                      <p className="text-[10px] text-neutral-500">Masjid Agung · 08.00 – 10.00 WIB</p>
                    </div>
                    <span className="rounded-lg bg-[#D9F95F] px-2 py-0.5 text-[10px] font-bold">WIB</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#F7F9FC] px-3.5 py-2.5">
                    <div>
                      <p className="font-bold text-neutral-900">Resepsi &amp; Live Streaming</p>
                      <p className="text-[10px] text-neutral-500">Grand Ballroom · 11.00 – 14.00 WIB</p>
                    </div>
                    <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">Live</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          5. 3 SIMPLE STEPS (Matches Finexa "Simple Steps to Smarter Finance")
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="cara-kerja" className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-neutral-400">/ Cara Kerja /</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Langkah Mudah Menuju{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                Undangan Impian
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-xs text-neutral-500">
            Tanpa keahlian coding atau desain. Semua proses bisa selesai dalam 5 menit dari HP maupun laptop.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Pilih Tema & Isi Data',
              desc: 'Daftar gratis dengan Google, pilih tema favorit, lalu isi data mempelai, jadwal acara, & galeri di Builder.',
              preview: (
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-lg bg-[#F5F8FC] px-3 py-2 text-[11px]">
                    <span className="font-semibold">Dusty Blue Floral</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4A7094]" />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <span className="rounded-lg bg-[#D9F95F] py-1.5 text-center font-bold">Auto Scroll</span>
                    <span className="rounded-lg bg-[#111315] py-1.5 text-center font-semibold text-white">Musik Preset</span>
                  </div>
                </div>
              ),
            },
            {
              step: '02',
              title: 'Impor Tamu & Sebar WA',
              desc: 'Unggah daftar tamu dari Excel atau tambah manual, lalu kirim satu per satu atau bagikan ke panitia.',
              preview: (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold">250 Tamu Diimpor</span>
                    <span className="text-emerald-600 font-bold">Excel ✓</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                    <div className="h-full w-4/5 rounded-full bg-sky-500" />
                  </div>
                  <p className="text-[10px] text-neutral-500">1 klik kirim link personal via WhatsApp</p>
                </div>
              ),
            },
            {
              step: '03',
              title: 'Pantau RSVP & Check-in QR',
              desc: 'Terima konfirmasi kehadiran & stiker doa, balas ucapan tamu, dan scan QR E-Pass saat hari-H.',
              preview: (
                <div className="flex items-center justify-between rounded-xl bg-[#D9F95F]/45 px-3 py-2.5">
                  <div>
                    <p className="text-[11px] font-bold text-[#111315]">QR E-Pass Aktif</p>
                    <p className="text-[10px] text-neutral-700">Scan cepat di meja resepsi</p>
                  </div>
                  <QrCode size={24} className="text-[#111315]" />
                </div>
              ),
            },
          ].map((item) => (
            <div key={item.step} className="flex flex-col">
              <div className="rounded-[24px] border-[4px] border-[#9AD2FC] bg-white p-5 shadow-md shadow-sky-100/40">
                <span className="mb-3 inline-block rounded-full bg-[#F4F6FA] px-2.5 py-0.5 font-mono text-[10px] font-bold text-neutral-500">
                  STEP {item.step}
                </span>
                {item.preview}
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111315]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          6. PILIHAN TEMPLATE
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="template" className="bg-[#F7FAFE] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs text-neutral-400">/ Koleksi Tema /</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Desain Elegan Siap{' '}
                <span className="italic font-normal" style={EDITORIAL_SERIF}>
                  Dikustomisasi
                </span>
              </h2>
            </div>
            <Link
              to="/contoh"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#111315] hover:bg-neutral-50"
            >
              Buka Semua Demo Live <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-neutral-200/80 bg-white p-4 shadow-xs transition hover:-translate-y-1 hover:shadow-md"
              >
                <div>
                  <div
                    className="relative flex h-56 flex-col items-center justify-between overflow-hidden rounded-2xl px-4 pt-14 pb-4 text-center"
                    style={{
                      backgroundColor: tpl.defaultTheme.background,
                      color: tpl.defaultTheme.primary,
                    }}
                  >
                    {/* Bingkai hairline dalam */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2.5 rounded-xl border"
                      style={{ borderColor: `color-mix(in srgb, ${tpl.defaultTheme.primary} 26%, transparent)` }}
                    />

                    {/* Ornamen bunga terkendali di zona paling atas (tidak menabrak judul) */}
                    <img
                      src={tpl.floralPng}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-1/2 max-h-12 w-32 -translate-x-1/2 object-contain object-top opacity-90"
                    />

                    <span className="relative z-10 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#111315] shadow-2xs">
                      {tpl.tag}
                    </span>

                    <div className="relative z-10 my-1">
                      <p
                        className="text-[26px] leading-tight font-semibold"
                        style={{ fontFamily: `'${tpl.defaultTheme.fontHeading}', serif` }}
                      >
                        Angel &amp; Anton
                      </p>
                      <p
                        className="mt-1 text-[10px] font-medium tracking-[0.18em] uppercase opacity-85"
                        style={{ color: tpl.defaultTheme.text }}
                      >
                        22 Agustus 2026
                      </p>
                    </div>

                    {/* Swatch palet warna tema */}
                    <div className="relative z-10 flex items-center gap-1.5">
                      {[tpl.defaultTheme.primary, tpl.defaultTheme.secondary, tpl.defaultTheme.surface].map(
                        (sw, idx) => (
                          <span
                            key={idx}
                            className="h-3 w-3 rounded-full border border-black/15 shadow-2xs"
                            style={{ backgroundColor: sw }}
                          />
                        ),
                      )}
                    </div>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#111315]">{tpl.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500">{tpl.description}</p>
                </div>
                <Link
                  to={`/contoh?tema=${tpl.id}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#111315] hover:text-emerald-700"
                >
                  Lihat Preview Live <ArrowUpRight size={13} />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-9 flex flex-col items-center justify-center gap-2 text-center">
            <Link
              to="/contoh"
              className="inline-flex items-center gap-2 rounded-full bg-[#D9F95F] px-6 py-3 text-xs font-bold text-[#111315] shadow-sm transition hover:brightness-95 sm:text-sm"
            >
              Lihat Semua {TEMPLATE_CATALOG.length} Koleksi Tema di Menu Contoh <ArrowUpRight size={15} />
            </Link>
            <p className="text-xs text-neutral-500">
              Masih ada {TEMPLATE_CATALOG.length - FEATURED_TEMPLATES.length} pilihan desain eksklusif lainnya yang siap dicoba secara interaktif.
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          7. TESTIMONIALS WITH GENERATED COUPLE PORTRAITS (Finexa Style)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-neutral-400">/ Testimoni /</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Cerita Nyata{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                dari Pasangan Kami
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-xs text-neutral-500">
            Pengalaman langsung pasangan yang menggunakan SAISFI untuk hari bahagia mereka.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            {
              quote:
                'Fitur bagikan daftar tamu ke panitia sangat membantu! Orang tua dan adik saya bisa ikut kirim undangan WA personal tanpa ribet minta login admin.',
              name: 'Angel & Anton',
              role: 'Paket Platinum · Jakarta',
              photo: '/images/testi-1.jpg',
            },
            {
              quote:
                'Desainnya super bersih, auto scroll dan musiknya lembut banget. Tamu-tamu juga senang kirim stiker doa dan bisa langsung check-in pakai QR Code.',
              name: 'Nadia & Fajar',
              role: 'Paket Gold · Bandung',
              photo: '/images/testi-2.jpg',
            },
          ].map((t) => (
            <div
              key={t.name}
              className="grid overflow-hidden rounded-[26px] border border-neutral-100 bg-[#F7F9FC] sm:grid-cols-[1.2fr_0.9fr]"
            >
              <div className="flex flex-col justify-between p-6">
                <div>
                  <span className="text-3xl font-serif leading-none text-neutral-300">&ldquo;</span>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-800">{t.quote}</p>
                </div>
                <div className="mt-6">
                  <p className="text-sm font-bold text-[#111315]">{t.name}</p>
                  <p className="text-xs text-neutral-500">{t.role}</p>
                </div>
              </div>
              <div className="min-h-[220px]">
                <img src={t.photo} alt={t.name} className="h-full w-full object-cover" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          8. PRICING SECTION (Silver 50k, Gold 100k, Platinum 150k — Finexa Style)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="harga" className="bg-[#F5F8FC] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-center">
            <p className="text-xs text-neutral-400">/ Paket Harga /</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Harga Simpel dan{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                Transparan
              </span>
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-xs text-neutral-500 sm:text-sm">
              Bayar sekali, aktif selamanya. Susun gratis dulu di Builder sebelum memilih paket.
            </p>

            {/* Mode Toggle Pill (Edit Sendiri vs Terima Beres Admin) */}
            <div className="mt-6 inline-flex rounded-full border border-neutral-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setServiceTab('self')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  serviceTab === 'self' ? 'bg-[#111315] text-white' : 'text-neutral-600'
                }`}
              >
                Edit Sendiri
              </button>
              <button
                type="button"
                onClick={() => setServiceTab('admin')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  serviceTab === 'admin' ? 'bg-[#111315] text-white' : 'text-neutral-600'
                }`}
              >
                Terima Beres Admin
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PAID_PLAN_LIST.map((plan) => {
              const visibleFeatures = pricingExpanded ? plan.features : plan.features.slice(0, 8)
              return (
                <div
                  key={plan.code}
                  className={`flex flex-col justify-between rounded-[26px] border bg-white p-6 shadow-xs transition hover:shadow-lg ${
                    plan.popular ? 'border-[#111315] ring-2 ring-[#D9F95F]' : 'border-neutral-200/80'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#111315]">{plan.name}</span>
                      {plan.popular && (
                        <span className="rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
                          Paling Laris
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold tracking-tight text-[#111315]">
                        {plan.priceLabel}
                      </span>
                      <span className="text-xs text-neutral-400">/ selamanya</span>
                    </div>
                    <p className="mt-2 min-h-[34px] text-xs text-neutral-500">{plan.tagline}</p>

                    <hr className="my-5 border-neutral-100" />
                    <p className="mb-3 text-[11px] font-semibold text-neutral-700">Yang kamu dapatkan:</p>

                    <ul className="space-y-2.5 text-xs">
                      {visibleFeatures.map((f) => (
                        <li key={f.label} className="flex items-start gap-2">
                          {f.included ? (
                            <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                          ) : (
                            <XCircle size={14} className="mt-0.5 shrink-0 text-neutral-300" />
                          )}
                          <span className={f.included ? 'text-neutral-700' : 'text-neutral-400 line-through'}>
                            {f.label}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {plan.features.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setPricingExpanded((v) => !v)}
                        className="mt-4 flex w-full items-center justify-center gap-1 pt-2 text-xs font-semibold text-neutral-500 hover:text-[#111315]"
                      >
                        {pricingExpanded ? (
                          <>
                            Tampilkan Lebih Sedikit <ChevronUp size={14} />
                          </>
                        ) : (
                          <>
                            Tampilkan Lebih Banyak <ChevronDown size={14} />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="mt-6">
                    {serviceTab === 'admin' ? (
                      <a
                        href={waOrderUrl(plan.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold transition ${
                          plan.popular
                            ? 'bg-[#D9F95F] text-[#111315] hover:brightness-95'
                            : 'bg-[#111315] text-white hover:bg-neutral-800'
                        }`}
                      >
                        <MessageCircle size={14} /> Pesan Terima Beres ({plan.name})
                      </a>
                    ) : (
                      <AppLink
                        to="/login"
                        className={`block w-full rounded-xl py-3 text-center text-xs font-bold transition ${
                          plan.popular
                            ? 'bg-[#D9F95F] text-[#111315] hover:brightness-95'
                            : 'bg-[#F3F5F8] text-[#111315] hover:bg-[#111315] hover:text-white'
                        }`}
                      >
                        Pilih Paket {plan.name}
                      </AppLink>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          9. FAQ ACCORDION (Matches Finexa Bottom FAQ Section)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="faq" className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
          <div>
            <p className="text-xs text-neutral-400">/ FAQ /</p>
            <h2 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Pertanyaan yang{' '}
              <span className="italic font-normal" style={EDITORIAL_SERIF}>
                Sering Diajukan
              </span>
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-neutral-500">
              Masih ada pertanyaan lain seputar paket atau layanan Terima Beres? Hubungi tim SAISFI langsung lewat WhatsApp.
            </p>
            <a
              href={waOrderUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              <MessageCircle size={14} /> Tanya Admin via WhatsApp
            </a>
          </div>

          <div className="divide-y divide-neutral-200/80 rounded-[24px] border border-neutral-100 bg-[#F9FBFE] px-6 py-2">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="flex items-center gap-3 text-xs font-bold text-[#111315] sm:text-sm">
                      <span className="font-mono text-[11px] font-semibold text-neutral-400">
                        0{idx + 1}
                      </span>
                      {item.q}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-neutral-700 shadow-xs">
                      {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pl-8 text-xs leading-relaxed text-neutral-600">{item.a}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          10. FITUR TAMBAHAN: VISUAL PAGE BUILDER DRAG & DROP (SETELAH Q&A)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="page-builder" className="bg-[#F5F8FC] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="relative overflow-hidden rounded-[32px] border border-black/[0.06] bg-[#111315] p-6 text-white shadow-xl sm:p-10 lg:p-12">
            {/* Soft Ambient Accents */}
            <div className="pointer-events-none absolute -top-28 -right-20 h-80 w-80 rounded-full bg-[#D9F95F]/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 left-1/4 h-80 w-80 rounded-full bg-[#1E7AD2]/20 blur-3xl" />

            <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.02fr_1.18fr]">
              {/* Left Copy & Highlights */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-3 py-1 text-[11px] font-extrabold text-[#111315]">
                    <Blocks size={13} />
                    Fitur Tambahan · Visual Page Builder
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300">
                    Drag &amp; Drop Tanpa Kode
                  </span>
                </div>

                <h2 className="mt-4 text-3xl leading-[1.15] font-semibold tracking-tight sm:text-4xl">
                  Bangun Landing Page Acara, Produk &amp; Kelas{' '}
                  <span className="italic font-normal text-[#D9F95F]" style={EDITORIAL_SERIF}>
                    Secara Visual
                  </span>
                </h2>

                <p className="mt-3.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  Selain undangan pernikahan digital, akun SAISFI kamu kini dilengkapi{' '}
                  <strong className="font-semibold text-white">Visual Page Builder bergaya Elementor</strong>. Tarik dan
                  susun 28+ elemen siap pakai, sesuaikan tampilan di Desktop, Tablet, maupun HP, lalu tayangkan instan di
                  URL khusus <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#D9F95F]">/p/nama-halaman</code>.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: MousePointerClick,
                      title: '28+ Elemen WYSIWYG',
                      desc: 'Judul, Galeri, Tabel Harga, Countdown, Accordion FAQ, Maps, hingga tombol WA mengambang.',
                    },
                    {
                      icon: Monitor,
                      title: 'Responsif 3 Perangkat',
                      desc: 'Atur ukuran teks, kolom, & jarak khusus untuk layar Desktop, Tablet, dan Smartphone.',
                    },
                    {
                      icon: FolderHeart,
                      title: 'Simpan & Ekspor Template',
                      desc: 'Simpan desain halaman atau blok favorit menjadi template pribadi & ekspor/impor file JSON.',
                    },
                    {
                      icon: FileSpreadsheet,
                      title: 'Form & Ekspor CSV',
                      desc: 'Kumpulkan pendaftaran pengunjung langsung ke dashboard lengkap dengan unduhan CSV & WA.',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5 transition hover:border-[#D9F95F]/40 hover:bg-white/[0.06]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
                          <item.icon size={14} />
                        </span>
                        <h3 className="text-xs font-bold text-white">{item.title}</h3>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <AppLink
                    to={session ? '/pages' : '/login'}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D9F95F] px-6 py-3 text-xs font-extrabold text-[#111315] shadow-sm transition hover:brightness-95 sm:text-sm"
                  >
                    Buka Visual Page Builder <ArrowUpRight size={16} />
                  </AppLink>
                  <Link
                    to="/contoh?tab=halaman"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    Lihat Demo Template Halaman
                  </Link>
                </div>
              </div>

              {/* Right Interactive-Style 3-Panel Editor Mockup */}
              <div className="rounded-[24px] border border-white/15 bg-[#F6F8FB] p-2.5 text-[#111315] shadow-2xl sm:p-3.5">
                {/* Mockup Top Bar */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-black/[0.05] bg-white px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D9F95F] text-[#111315]">
                      <Heart size={12} className="fill-[#111315]" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold leading-none">Kelas Desain Florist</p>
                      <p className="mt-0.5 text-[9px] text-neutral-400">/p/kelas-florist · Tersimpan</p>
                    </div>
                  </div>

                  <div className="hidden items-center gap-1 rounded-full bg-[#F6F8FB] p-0.5 sm:flex">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-2 py-0.5 text-[9px] font-bold text-white">
                      <Monitor size={10} /> Desktop
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-semibold text-neutral-500">
                      <Tablet size={10} /> Tablet
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-semibold text-neutral-500">
                      <Smartphone size={10} /> HP
                    </span>
                  </div>

                  <span className="rounded-full bg-[#D9F95F] px-2.5 py-1 text-[10px] font-extrabold text-[#111315]">
                    Tayangkan
                  </span>
                </div>

                {/* Mockup 3 Panels */}
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[0.82fr_1.45fr_0.88fr]">
                  {/* Panel Kiri: Pustaka Elemen */}
                  <div className="rounded-2xl border border-black/[0.05] bg-white p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>Pustaka Elemen</span>
                      <span className="rounded bg-[#D9F95F]/40 px-1.5 py-0.5 text-[9px] text-[#111315]">28+</span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {[
                        { label: 'Judul H1', active: false },
                        { label: 'Tombol CTA', active: true },
                        { label: 'Tabel Harga', active: false },
                        { label: 'Form Data', active: false },
                        { label: 'Galeri Foto', active: false },
                        { label: 'Timer Acara', active: false },
                      ].map((el) => (
                        <div
                          key={el.label}
                          className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center ${
                            el.active
                              ? 'border-[#1E7AD2] bg-[#D9F95F]/30 font-bold text-[#111315]'
                              : 'border-neutral-200/80 bg-[#F6F8FB] text-neutral-600'
                          }`}
                        >
                          <GripVertical size={11} className={el.active ? 'text-[#1E7AD2]' : 'text-neutral-400'} />
                          <span className="mt-1 text-[9px] leading-tight">{el.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Panel Tengah: Kanvas WYSIWYG */}
                  <div className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-3.5 shadow-2xs">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#D9F95F] px-2 py-0.5 text-[9px] font-bold text-[#111315]">
                          Batch Eksklusif · Kuota 30 Peserta
                        </span>
                        <span className="rounded-full bg-[#1E7AD2] px-2 py-0.5 text-[8px] font-bold text-white">
                          Section Hero · 2K
                        </span>
                      </div>

                      <div className="mt-2.5 rounded-xl p-2.5 ring-2 ring-[#1E7AD2]">
                        <p
                          className="text-sm leading-snug font-bold text-[#111315]"
                          style={EDITORIAL_SERIF}
                        >
                          Workshop Merangkai Bunga Pernikahan Modern
                        </p>
                        <p className="mt-1 text-[10px] leading-relaxed text-neutral-500">
                          Belajar langsung bersama mentor profesional lengkap dengan sertifikat &amp; starter kit.
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <span className="rounded-full bg-[#D9F95F] px-3 py-1 text-[9px] font-extrabold text-[#111315]">
                            Daftar Sekarang
                          </span>
                          <span className="rounded-full border border-neutral-200 px-2.5 py-1 text-[9px] font-semibold text-neutral-600">
                            Lihat Silabus
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Drop Indicator Preview */}
                    <div className="mt-3 rounded-xl border border-dashed border-[#1E7AD2] bg-[#1E7AD2]/[0.05] px-2.5 py-2 text-center text-[9px] font-semibold text-[#1E7AD2]">
                      + Lepaskan elemen atau sisipkan Blok Template di sini
                    </div>
                  </div>

                  {/* Panel Kanan: Properti Real-time */}
                  <div className="rounded-2xl border border-black/[0.05] bg-white p-2.5">
                    <div className="flex items-center gap-1 text-[10px] font-bold">
                      <SlidersHorizontal size={11} className="text-[#1E7AD2]" />
                      <span>Gaya &amp; Warna</span>
                    </div>

                    <div className="mt-2 grid grid-cols-3 rounded-lg bg-[#F6F8FB] p-0.5 text-center text-[8px] font-bold">
                      <span className="py-1 text-neutral-500">Konten</span>
                      <span className="rounded-md bg-[#111315] py-1 text-white">Gaya</span>
                      <span className="py-1 text-neutral-500">Lanjutan</span>
                    </div>

                    <div className="mt-2.5 space-y-2.5">
                      <div>
                        <p className="text-[9px] font-semibold text-neutral-500">Token Warna SAISFI</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          {[
                            { hex: '#D9F95F', active: true },
                            { hex: '#1E7AD2', active: false },
                            { hex: '#111315', active: false },
                            { hex: '#059669', active: false },
                            { hex: '#F6F8FB', active: false },
                          ].map((sw) => (
                            <span
                              key={sw.hex}
                              className={`h-4 w-4 rounded-full border border-black/15 ${
                                sw.active ? 'ring-2 ring-[#1E7AD2] ring-offset-1' : ''
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[9px] text-neutral-500">
                          <span>Radius Sudut</span>
                          <span className="font-bold text-[#111315]">24px</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-neutral-200">
                          <div className="h-1.5 w-3/4 rounded-full bg-[#1E7AD2]" />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[9px] text-neutral-500">
                          <span>Padding Vertikal</span>
                          <span className="font-bold text-[#111315]">56px</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-neutral-200">
                          <div className="h-1.5 w-2/3 rounded-full bg-[#059669]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          11. FOOTER
      ═══════════════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-neutral-100 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
                <Heart size={15} className="fill-current" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">SAISFI</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-neutral-500">
              <Link to="/contoh" className="hover:text-[#111315]">Contoh</Link>
              <a href="#harga" className="hover:text-[#111315]">Harga</a>
              <a href="#faq" className="hover:text-[#111315]">FAQ</a>
              <a href="#page-builder" className="hover:text-[#111315]">Page Builder</a>
              <Link to="/syarat-ketentuan" className="hover:text-[#111315]">Syarat &amp; Ketentuan</Link>
              <Link to="/kebijakan-privasi" className="hover:text-[#111315]">Kebijakan Privasi</Link>
              <AppLink to="/login" className="hover:text-[#111315]">Masuk</AppLink>
            </div>
          </div>

          <div className="mt-8 border-t border-neutral-100 pt-7">
            <p className="text-center text-[11px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
              Metode Pembayaran Didukung
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-7 gap-y-4 sm:gap-x-9">
              {[
                { name: 'QRIS', src: '/assets/payments/qris.svg', h: 'h-5' },
                { name: 'BCA', src: '/assets/payments/bca.svg', h: 'h-4' },
                { name: 'BRI', src: '/assets/payments/bri.svg', h: 'h-[18px]' },
                { name: 'BNI', src: '/assets/payments/bni.svg', h: 'h-4' },
                { name: 'Mandiri', src: '/assets/payments/mandiri.svg', h: 'h-[19px]' },
                { name: 'GoPay', src: '/assets/payments/gopay.svg', h: 'h-[18px]' },
                { name: 'OVO', src: '/assets/payments/ovo.svg', h: 'h-4' },
                { name: 'DANA', src: '/assets/payments/dana.svg', h: 'h-[18px]' },
              ].map((m) => (
                <img
                  key={m.name}
                  src={m.src}
                  alt={m.name}
                  title={m.name}
                  loading="lazy"
                  className={`${m.h} w-auto object-contain grayscale contrast-125 opacity-45 transition duration-200 select-none hover:opacity-80`}
                />
              ))}
            </div>
          </div>

          <div className="mt-7 border-t border-neutral-100 pt-6 text-center text-xs text-neutral-400">
            © {new Date().getFullYear()} SAISFI · Platform Undangan Pernikahan Digital Indonesia
          </div>
        </div>
      </footer>
    </div>
  )
}
