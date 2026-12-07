/**
 * DATA PERCAKAPAN BANTUAN SAISFI (tanpa AI, semua jawaban statis).
 * Edit file ini saja untuk mengubah isi chat. Tiap node punya:
 *   text    : jawaban bot
 *   options : chip pilihan lanjutan
 * Aksi chip:
 *   { next: 'kunci_node' }                   pindah ke node lain
 *   { action: 'route', path: '/contoh' }     pindah halaman di website ini
 *   { action: 'app', path: '/login' }        buka dashboard/login (domain app)
 *   { action: 'whatsapp', message: '...' }   buka WhatsApp admin dengan pesan terisi
 * Setiap node selain "start" otomatis mendapat chip "Kembali ke menu awal".
 */

// Nomor WhatsApp admin (format internasional tanpa +)
export const ADMIN_WA = '6289507928529'

// Jeda animasi "mengetik" sebelum bot menjawab (ms)
export const TYPING_MS = 600
// Detik sejak halaman dibuka sampai chat terbuka otomatis (sekali per sesi)
export const AUTO_OPEN_SECONDS = 4

export type ChatOption =
  | { label: string; next: string }
  | { label: string; action: 'route'; path: string }
  | { label: string; action: 'app'; path: '/' | '/login' | '/pages' }
  | { label: string; action: 'whatsapp'; message: string }
  | { label: string; action: 'tour' }

export interface ChatNode {
  text: string
  options: ChatOption[]
}

export const CHAT_TREE: Record<string, ChatNode> = {
  start: {
    text: 'Halo, selamat datang di SAISFI! Aku siap membantu. Kamu mau membuat apa hari ini?',
    options: [
      { label: 'Buat undangan digital', next: 'inv' },
      { label: 'Buat halaman web (SAISFI Page)', next: 'page' },
      { label: 'Harga & paket', next: 'price' },
      { label: 'Cara mulai & coba gratis', next: 'how' },
      {
        label: 'Hubungi admin (WhatsApp)',
        action: 'whatsapp',
        message: 'Halo Admin SAISFI, saya ingin bertanya seputar layanan SAISFI.',
      },
    ],
  },

  // ── Undangan digital ─────────────────────────────────────────────
  inv: {
    text: 'SAISFI Invitation cocok untuk undangan pernikahan, aqiqah, wisuda, dan acara spesial lainnya. Kamu lebih suka membuat sendiri atau dibuatkan admin?',
    options: [
      { label: 'Buat sendiri (gratis coba dulu)', next: 'how' },
      { label: 'Dibuatkan admin (Terima Beres)', next: 'done_for_you' },
      { label: 'Fitur apa saja yang ada?', next: 'inv_features' },
      { label: 'Bagaimana cara menyebar ke tamu?', next: 'inv_share' },
      { label: 'Bisa diedit setelah dipublikasi?', next: 'inv_edit' },
      { label: 'Lihat contoh undangan', action: 'route', path: '/contoh' },
    ],
  },
  inv_features: {
    text: 'Ada RSVP dan ucapan dengan stiker, nama tamu personal, musik, galeri foto, Love Story, Auto Scroll, hingga QR Code Check-in untuk hari-H. Sebagian fitur khusus paket Gold dan Platinum.',
    options: [
      { label: 'Apa bedanya tiap paket?', next: 'price_diff' },
      { label: 'Lihat contoh undangan', action: 'route', path: '/contoh' },
    ],
  },
  inv_share: {
    text: 'Impor nama tamu dari Excel, lalu kirim lewat WhatsApp per tamu dengan link personal. Keluarga atau panitia juga bisa ikut menyebar lewat satu link khusus tanpa perlu login.',
    options: [
      { label: 'Bisa dicoba gratis dulu?', next: 'how' },
      { label: 'Harga & paket', next: 'price' },
    ],
  },
  inv_edit: {
    text: 'Bisa. Paket Silver mendapat 3x revisi setelah publish, sedangkan Gold dan Platinum tanpa batas revisi. Link undangan tidak berubah.',
    options: [{ label: 'Apa bedanya tiap paket?', next: 'price_diff' }],
  },

  // ── SAISFI Page ──────────────────────────────────────────────────
  page: {
    text: 'SAISFI Page adalah page builder untuk landing page bisnis, katalog UMKM, pendaftaran event, dan link-in-bio.',
    options: [
      { label: 'Perlu keahlian coding atau desain?', next: 'page_nocode' },
      { label: 'Berapa harganya?', next: 'page_price' },
      { label: 'Lihat SAISFI Page', action: 'route', path: '/page' },
    ],
  },
  page_nocode: {
    text: 'Tidak perlu sama sekali. Pilih template, ganti teks dan foto, lalu publikasikan. Tampilannya otomatis rapi di HP maupun desktop.',
    options: [
      { label: 'Mulai buat halaman', action: 'app', path: '/pages' },
      { label: 'Berapa harganya?', next: 'page_price' },
    ],
  },
  page_price: {
    text: 'Untuk harga SAISFI Page, tanyakan langsung ke admin ya, supaya disesuaikan dengan kebutuhanmu.',
    options: [
      {
        label: 'Tanya harga via WhatsApp',
        action: 'whatsapp',
        message: 'Halo Admin SAISFI, saya ingin tanya harga SAISFI Page.',
      },
    ],
  },

  // ── Harga & paket ────────────────────────────────────────────────
  price: {
    text: 'Paket SAISFI Invitation sekali bayar tanpa masa aktif: Silver Rp 50.000, Gold Rp 100.000, dan Platinum Rp 150.000.',
    options: [
      { label: 'Apa bedanya tiap paket?', next: 'price_diff' },
      { label: 'Bisa upgrade nanti?', next: 'price_upgrade' },
      { label: 'Bisa dicoba gratis dulu?', next: 'how' },
      { label: 'Lihat halaman harga', action: 'route', path: '/harga' },
    ],
  },
  price_diff: {
    text: 'Silver: 5 foto galeri, musik preset, 3x revisi. Gold: 15 foto, rekening hadiah dan QRIS, streaming, Auto Scroll, Love Story, revisi tanpa batas. Platinum: 25 foto HD, QR Check-in, musik MP3 sendiri, embed Maps, balas ucapan tamu, serta warna dan font bebas.',
    options: [
      { label: 'Bisa upgrade nanti?', next: 'price_upgrade' },
      { label: 'Lihat halaman harga', action: 'route', path: '/harga' },
    ],
  },
  price_upgrade: {
    text: 'Bisa kapan saja. Kamu tinggal naik ke Gold atau Platinum tanpa kehilangan data yang sudah diisi.',
    options: [{ label: 'Bisa dicoba gratis dulu?', next: 'how' }],
  },

  // ── Cara mulai ───────────────────────────────────────────────────
  how: {
    text: 'Daftar dengan akun Google, lalu susun undangan dan lihat preview langsung tanpa biaya. Pembayaran baru dilakukan saat siap dipublikasikan. Rata-rata selesai dalam 5 sampai 10 menit.',
    options: [
      { label: 'Mulai sekarang (gratis)', action: 'app', path: '/login' },
      { label: 'Lebih suka dibuatkan admin?', next: 'done_for_you' },
    ],
  },
  done_for_you: {
    text: 'Bisa lewat layanan Terima Beres: kirim data acara dan foto via WhatsApp, tim kami yang menyusun sampai selesai lalu menyerahkan aksesnya ke akunmu.',
    options: [
      {
        label: 'Pesan layanan Terima Beres',
        action: 'whatsapp',
        message: 'Halo Admin SAISFI, saya ingin konsultasi layanan Terima Beres Dibuatin Admin.',
      },
    ],
  },
}
