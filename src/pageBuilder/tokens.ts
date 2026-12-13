import type { CSSProperties } from 'react'

/**
 * Sumber tunggal Design Tokens Page Builder yang diambil langsung dari tema SAISFI.
 * Semua halaman & template otomatis mewarisi variabel CSS ini kecuali ditimpa pada elemen.
 */
export const SAISFI_DESIGN_TOKENS = {
  colors: [
    { label: 'Hijau Stabilo (Utama)', token: 'var(--pb-accent)', hex: '#D9F95F' },
    { label: 'Hitam Tinta (Teks/CTA)', token: 'var(--pb-ink)', hex: '#111315' },
    { label: 'Biru Langit (Aksen)', token: 'var(--pb-blue)', hex: '#1E7AD2' },
    { label: 'Biru Muda Cerah', token: 'var(--pb-sky)', hex: '#3DA2EC' },
    { label: 'Emerald Sukses', token: 'var(--pb-emerald)', hex: '#059669' },
    { label: 'Latar Halaman', token: 'var(--pb-bg)', hex: '#F6F8FB' },
    { label: 'Permukaan Kartu', token: 'var(--pb-surface)', hex: '#FFFFFF' },
    { label: 'Teks Sekunder', token: 'var(--pb-muted)', hex: '#6B7280' },
  ],
  fonts: [
    { label: 'Poppins (Sans Bawaan SAISFI)', value: "'Poppins', system-ui, sans-serif" },
    { label: 'Inter (Minimalis Developer)', value: "'Inter', system-ui, sans-serif" },
    { label: 'Plus Jakarta Sans (Agensi Modern)', value: "'Plus Jakarta Sans', system-ui, sans-serif" },
    { label: 'DynaPuff (Playful Groovy / UGC)', value: "'DynaPuff', cursive, sans-serif" },
    { label: 'Playfair Display (Serif Editorial)', value: "'Playfair Display', Georgia, serif" },
    { label: 'Cormorant Garamond (Serif Klasik)', value: "'Cormorant Garamond', Georgia, serif" },
    { label: 'Lora (Serif Bacaan)', value: "'Lora', Georgia, serif" },
  ],
  radii: [
    { label: 'Tajam (0px)', value: '0px' },
    { label: 'Halus (12px)', value: '12px' },
    { label: 'Kartu SAISFI (24px)', value: '24px' },
    { label: 'Bento Besar (32px)', value: '32px' },
    { label: 'Kapsul / Pill', value: '9999px' },
  ],
  shadows: [
    { label: 'Tanpa Bayangan', value: 'none' },
    { label: 'Halus SAISFI', value: '0 2px 14px rgba(17,19,21,0.04)' },
    { label: 'Sedang', value: '0 10px 30px rgba(17,19,21,0.08)' },
    { label: 'Melayang (Floating)', value: '0 20px 50px rgba(30,122,210,0.14)' },
  ],
} as const

export const BUILDER_ROOT_CSS_VARS: CSSProperties = {
  '--pb-accent': '#D9F95F',
  '--pb-ink': '#111315',
  '--pb-blue': '#1E7AD2',
  '--pb-sky': '#3DA2EC',
  '--pb-emerald': '#059669',
  '--pb-bg': '#F6F8FB',
  '--pb-surface': '#FFFFFF',
  '--pb-muted': '#6B7280',
  '--pb-font-sans': "'Poppins', system-ui, sans-serif",
  '--pb-font-serif': "'Playfair Display', Georgia, serif",
  '--pb-radius-card': '24px',
  '--pb-radius-pill': '9999px',
  '--pb-shadow-card': '0 2px 14px rgba(17,19,21,0.04)',
} as CSSProperties

/**
 * Sanitasi CSS kustom agar bebas dari vektor injeksi / eksfiltrasi / UI overlay berbahaya
 * (menolak penutup tag </style> berulang, @import eksternal, expression(), behavior:, url(), dan position: fixed).
 */
export function sanitizeCustomCss(raw?: string | null): string {
  if (!raw) return ''
  let clean = raw
  // Strip CSS comments and backslash escapes before tag and blocklist filtering
  clean = clean.replace(/\/\*[\s\S]*?\*\//g, '')
  clean = clean.replace(/\\[0-9a-f]{1,6}\s?|\\/gi, '')
  // Loop sampai tidak ada lagi tag <style> / </style> bersarang (mis. "</sty</style>le>")
  while (/<\/?style/i.test(clean)) {
    clean = clean.replace(/<\/?style[^>]*>/gi, '')
  }
  return clean
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/@font-face\b[^}]*\}?/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/-moz-binding\s*:[^;]*;?/gi, '')
    .replace(/behavior\s*:[^;]*;?/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/url\s*\([^)]*\)/gi, 'none')
    .replace(/image-set\s*\([^)]*\)/gi, 'none')
    .replace(/position\s*:\s*fixed\b/gi, 'position: relative')
    .slice(0, 12000)
}
