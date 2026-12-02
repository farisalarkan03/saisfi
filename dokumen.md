# Blueprint Realisasi Fitur & Paket Harga SAISFI

Dokumen ini berisi rencana teknis lengkap untuk mengimplementasikan **3 paket utama SAISFI (Silver, Gold, Platinum)** dan mengintegrasikan seluruh fitur undangan digital langsung ke dalam **Page Builder (`BuilderPage.tsx`)** serta halaman publik & dashboard admin.

---

## 1. Ringkasan Target & Model Paket (3 Tier)

Seluruh user tetap bisa **mendaftar dan mencoba menyusun undangan secara gratis (Draft Preview)** di Builder. Saat undangan siap disebar ke tamu (`Publish`), user memilih salah satu dari **3 paket utama** (berlaku per undangan / sekali bayar, aktif selamanya):

### Perbandingan 3 Paket Utama
| Fitur | Draft Gratis (Uji Coba) | **Silver** (`Rp 50.000`) | **Gold** (`Rp 100.000`) | **Platinum** (`Rp 150.000`) |
|---|:---:|:---:|:---:|:---:|
| Susun & Preview di Builder | ✅ | ✅ | ✅ | ✅ |
| **Bisa Disebar ke Tamu (Publish)** | ❌ | ✅ | ✅ | ✅ |
| Akses Seluruh Tema Dasar | ✅ | ✅ | ✅ | ✅ |
| Ubah Nama Tamu & Unlimited Penerima | ✅ | ✅ | ✅ | ✅ |
| Bagikan Tugas Kirim WA ke Panitia (`/share`) | ❌ | ✅ | ✅ | ✅ |
| Countdown & Save to Calendar | ✅ | ✅ | ✅ | ✅ |
| Lokasi Maps (Link Google Maps) | ✅ | ✅ | ✅ | ✅ |
| Titip Kado Fisik (Alamat Kirim) | ✅ | ✅ | ✅ | ✅ |
| RSVP & Buku Tamu + Stiker Ucapan | Preview | ✅ | ✅ | ✅ |
| **Batas Revisi Setelah Publish** | - | 3x Revisi | Unlimited | Unlimited |
| **Galeri Foto** | 0 | Maks. 5 Foto | Maks. 15 Foto | Maks. 25 Foto (HD) |
| **Musik Latar** | ❌ | Preset Library | Preset Library | Preset + Upload Custom MP3 |
| **Rekening Titip Hadiah & QRIS** | ❌ | ❌ | ✅ | ✅ |
| **Link Streaming & Video Embed** | ❌ | ❌ | ✅ | ✅ |
| **Auto Scroll Undangan** | ❌ | ❌ | ✅ | ✅ |
| **Love Story (Kisah Cinta)** | ❌ | ❌ | ✅ | ✅ |
| **Embed Google Maps (Peta Interaktif)** | ❌ | ❌ | ❌ | ✅ |
| **Balas Ucapan Tamu (oleh Mempelai)** | ❌ | ❌ | ❌ | ✅ |
| **QR Code Check-in Tamu & Scanner Kamera** | ❌ | ❌ | ❌ | ✅ |
| **Custom Warna Tema & Style Font Bebas** | ❌ | ❌ | ❌ | ✅ |

> **Opsi Tambahan Layanan:**
> - **Terima Beres Dibuatin Admin** (tersedia sebagai add-on atau dibantu via WhatsApp admin, lalu undangan diserahkan ke akun customer).
> - **Paket Berlangganan Reseller / WO** (opsional di tab toggle halaman harga jika dibutuhkan untuk mitra jasa undangan).

---

## 2. Prinsip Integrasi di Page Builder (`BuilderPage.tsx`)

Sesuai kebutuhan, **seluruh fitur dikonfigurasi langsung di dalam Page Builder** sehingga user tidak perlu berpindah-pindah menu saat mendesain undangan:

1. **Daftar Section di Builder (`SectionPalette` / Canvas Kiri):**
   - Section yang sudah ada: `Cover`, `Quote`, `Couple`, `Event`, `Countdown`, `Map`, `Gallery`, `Story`, `Gift`, `Closing`, `Music`.
   - Section baru yang masuk langsung ke Builder:
     - **`Streaming & Video`** (`streaming`): form input link Live Streaming (YouTube/Zoom/IG/TikTok) & URL Video Embed.
     - **`RSVP & Ucapan`** (`rsvp`): pengaturan judul buku tamu, aktif/nonaktif pilihan stiker ucapan, batas pax, dan panel mini kelola/balas ucapan langsung dari Builder (untuk Platinum).
2. **Pengaturan Fitur Global di Tab Tema / Pengaturan Builder:**
   - **Auto Scroll Undangan**: toggle aktif/nonaktif + pilihan kecepatan (`Pelan` / `Sedang`) langsung di panel kanan/tab Tema Builder, lengkap dengan simulasi preview di `PhoneFrame`.
   - **QR Code Check-in Tamu**: toggle aktifkan E-Pass QR pada undangan tamu + tombol cepat menuju halaman **Scanner Check-in** (`/admin/invitations/:id/checkin`).
   - **Musik**: di dalam editor section `Music` pada Builder, tampil **2 pilihan**:
     - Tab **Musik Preset** (pilih dari daftar lagu bawaan — aktif mulai **Silver**).
     - Tab **Upload MP3 Sendiri** (upload custom audio — terkunci badge **Platinum**).
   - **Custom Warna & Font**: tetap berada di Tab **Tema** pada Builder; pada paket di bawah **Platinum**, pilihan template preset tetap aktif sedangkan kontrol custom color picker & custom font diberi badge **Platinum**.
3. **Mekanisme Badge & Upgrade di Builder:**
   - Fitur yang belum termasuk di paket saat ini **tetap terlihat di Builder** dengan label/badge paket (`Gold` / `Platinum`) dan tombol cepat **"Upgrade Paket"** agar user langsung mengetahui fitur apa yang didapat saat naik paket.

---

## 3. Audit Kondisi SAISFI Saat Ini vs Target

### A. Sudah Ada di SAISFI (Siap Dipasang Gating Paket)
| Fitur | File Terkait Saat Ini | Penyesuaian |
|---|---|---|
| 4 Tema Utama + Custom Theme | `src/templates/index.ts`, `BuilderPage.tsx` | Tambah tema baru opsional + gating custom warna & font untuk **Platinum** |
| Unlimited Tamu & Share ke Pengirim | `GuestsPage.tsx`, `SharedGuestsPage.tsx` | Kunci tombol Publish untuk `draft/free` sebelum memilih paket |
| Countdown & Save to Calendar | `src/sections/Countdown.tsx`, `src/lib/ics.ts` | Siap untuk semua paket |
| Map Link & Map Embed | `src/sections/MapSection.tsx` | `mapsUrl` untuk semua paket, `embedUrl` (iframe) khusus **Platinum** |
| Galeri Foto | `src/sections/Gallery.tsx` | Batasi jumlah foto (`5 / 15 / 25`) sesuai paket + mode HD untuk **Platinum** |
| Titip Hadiah & Kado Fisik | `src/sections/Gift.tsx` | Alamat kado fisik mulai **Silver**, rekening bank & QRIS mulai **Gold** |
| Love Story | `src/sections/Story.tsx` | Batasi section `story` mulai **Gold** |

### B. Sebagian Ada (Perlu Dilengkapi di Builder)
- **Musik (`src/sections/Music.tsx`)**: Tambahkan daftar lagu preset siap pakai (bebas royalti, tersimpan di Supabase Storage) untuk **Silver/Gold**, dan pertahankan upload MP3 custom khusus **Platinum**.
- **RSVP & Ucapan (`supabase/optional/0004_rsvp.sql`)**: Aktifkan migrasi, tambah dukungan **Stiker Ucapan** dan **Balas Ucapan** (khusus **Platinum**), lalu buat section `Rsvp.tsx` lengkap dengan editor & moderasi di Builder.
- **Super Admin (`SuperAdminPage.tsx`)**: Tambah panel **Manajemen Order/Paket** (aktivasi paket Silver/Gold/Platinum per undangan) dan fitur **"Buatkan & Serahkan ke Email Customer"** untuk layanan Terima Beres.

### C. Belum Ada (Dibangun Baru)
1. **Halaman Harga & Showcase di Landing Page (`LandingPage.tsx`)**: Kartu 3 paket (**Silver Rp 50.000**, **Gold Rp 100.000**, **Platinum Rp 150.000**) + halaman `/contoh`, `/syarat-ketentuan`, `/kebijakan-privasi` (juga untuk verifikasi Google OAuth `saisfi.my.id`).
2. **Section `Streaming & Video` (`src/sections/Streaming.tsx`)**: Khusus **Gold & Platinum**.
3. **Fitur `Auto Scroll` (`src/components/InvitationRenderer.tsx`)**: Kontrol dari Builder, otomatis scroll halus setelah cover dibuka & berhenti jika tamu scroll manual — khusus **Gold & Platinum**.
4. **QR Code Check-in Tamu (`CheckInPage.tsx`)**: E-Pass QR di undangan tamu + scanner kamera di admin/panitia — khusus **Platinum**.
5. **Sistem Paket, Batas Revisi, & Order/Pembayaran**: Modul `src/lib/plans.ts`, tabel SQL paket/order, plus alur upgrade & konfirmasi pembayaran.

---

## 4. Desain Skema Database Baru (Supabase SQL)

### 4.1. `supabase/migrations/0008_plans_and_orders.sql`
- Tambah kolom di `public.invitations`:
  - `plan_code text not null default 'free'` (`'free' | 'silver' | 'gold' | 'platinum'`)
  - `revision_used int not null default 0`
  - `revision_limit int` (`3` untuk Silver, `null` = unlimited untuk Gold & Platinum)
  - `auto_scroll boolean not null default false`
  - `auto_scroll_speed text not null default 'slow'` (`'slow' | 'medium'`)
  - `qr_checkin_enabled boolean not null default false`
  - `created_by_admin boolean not null default false`
- Buat tabel `public.orders`:
  - `id`, `user_id`, `invitation_id`, `plan_code` (`silver | gold | platinum`), `service_mode` (`self_service | done_for_you`), `amount_idr` (`50000 | 100000 | 150000`), `payment_method`, `payment_status` (`pending | paid | expired | failed`), `gateway_ref`, `checkout_url`, `paid_at`, `created_at`.
- RLS & RPC:
  - Customer hanya bisa membaca `orders` miliknya; status `paid` dan update `invitations.plan_code` hanya bisa dilakukan via **Super Admin RPC** atau **Webhook Payment Gateway (service role)**.
  - Trigger/RPC validasi publish & hitung `revision_used` agar paket `free` tidak bisa disebar sebelum upgrade dan paket `silver` mematuhi batas revisi.

### 4.2. `supabase/migrations/0009_rsvp_stickers_replies.sql`
- Aktifkan tabel `public.rsvps` dengan kolom tambahan:
  - `sticker_id text`
  - `owner_reply text`
  - `owner_replied_at timestamptz`
- RPC:
  - `submit_rsvp(...)` — menerima RSVP, ucapan, dan `sticker_id`.
  - `get_public_rsvps(p_slug text)` — menampilkan daftar ucapan, stiker, & balasan mempelai ke halaman publik.
  - `reply_rsvp(p_rsvp_id uuid, p_reply text)` — khusus owner dengan paket `platinum`.

### 4.3. `supabase/migrations/0010_qr_checkin.sql`
- Tambah kolom di `public.guests`:
  - `qr_token text unique default encode(gen_random_bytes(6), 'hex')`
  - `checked_in_at timestamptz`
  - `checked_in_pax int`
- RPC `checkin_guest_by_qr(p_invitation_id uuid, p_qr_token text, p_pax int)` (validasi owner atau `share_token` panitia, khusus paket `platinum`).

---

## 5. Modul Entitlement Terpusat (`src/lib/plans.ts`)

Satu sumber kebenaran untuk **Landing Page**, **BuilderPage**, **InvitationRenderer**, dan validasi UI:

```ts
export type PlanCode = 'free' | 'silver' | 'gold' | 'platinum'

export interface PlanEntitlement {
  code: PlanCode
  name: string
  priceIdr: number
  canPublish: boolean         // free = false, silver/gold/platinum = true
  maxGallery: number          // free = 0, silver = 5, gold = 15, platinum = 25
  galleryHd: boolean          // platinum = true
  maxRevisions: number | null // silver = 3, gold/platinum = null (unlimited)
  presetMusic: boolean        // silver+ = true
  customMusic: boolean        // platinum = true
  giftPhysical: boolean       // semua = true
  giftAccount: boolean        // gold+ = true
  streamingVideo: boolean     // gold+ = true
  autoScroll: boolean         // gold+ = true
  loveStory: boolean          // gold+ = true
  embedMaps: boolean          // platinum = true
  replyRsvp: boolean          // platinum = true
  qrCheckin: boolean          // platinum = true
  customFont: boolean         // platinum = true
  customColor: boolean        // platinum = true
}
```

---

## 6. Roadmap Eksekusi (5 Tahap)

1. **Tahap 1 — Sistem 3 Paket, Halaman Harga & Halaman Legal**
   - Buat `src/lib/plans.ts` (`Silver Rp 50.000`, `Gold Rp 100.000`, `Platinum Rp 150.000`).
   - Update `LandingPage.tsx` dengan kartu perbandingan 3 paket, tombol CTA *"Buat Gratis"* & *"Terima Beres Dibuatin Admin"*, plus rute `/contoh`, `/syarat-ketentuan`, dan `/kebijakan-privasi`.
   - Buat migrasi `0008_plans_and_orders.sql`.

2. **Tahap 2 — Fitur Baru di dalam `BuilderPage.tsx` + Gating Paket**
   - Tambah section **`Streaming & Video`** (`src/sections/Streaming.tsx`).
   - Tambah kontrol **Auto Scroll** (toggle & kecepatan) dan **Musik Preset vs Custom Upload MP3** di Builder.
   - Terapkan pembatasan jumlah foto Galeri (`5 / 15 / 25`), badge paket (`Gold` / `Platinum`) di kontrol Builder, serta dialog **Pilih / Upgrade Paket** saat klik Publish.

3. **Tahap 3 — RSVP, Stiker Ucapan & Balas Ucapan (Terintegrasi di Builder)**
   - Buat migrasi `0009_rsvp_stickers_replies.sql`.
   - Buat `src/sections/Rsvp.tsx` (form hadir/tidak, stiker ucapan SVG, daftar ucapan) + editor & panel balas ucapan di Builder.

4. **Tahap 4 — QR Code Check-in Tamu & Scanner Kamera (Platinum)**
   - Buat migrasi `0010_qr_checkin.sql`.
   - Tambah kartu QR E-Pass di undangan publik & halaman `CheckInPage.tsx` (bisa diakses admin lewat tombol di Builder / `GuestsPage`, serta panitia penerima tamu).

5. **Tahap 5 — Alur Order, Super Admin Activation & Payment Gateway**
   - Tambah modal checkout paket di Admin (QRIS/Transfer + konfirmasi WA otomatis) & panel **Manajemen Order + Aktivasi Paket 1-Klik + Serah Terima Undangan ("Terima Beres")** di `SuperAdminPage.tsx`.
   - Siapkan Cloudflare Pages Functions (`functions/api/create-payment.ts` & `payment-webhook.ts`) untuk integrasi otomatis Payment Gateway (Midtrans/Xendit/Tripay).
