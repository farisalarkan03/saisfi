import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Compass, Heart, Home, Sparkles } from 'lucide-react'
import { appUrl, isSplitDomainMode } from '@/lib/domains'

const EDITORIAL_SERIF = { fontFamily: "'Playfair Display', Georgia, serif" }

export default function NotFound({
  message = 'Halaman atau tautan undangan yang Anda tuju tidak ditemukan, mungkin salah ketik atau belum dipublikasikan.',
}: {
  message?: string
}) {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-[#F6F8FB] px-4 py-4 text-[#111315] sm:px-6 sm:py-6">
      {/* Latar dekorasi glow halus biru langit & hijau stabilo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[520px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#3DA2EC]/20 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-[#D9F95F]/30 blur-3xl"
      />

      {/* Top Floating Pill Bar selaras Landing Page */}
      <header className="relative z-10 mx-auto w-full max-w-4xl">
        <div className="flex items-center justify-between rounded-2xl border border-black/[0.04] bg-white/95 px-4 py-2.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-md">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315] shadow-2xs">
              <Heart size={15} className="fill-[#111315]" />
            </span>
            <span className="text-base font-extrabold tracking-tight">SAISFI</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/contoh"
              className="hidden rounded-xl px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-[#111315] sm:inline-flex"
            >
              Contoh Tema
            </Link>
            {isSplitDomainMode() ? (
              <a
                href={appUrl('/')}
                className="rounded-xl bg-[#111315] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                Dashboard
              </a>
            ) : (
              <Link
                to="/admin"
                className="rounded-xl bg-[#111315] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Kartu Utama 404 */}
      <main className="relative z-10 mx-auto my-8 w-full max-w-xl">
        <div className="relative overflow-hidden rounded-[32px] border border-black/[0.04] bg-white px-6 py-10 text-center shadow-[0_12px_40px_rgba(17,19,21,0.05)] sm:px-10 sm:py-12">
          {/* Aksen pita tipis atas */}
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#D9F95F] bg-[#F4FDE0] px-3.5 py-1 text-[11px] font-bold text-[#111315]">
            <Sparkles size={12} className="text-[#1E7AD2]" /> Error 404 · Halaman Tidak Ditemukan
          </div>

          {/* Visual 404 dengan ikon kompas biru & aksen lime */}
          <div className="mt-6 flex items-center justify-center gap-2 sm:gap-3">
            <span className="text-6xl leading-none font-extrabold tracking-tighter text-[#111315] sm:text-8xl">
              4
            </span>
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-[#1E7AD2] to-[#3DA2EC] text-white shadow-lg ring-8 ring-[#EEF6FE] sm:h-20 sm:w-20">
              <Compass size={32} className="sm:h-9 sm:w-9" />
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-[#D9F95F]" />
            </span>
            <span className="text-6xl leading-none font-extrabold tracking-tighter text-[#111315] sm:text-8xl">
              4
            </span>
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[#111315] sm:text-3xl">
            Ups, Tautan Ini{' '}
            <span className="italic font-normal" style={EDITORIAL_SERIF}>
              Belum Tersedia
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
            {message}
          </p>

          {/* Info alamat URL yang diakses */}
          {location.pathname && location.pathname !== '/' && (
            <div className="mx-auto mt-4 inline-flex max-w-full items-center gap-2 rounded-xl bg-[#F6F8FB] px-3.5 py-2 text-xs text-neutral-600">
              <span className="shrink-0 text-[11px] text-neutral-400">URL:</span>
              <code className="truncate font-mono font-semibold text-[#1E7AD2]">{location.pathname}</code>
            </div>
          )}

          {/* Tombol Aksi Utama */}
          <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Link
              to="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] px-6 py-3 text-xs font-bold text-[#111315] shadow-sm transition hover:brightness-95 sm:w-auto sm:text-sm"
            >
              <Home size={15} /> Kembali ke Beranda
            </Link>
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/contoh'))}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-5 py-3 text-xs font-semibold text-[#111315] transition hover:bg-neutral-50 sm:w-auto sm:text-sm"
            >
              <ArrowLeft size={15} /> Halaman Sebelumnya
            </button>
          </div>

          {/* Bantuan untuk pemilik undangan */}
          <div className="mt-7 border-t border-neutral-100 pt-5 text-xs text-neutral-500">
            Pemilik undangan ini? Pastikan paket sudah aktif &amp; tombol <strong>Publish</strong> sudah ditekan di{' '}
            {isSplitDomainMode() ? (
              <a
                href={appUrl('/')}
                className="inline-flex items-center gap-0.5 font-bold text-[#1E7AD2] hover:underline"
              >
                Dashboard SAISFI <ArrowUpRight size={12} />
              </a>
            ) : (
              <Link
                to="/admin"
                className="inline-flex items-center gap-0.5 font-bold text-[#1E7AD2] hover:underline"
              >
                Dashboard SAISFI <ArrowUpRight size={12} />
              </Link>
            )}
          </div>
        </div>
      </main>

      {/* Footer ringkas */}
      <footer className="relative z-10 text-center text-[11px] text-neutral-400">
        © {new Date().getFullYear()} SAISFI · Platform Undangan Pernikahan Digital Indonesia
      </footer>
    </div>
  )
}
