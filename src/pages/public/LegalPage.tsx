import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Heart } from 'lucide-react'

export default function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const isPrivacy = kind === 'privacy'

  useEffect(() => {
    document.title = isPrivacy
      ? 'Kebijakan Privasi (Privacy Policy) — SAISFI'
      : 'Syarat & Ketentuan (Terms of Service) — SAISFI'
  }, [isPrivacy])

  return (
    <div className="min-h-dvh bg-[#F6F8FB] text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-900">
            <ArrowLeft size={15} /> Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315]">
              <Heart size={13} className="fill-[#111315]" />
            </div>
            <span className="text-lg font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
              SAISFI
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-5">
            <div>
              <h1 className="text-2xl font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
                {isPrivacy ? 'Kebijakan Privasi SAISFI' : 'Syarat & Ketentuan SAISFI'}
              </h1>
              <p className="mt-1 text-xs text-neutral-500">Terakhir diperbarui: Desember 2026</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium">
              <Link
                to="/privacy"
                className={`rounded-full px-3 py-1.5 transition ${
                  isPrivacy ? 'bg-[#111315] text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className={`rounded-full px-3 py-1.5 transition ${
                  !isPrivacy ? 'bg-[#111315] text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                Terms of Service
              </Link>
            </div>
          </div>

          {isPrivacy ? (
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-700">
              <p>
                <strong>SAISFI</strong> menghormati privasi setiap pengguna dan tamu undangan yang menggunakan layanan undangan pernikahan digital dan pembuat halaman web kami. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi Anda.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">1. Data yang Kami Kumpulkan</h2>
              <p>
                Saat Anda masuk menggunakan akun Google (Google OAuth) atau email, kami hanya meminta akses informasi profil dasar (<strong>nama</strong>, <strong>alamat email</strong>, dan <strong>foto profil</strong>) untuk keperluan autentikasi akun serta pengelolaan proyek undangan atau halaman Anda.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">2. Data Undangan, Halaman &amp; Tamu</h2>
              <p>
                Data acara, galeri foto, musik, ucapan RSVP, serta daftar nama atau nomor WhatsApp tamu yang Anda masukkan hanya digunakan untuk menampilkan undangan digital Anda, fitur check-in tamu, dan pengiriman undangan kepada tamu terkait.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">3. Penggunaan Data Google &amp; Pihak Ketiga</h2>
              <p>
                Kami tidak menjual, menyewakan, atau membagikan data pribadi Anda maupun data tamu Anda kepada pihak ketiga untuk tujuan periklanan. Data disimpan secara aman menggunakan infrastruktur terenkripsi untuk menjaga keandalan layanan.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">4. Cookie &amp; Penyimpanan Lokal</h2>
              <p>
                SAISFI menggunakan penyimpanan lokal browser dan cookie sesi yang diperlukan untuk menjaga status login Anda serta menyimpan preferensi editor secara sementara agar pekerjaan Anda tidak hilang.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">5. Retensi &amp; Penghapusan Data</h2>
              <p>
                Anda memiliki kendali penuh untuk mengubah atau menghapus undangan, halaman, maupun daftar tamu kapan saja melalui panel admin SAISFI. Jika Anda ingin mengajukan penghapusan akun beserta seluruh data terkait secara permanen, silakan hubungi kami melalui kontak resmi di bawah.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">6. Kontak</h2>
              <p>
                Jika ada pertanyaan mengenai Kebijakan Privasi ini, hubungi tim SAISFI melalui email:{' '}
                <a href="mailto:support@saisfi.my.id" className="font-medium text-[#1E7AD2] underline">
                  support@saisfi.my.id
                </a>.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-700">
              <p>
                Dengan mengakses dan menggunakan layanan <strong>SAISFI</strong>, Anda menyetujui Syarat &amp; Ketentuan berikut:
              </p>

              <h2 className="text-base font-semibold text-neutral-900">1. Akun &amp; Autentikasi</h2>
              <p>
                Anda bertanggung jawab menjaga keamanan akun yang digunakan untuk masuk ke SAISFI (baik melalui Google Sign-In maupun email) serta seluruh aktivitas yang dilakukan di dalam proyek undangan atau halaman Anda.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">2. Paket Layanan</h2>
              <p>
                SAISFI menyediakan mode uji coba gratis di Builder serta paket aktif untuk publikasi: <strong>Silver (Rp 50.000)</strong>, <strong>Gold (Rp 100.000)</strong>, dan <strong>Platinum (Rp 150.000)</strong>. Fitur dan kuota revisi berlaku sesuai paket yang dipilih.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">3. Konten Pengguna</h2>
              <p>
                Pengguna bertanggung jawab penuh atas keabsahan dan hak cipta konten teks, foto, musik, tautan, serta nomor rekening yang dicantumkan pada undangan digital maupun halaman publik. Dilarang menggunakan layanan SAISFI untuk konten yang melanggar hukum, penipuan, atau merugikan pihak lain.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">4. Masa Aktif &amp; Ketersediaan</h2>
              <p>
                Undangan pada paket Silver, Gold, dan Platinum tidak memiliki batasan masa aktif selama layanan SAISFI beroperasi dan konten tidak melanggar hukum maupun ketentuan ini.
              </p>

              <h2 className="text-base font-semibold text-neutral-900">5. Perubahan Ketentuan &amp; Kontak</h2>
              <p>
                SAISFI berhak memperbarui Syarat &amp; Ketentuan ini sewaktu-waktu. Pertanyaan lebih lanjut dapat dikirimkan ke{' '}
                <a href="mailto:support@saisfi.my.id" className="font-medium text-[#1E7AD2] underline">
                  support@saisfi.my.id
                </a>.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
