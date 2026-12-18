import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Briefcase,
  Heart,
  Layers,
  LayoutTemplate,
  Link as LinkIcon,
  MailOpen,
  MessageCircle,
  Sparkles,
  Star,
  Store,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuthCallbackRedirect } from '@/hooks/useAuthCallbackRedirect'
import Carousel3D from '@/pages/landing/Carousel3D'
import Faq from '@/pages/landing/Faq'
import type { FaqEntry } from '@/pages/landing/Faq'
import { HERO_CARDS } from '@/pages/landing/heroCards'
import { DARK_CTA_STYLE, HERO_SKY_STYLE, SANS, SERIF, SiteFooter, SiteNav } from '@/pages/landing/SiteChrome'

const ADMIN_WA = '6289507928529'

const strong = (t: string) => <strong className="font-semibold text-slate-900">{t}</strong>

const FAQ: FaqEntry[] = [
  {
    q: 'Apa perbedaan SAISFI Invitation dan SAISFI Page?',
    a: (
      <>
        {strong('SAISFI Invitation')} dirancang khusus untuk undangan digital (pernikahan, aqiqah, wisuda, dan acara spesial) lengkap dengan RSVP real-time, nama tamu personal, QR Check-in, dan amplop digital. Sementara {strong('SAISFI Page')} adalah page builder untuk membuat landing page bisnis, katalog UMKM, pendaftaran event, dan link-in-bio.
      </>
    ),
  },
  {
    q: 'Apakah perlu keahlian coding atau desain untuk memakainya?',
    a: 'Tidak perlu sama sekali. Semua tema di SAISFI sudah siap pakai dan otomatis responsif di HP maupun desktop. Kamu cukup pilih template, ganti teks serta foto, lalu langsung publikasikan.',
  },
  {
    q: 'Berapa lama proses pembuatan hingga siap disebarkan?',
    a: 'Rata-rata hanya butuh sekitar 5–10 menit. Begitu selesai mengisi detail acara atau konten halaman, tautan langsung aktif saat itu juga dan bisa langsung dibagikan ke WhatsApp atau media sosial.',
  },
  {
    q: 'Apakah bisa memakai link saisfi.my.id atau custom domain sendiri?',
    a: <>Ya, kamu otomatis mendapatkan link rapi seperti {strong('saisfi.my.id/namamu')} secara gratis. Untuk kebutuhan branding bisnis di paket tertentu, tersedia juga dukungan custom domain sendiri.</>,
  },
  {
    q: 'Apakah data undangan atau isi halaman masih bisa diedit setelah publish?',
    a: 'Bisa kapan saja tanpa batas revisi. Setiap perubahan teks, jadwal, foto, maupun produk akan langsung diperbarui secara real-time tanpa mengubah link yang sudah kamu sebarkan.',
  },
  {
    q: 'Bagaimana cara pembayaran dan aktivasi akun di SAISFI?',
    a: (
      <>
        Kamu bisa mulai mencoba secara gratis terlebih dahulu. Saat siap upgrade ke paket lengkap di{' '}
        <Link to="/invitation" className="font-semibold text-sky-600 hover:underline">SAISFI Invitation</Link> atau{' '}
        <Link to="/page" className="font-semibold text-sky-600 hover:underline">SAISFI Page</Link>, pembayaran mendukung QRIS, transfer bank, serta e-wallet dengan aktivasi otomatis dalam hitungan detik.
      </>
    ),
  },
]

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 inline-flex items-center gap-2 text-xs font-bold tracking-widest text-slate-500 uppercase">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
      <span>{children}</span>
    </div>
  )
}

function Bullet({ title, children, tone }: { title: string; children: ReactNode; tone: 'lime' | 'sky' }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          tone === 'lime' ? 'bg-[#D2F865]/50 text-[#0B1115]' : 'bg-sky-100 text-sky-900'
        }`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
      </span>
      <div className="text-sm text-slate-900">
        <strong className="font-bold">{title}</strong>
        <span className="text-slate-500"> — {children}</span>
      </div>
    </li>
  )
}

export default function LandingPage() {
  const { session, redirecting } = useAuthCallbackRedirect()
  const loggedIn = !!session

  if (redirecting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-white text-slate-900 antialiased selection:bg-[#D2F865]" style={SANS}>
      {/* 1. HERO */}
      <div className="mx-auto max-w-[1440px] p-2.5 sm:p-4 lg:p-5">
        <header className="relative overflow-hidden rounded-[28px] shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] sm:rounded-[34px]" style={HERO_SKY_STYLE}>
          <div className="pointer-events-none absolute -bottom-16 -left-20 h-56 w-96 rounded-full bg-white/45 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-12 h-56 w-96 rounded-full bg-white/45 blur-3xl" />

          <SiteNav loggedIn={loggedIn} />

          <div className="relative z-20 mx-auto max-w-5xl px-4 pt-10 pb-2 text-center sm:px-6 sm:pt-14 sm:pb-4">
            <h1 className="text-[28px] leading-[1.12] font-extrabold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(10,116,218,0.35)] sm:text-[clamp(1.75rem,4.6vw,3.375rem)] sm:leading-[1.08]">
              Satu Platform untuk
              <span className="mt-1 block sm:whitespace-nowrap">
                Undangan Digital dan{' '}
                <span className="whitespace-nowrap">Landing Page</span>
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed font-medium text-white/95 sm:mt-5 sm:text-base lg:text-[17px]">
              SAISFI kini menghadirkan dua fitur utama dalam satu web: <strong className="font-bold text-white">SAISFI Invitation</strong> untuk undangan digital interaktif dan <strong className="font-bold text-white">SAISFI Page</strong> untuk landing page dan bio link bisnis tanpa coding.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
              <Link
                to="/invitation"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-[#0B1115]/35 px-6 py-3.5 text-xs font-bold tracking-wider text-white uppercase backdrop-blur-md transition-all hover:bg-[#0B1115]/50 sm:text-sm"
              >
                Lihat Invitation
              </Link>
              <Link
                to="/page"
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#D2F865] py-2 pr-2 pl-6 text-xs font-extrabold tracking-wider text-[#0B1115] uppercase shadow-[0_20px_44px_-12px_rgba(11,17,21,0.24)] transition-all hover:-translate-y-0.5 hover:bg-[#C4EE4E] sm:text-sm"
              >
                <span>Lihat Page Builder</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1115] text-[#D2F865]">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </Link>
            </div>
          </div>

          <div className="relative z-20 mt-1 w-full">
            <Carousel3D cards={HERO_CARDS} />
            <div className="px-4 pb-7 text-center sm:pb-9">
              <p className="text-xs font-semibold text-white drop-shadow-[0_1px_6px_rgba(10,116,218,0.45)] sm:text-sm">
                Dipercaya 1.200+ pasangan, kreator &amp; pemilik bisnis
              </p>
              <div className="mt-1.5 flex items-center justify-center gap-1" aria-label="Rating 5 bintang">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-4 w-4 fill-[#D2F865] text-[#D2F865]" />
                ))}
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* Strip kategori */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 text-xs font-semibold text-slate-400 sm:px-6 sm:text-sm lg:px-8">
          {[
            [Heart, 'Pernikahan'],
            [Calendar, 'Aqiqah & Event'],
            [Store, 'UMKM & Kuliner'],
            [Briefcase, 'Kreator & Portofolio'],
            [LinkIcon, 'Link-in-Bio'],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Heart
            return (
              <span key={label as string} className="inline-flex items-center gap-2">
                <I className="h-3.5 w-3.5 text-slate-300" /> {label as string}
              </span>
            )
          })}
        </div>
      </div>

      <main>
        {/* 2. TENTANG + BENTO */}
        <section id="tentang" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>Tentang SAISFI</Eyebrow>
            <h2 className="text-3xl leading-[1.2] font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[44px]">
              Satu ekosistem digital untuk
              <span className="mx-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 align-middle text-white shadow-sm sm:h-10 sm:w-10">
                <MailOpen className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              momen spesial
              <span className="mt-1 block font-bold text-slate-500">
                dan
                <span className="mx-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#D2F865] align-middle text-[#0B1115] shadow-sm sm:h-10 sm:w-10">
                  <LayoutTemplate className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                pertumbuhan bisnis
              </span>
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 md:grid-cols-3">
            <div className="flex min-h-[250px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#0A74DA] to-[#38A3F1] p-6 text-white shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-wider text-white/90 uppercase">SAISFI Hub</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
                  <Layers className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-8 rounded-2xl bg-white p-5 text-slate-900 shadow-sm">
                <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">2 Produk Utama</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
                  Akses <strong className="text-slate-900">SAISFI Invitation</strong> &amp; <strong className="text-slate-900">SAISFI Page</strong> dalam satu ekosistem tanpa pindah platform.
                </p>
              </div>
            </div>

            <div className="flex min-h-[250px] flex-col justify-between rounded-3xl border border-slate-200/80 bg-[#F5F7FA] p-6 sm:p-7">
              <div>
                <p className="text-xs font-semibold text-slate-500">Kemudahan Maksimal</p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-[42px]">100%</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">Tanpa Coding</p>
              </div>
              <div className="mt-6">
                <div className="mb-3 flex items-center -space-x-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-sky-100 text-xs font-bold text-sky-700">A</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#D2F865] text-xs font-bold text-[#0B1115]">D</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#0B1115] text-xs font-bold text-white">R</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
                  &ldquo;Buat undangan pernikahan sekaligus landing page usaha jadi super praktis, cepat, dan langsung online.&rdquo;
                </p>
              </div>
            </div>

            <div className="flex min-h-[250px] flex-col gap-3.5">
              <div className="flex flex-1 flex-col justify-between rounded-3xl bg-[#D2F865] p-6 text-[#0B1115] sm:p-7">
                <p className="text-xs font-bold tracking-wider text-[#0B1115]/70 uppercase">Kecepatan Publikasi</p>
                <div className="mt-3">
                  <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">5 Menit</p>
                  <p className="mt-1 text-xs leading-relaxed font-medium text-[#0B1115]/80 sm:text-sm">
                    Siap tayang dan langsung bisa disebar ke WhatsApp atau media sosial.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#0B1115] px-6 py-4 text-white">
                <span className="text-xs font-semibold text-slate-300">Link Instan</span>
                <span className="text-sm font-extrabold tracking-tight text-[#D2F865]">saisfi.my.id/...</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. DUA PRODUK */}
        <section id="fitur" className="border-y border-slate-200/70 bg-[#F8FAFC] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
              <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-[#D2F865] px-3.5 py-1 text-xs font-bold tracking-wider text-[#0B1115] uppercase">
                Dua Fitur Utama SAISFI
              </span>
              <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
                Pilih Produk Sesuai <span className="text-[1.12em] font-normal italic" style={SERIF}>Kebutuhanmu</span>
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed text-slate-500 sm:text-base">
                Baik untuk acara spesial maupun promosi bisnis, keduanya tersedia lengkap di dalam SAISFI.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
              <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] sm:p-8">
                <div>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#D2F865] px-3.5 py-1.5 text-xs font-extrabold text-[#0B1115]">
                      <MailOpen className="h-3.5 w-3.5" /> Invitation
                    </span>
                    <span className="text-xs font-semibold text-slate-500">SAISFI Invitation</span>
                  </div>
                  <h3 className="text-2xl leading-snug font-extrabold tracking-tight text-slate-900 sm:text-[26px]">Undangan Pernikahan &amp; Acara Digital</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500 sm:text-base">
                    Buat undangan digital elegan yang responsif di semua perangkat, lengkap dengan manajemen tamu modern.
                  </p>
                  <ul className="mt-6 space-y-3.5">
                    <Bullet tone="lime" title="RSVP Real-time">Pantau konfirmasi kehadiran &amp; ucapan tamu secara langsung.</Bullet>
                    <Bullet tone="lime" title="QR Check-in">Pencatatan tamu cepat &amp; rapi saat hari acara berlangsung.</Bullet>
                    <Bullet tone="lime" title="Amplop Digital">Fitur rekening bank &amp; e-wallet salin 1 klik untuk tamu.</Bullet>
                    <Bullet tone="lime" title="Nama Tamu Personal & Sebar WA Otomatis">Kirim undangan lebih personal langsung ke WhatsApp tamu.</Bullet>
                  </ul>
                </div>
                <div className="mt-8 pt-2">
                  <Link to="/invitation" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D2F865] px-6 py-3.5 text-sm font-extrabold text-[#0B1115] shadow-sm transition-all hover:bg-[#C4EE4E] sm:text-base">
                    <span>Buka Halaman Invitation</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] sm:p-8">
                <div>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#0B1115] px-3.5 py-1.5 text-xs font-extrabold text-white">
                      <LayoutTemplate className="h-3.5 w-3.5 text-[#D2F865]" /> Page
                    </span>
                    <span className="text-xs font-semibold text-slate-500">SAISFI Page</span>
                  </div>
                  <h3 className="text-2xl leading-snug font-extrabold tracking-tight text-slate-900 sm:text-[26px]">Landing Page &amp; Link-in-Bio Instan</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500 sm:text-base">
                    Bangun halaman web profesional untuk bisnis, UMKM, kelas online, pendaftaran event, dan portofolio tanpa coding.
                  </p>
                  <ul className="mt-6 space-y-3.5">
                    <Bullet tone="sky" title="Template Siap Pakai">Desain modern untuk promosi produk, jasa, kelas, dan bio link.</Bullet>
                    <Bullet tone="sky" title="Integrasi Tombol WhatsApp">Arahkan calon pembeli langsung chat WA dengan pesan otomatis.</Bullet>
                    <Bullet tone="sky" title="Katalog Produk & Event">Tampilkan daftar produk, harga, hingga form pendaftaran peserta.</Bullet>
                    <Bullet tone="sky" title="Analitik Klik & Pengunjung">Pantau performa halaman dan jumlah klik tombol CTA secara langsung.</Bullet>
                  </ul>
                </div>
                <div className="mt-8 pt-2">
                  <Link to="/page" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0B1115] px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-slate-800 sm:text-base">
                    <span>Buka Halaman Page</span>
                    <ArrowRight className="h-4 w-4 text-[#D2F865]" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 4. CARA KERJA */}
        <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <Eyebrow>Cara Kerja</Eyebrow>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Tiga Langkah Mudah <span className="text-[1.12em] font-normal italic" style={SERIF}>Langsung Online</span>
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-500 sm:text-base">Proses cepat dan simpel untuk membuat undangan digital maupun halaman web di SAISFI.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              ['01', 'Pilih Fitur (Invitation atau Page)', 'Tentukan produk sesuai kebutuhanmu, lalu pilih tema siap pakai yang paling cocok.'],
              ['02', 'Kustomisasi Instan', 'Ubah teks, unggah foto, atur jadwal acara, katalog produk, hingga tombol WhatsApp tanpa coding.'],
              ['03', 'Publikasikan & Sebarkan', 'Tautan saisfi.my.id langsung aktif dan siap dibagikan ke tamu atau pelanggan.'],
            ].map(([n, t, d]) => (
              <div key={n} className="rounded-3xl border border-slate-200/80 bg-[#F8FAFC] p-6 sm:p-7">
                <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#D2F865] text-sm font-extrabold text-[#0B1115]">{n}</span>
                <h3 className="text-lg font-bold text-slate-900">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. FAQ */}
        <section id="faq" className="scroll-mt-4 border-t border-slate-200/70 bg-[#F8FAFC] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:sticky lg:top-24 lg:col-span-4">
                <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs font-bold tracking-wider text-slate-900 uppercase shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-[#D2F865] ring-2 ring-[#D2F865]/40" /> Pertanyaan Umum
                </span>
                <h2 className="text-3xl leading-[1.18] font-extrabold tracking-tight text-slate-900 sm:text-[34px]">Pertanyaan yang Sering Diajukan</h2>
                <p className="mt-3.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  Jawaban singkat seputar fitur {strong('SAISFI Invitation')} &amp; {strong('SAISFI Page')}, proses pembuatan, hingga aktivasi.
                </p>
                <div className="mt-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <p className="text-sm font-bold text-slate-900">Masih ada pertanyaan lain?</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">Tim kami siap membantu memilihkan fitur terbaik untuk acara atau bisnismu.</p>
                  <a
                    href={`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent('Halo Admin SAISFI, saya ingin bertanya seputar layanan SAISFI.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0B1115] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#D2F865]" />
                    <span>Tanya via WhatsApp</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </a>
                </div>
              </div>
              <div className="lg:col-span-8">
                <Faq items={FAQ} />
              </div>
            </div>
          </div>
        </section>

        {/* 6. CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="rounded-3xl border border-slate-800 p-7 text-center shadow-2xl sm:p-12 lg:p-14" style={DARK_CTA_STYLE}>
            <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[#D2F865]/30 bg-[#D2F865]/15 px-3.5 py-1.5 text-xs font-bold text-[#D2F865]">
              <Sparkles className="h-3.5 w-3.5" /> Mulai Bersama SAISFI
            </span>
            <h2 className="mx-auto max-w-3xl text-3xl leading-[1.15] font-extrabold tracking-tight text-white sm:text-4xl lg:text-[44px]">
              Siap Membuat <span className="font-normal italic text-[#D2F865]" style={SERIF}>Undangan Digital</span> atau{' '}
              <span className="font-normal italic text-[#D2F865]" style={SERIF}>Landing Page</span> Pertamamu?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Pilih fitur yang kamu butuhkan sekarang dan langsung online dalam 5 menit tanpa coding.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link to="/invitation" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D2F865] px-7 py-3.5 text-sm font-extrabold text-[#0B1115] transition-all hover:bg-[#C4EE4E] sm:w-auto sm:text-base">
                <span>Mulai di Invitation</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/page" className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-7 py-3.5 text-sm font-extrabold text-white transition-all hover:bg-white/15 sm:w-auto sm:text-base">
                <span>Mulai di Page</span>
                <ArrowRight className="h-4 w-4 text-[#D2F865]" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
