export type PlanCode = 'free' | 'silver' | 'gold' | 'platinum'
export type PaidPlanCode = Exclude<PlanCode, 'free'>

export interface PlanEntitlement {
  code: PlanCode
  name: string
  tagline: string
  priceIdr: number
  priceLabel: string
  popular?: boolean
  canPublish: boolean
  maxGallery: number
  galleryHd: boolean
  maxRevisions: number | null // null = unlimited
  presetMusic: boolean
  customMusic: boolean
  giftPhysical: boolean
  giftAccount: boolean
  streamingVideo: boolean
  autoScroll: boolean
  loveStory: boolean
  embedMaps: boolean
  replyRsvp: boolean
  qrCheckin: boolean
  customFont: boolean
  customColor: boolean
  features: { label: string; included: boolean }[]
}

export const PLANS: Record<PlanCode, PlanEntitlement> = {
  free: {
    code: 'free',
    name: 'Uji Coba Gratis',
    tagline: 'Susun & preview di Builder sebelum memesan paket',
    priceIdr: 0,
    priceLabel: 'Rp 0',
    canPublish: false,
    maxGallery: 0,
    galleryHd: false,
    maxRevisions: 0,
    presetMusic: false,
    customMusic: false,
    giftPhysical: true,
    giftAccount: false,
    streamingVideo: false,
    autoScroll: false,
    loveStory: false,
    embedMaps: false,
    replyRsvp: false,
    qrCheckin: false,
    customFont: false,
    customColor: false,
    features: [
      { label: 'Susun & Preview di Builder', included: true },
      { label: 'Akses Tema Dasar', included: true },
      { label: 'Bisa Disebar ke Tamu (Publish)', included: false },
    ],
  },
  silver: {
    code: 'silver',
    name: 'Silver',
    tagline: 'Paket hemat siap sebar untuk acara inti',
    priceIdr: 50000,
    priceLabel: 'Rp 50.000',
    canPublish: true,
    maxGallery: 5,
    galleryHd: false,
    maxRevisions: 3,
    presetMusic: true,
    customMusic: false,
    giftPhysical: true,
    giftAccount: false,
    streamingVideo: false,
    autoScroll: false,
    loveStory: false,
    embedMaps: false,
    replyRsvp: false,
    qrCheckin: false,
    customFont: false,
    customColor: false,
    features: [
      { label: 'Bisa Disebar ke Tamu (Tanpa Masa Aktif)', included: true },
      { label: 'Akses Seluruh Tema Dasar', included: true },
      { label: 'Ubah Nama Tamu & Unlimited Penerima', included: true },
      { label: 'Bagikan Daftar Kirim WA ke Panitia', included: true },
      { label: 'RSVP & Buku Tamu + Stiker Ucapan', included: true },
      { label: 'Countdown & Save to Calendar', included: true },
      { label: 'Lokasi Maps (Link Google Maps)', included: true },
      { label: 'Alamat Titip Kado Fisik', included: true },
      { label: 'Musik Preset Bawaan', included: true },
      { label: 'Maks. 5 Foto Galeri', included: true },
      { label: '3x Revisi Setelah Publish', included: true },
      { label: 'Rekening Titip Hadiah & QRIS', included: false },
      { label: 'Link Streaming & Video Embed', included: false },
      { label: 'Auto Scroll Undangan', included: false },
      { label: 'Love Story (Kisah Cinta)', included: false },
      { label: 'QR Code Check-in Tamu', included: false },
      { label: 'Custom Upload Musik MP3', included: false },
      { label: 'Embed Google Maps Interaktif', included: false },
      { label: 'Balas Ucapan Tamu', included: false },
      { label: 'Custom Warna & Style Font Bebas', included: false },
    ],
  },
  gold: {
    code: 'gold',
    name: 'Gold',
    tagline: 'Paling laris dengan galeri lega, hadiah & auto scroll',
    priceIdr: 100000,
    priceLabel: 'Rp 100.000',
    popular: true,
    canPublish: true,
    maxGallery: 15,
    galleryHd: false,
    maxRevisions: null,
    presetMusic: true,
    customMusic: false,
    giftPhysical: true,
    giftAccount: true,
    streamingVideo: true,
    autoScroll: true,
    loveStory: true,
    embedMaps: false,
    replyRsvp: false,
    qrCheckin: false,
    customFont: false,
    customColor: false,
    features: [
      { label: 'Semua Fitur Paket Silver', included: true },
      { label: 'Unlimited Revisi Selamanya', included: true },
      { label: 'Maks. 15 Foto Galeri', included: true },
      { label: 'Rekening Titip Hadiah & QRIS', included: true },
      { label: 'Link Streaming & Video Embed', included: true },
      { label: 'Auto Scroll Undangan', included: true },
      { label: 'Love Story (Kisah Cinta)', included: true },
      { label: 'Musik Preset Bawaan', included: true },
      { label: 'QR Code Check-in Tamu', included: false },
      { label: 'Custom Upload Musik MP3', included: false },
      { label: 'Embed Google Maps Interaktif', included: false },
      { label: 'Balas Ucapan Tamu', included: false },
      { label: 'Custom Warna & Style Font Bebas', included: false },
    ],
  },
  platinum: {
    code: 'platinum',
    name: 'Platinum',
    tagline: 'Semua fitur terbuka penuh tanpa batas + QR Check-in',
    priceIdr: 150000,
    priceLabel: 'Rp 150.000',
    canPublish: true,
    maxGallery: 25,
    galleryHd: true,
    maxRevisions: null,
    presetMusic: true,
    customMusic: true,
    giftPhysical: true,
    giftAccount: true,
    streamingVideo: true,
    autoScroll: true,
    loveStory: true,
    embedMaps: true,
    replyRsvp: true,
    qrCheckin: true,
    customFont: true,
    customColor: true,
    features: [
      { label: 'Semua Fitur Paket Gold', included: true },
      { label: '25 Foto Galeri Kualitas HD', included: true },
      { label: 'QR Code Check-in Tamu & Scanner Kamera', included: true },
      { label: 'Custom Musik (Upload MP3 Sendiri)', included: true },
      { label: 'Embed Google Maps Interaktif', included: true },
      { label: 'Balas Ucapan Tamu oleh Mempelai', included: true },
      { label: 'Custom Warna Tema & Style Font Bebas', included: true },
      { label: 'Unlimited Revisi & Tanpa Masa Aktif', included: true },
    ],
  },
}

export const PAID_PLAN_LIST: PlanEntitlement[] = [PLANS.silver, PLANS.gold, PLANS.platinum]

export function getPlan(code?: string | null): PlanEntitlement {
  if (code === 'silver' || code === 'gold' || code === 'platinum') {
    return PLANS[code]
  }
  return PLANS.free
}

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}
