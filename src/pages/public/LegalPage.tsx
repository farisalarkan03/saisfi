import { Link } from 'react-router-dom'
import { ArrowLeft, Heart } from 'lucide-react'

export default function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const isPrivacy = kind === 'privacy'

  return (
    <div className="min-h-dvh bg-[#F6F8FB] text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-900">
            <ArrowLeft size={15} /> Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#059669] to-[#10B981]">
              <Heart size={13} className="fill-white text-white" />
            </div>
            <span className="text-lg font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
              SAISFI
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-xs">
          <h1 className="text-2xl font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
            {isPrivacy ? 'Kebijakan Privasi SAISFI' : 'Syarat & Ketentuan SAISFI'}
          </h1>
          <p className="mt-1 text-xs text-neutral-500">Terakhir diperbarui: Desember 2026</p>

          {isPrivacy ? (
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-700">
              <p>
                <strong>SAISFI</strong> menghormati privasi setiap pengguna dan tamu undangan yang menggunakan layanan undangan pernikahan digital kami.
              </p>
              <h2 className="text-base font-semibold text-neutral-900">1. Data yang Kami Kumpulkan</h2>
              <p>
                Saat Anda masuk menggunakan Google atau email, kami menyimpan nama, alamat email, dan foto profil untuk keperluan autentikasi dan pengelolaan proyek undangan Anda.
              </p>
              <h2 className="text-base font-semibold text-neutral-900">2. Data Undangan &amp; Tamu</h2>
              <p>
                Data acara, galeri foto, serta daftar nama/nomor WhatsApp tamu yang Anda unggah hanya digunakan untuk menampilkan undangan digital Anda dan fitur pengiriman undangan kepada tamu terkait.
              </p>
              <h2 className="text-base font-semibold text-neutral-900">3. Keamanan &amp; Penghapusan Data</h2>
              <p>
                Kami tidak menjual data pribadi kepada pihak ketiga. Anda dapat menghapus undangan maupun daftar tamu kapan saja melalui panel admin SAISFI.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-700">
              <p>
                Dengan menggunakan layanan <strong>SAISFI</strong>, Anda menyetujui ketentuan berikut:
              </p>
              <h2 className="text-base font-semibold text-neutral-900">1. Paket Layanan</h2>
              <p>
                SAISFI menyediakan mode uji coba gratis di Builder serta 3 paket aktif untuk publikasi: <strong>Silver (Rp 50.000)</strong>, <strong>Gold (Rp 100.000)</strong>, dan <strong>Platinum (Rp 150.000)</strong>. Fitur dan kuota revisi berlaku sesuai paket yang dipilih.
              </p>
              <h2 className="text-base font-semibold text-neutral-900">2. Konten Pengguna</h2>
              <p>
                Pengguna bertanggung jawab penuh atas konten teks, foto, musik, dan nomor rekening yang dicantumkan pada undangan digital.
              </p>
              <h2 className="text-base font-semibold text-neutral-900">3. Masa Aktif</h2>
              <p>
                Undangan pada paket Silver, Gold, dan Platinum tidak memiliki batasan masa aktif selama layanan SAISFI beroperasi dan tidak melanggar hukum yang berlaku.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
