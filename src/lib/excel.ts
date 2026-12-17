import { publicUrl } from './domains'
import { normalizePhone } from './phone'
import { neutralizeSpreadsheetCell } from './safeUrl'
import type { GuestRow } from '@/types/db'

export interface ParsedGuest {
  name: string
  phone: string | null
  group: string | null
}

export interface ParseResult {
  valid: ParsedGuest[]
  warnings: { row: number; reason: string }[] // tetap diimpor, tapi perlu perhatian
  errors: { row: number; reason: string }[] // dilewati
}

const KEYS = {
  name: ['nama', 'name', 'nama tamu'],
  phone: ['no wa', 'nomor wa', 'no whatsapp', 'whatsapp', 'wa', 'hp', 'no hp', 'phone', 'telepon'],
  group: ['grup', 'group', 'kategori'],
}

const pick = (row: Record<string, unknown>, keys: string[]) => {
  for (const k of Object.keys(row)) {
    if (keys.includes(k.trim().toLowerCase())) return String(row[k] ?? '').trim()
  }
  return ''
}

const MAX_EXCEL_BYTES = 2 * 1024 * 1024 // 2 MB batas ukuran file spreadsheet
const MAX_EXCEL_ROWS = 2000 // Maksimal 2.000 baris tamu per impor

export async function parseGuestsBuffer(buf: ArrayBuffer): Promise<ParseResult> {
  if (buf.byteLength > MAX_EXCEL_BYTES) {
    throw new Error('Ukuran file Excel/CSV terlalu besar (maksimal 2 MB).')
  }
  const XLSX = await import('xlsx')
  const wb = XLSX.read(buf, { sheetRows: MAX_EXCEL_ROWS + 1 })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '', raw: false })

  const res: ParseResult = { valid: [], warnings: [], errors: [] }
  const seen = new Set<string>()

  rows.slice(0, MAX_EXCEL_ROWS).forEach((r, i) => {
    const row = i + 2 // baris 1 = header
    const name = pick(r, KEYS.name).slice(0, 120)
    const rawPhone = pick(r, KEYS.phone).slice(0, 40)
    const groupRaw = pick(r, KEYS.group).slice(0, 80)
    const group = groupRaw || null

    if (!name) return void res.errors.push({ row, reason: 'Nama kosong' })

    const phone = normalizePhone(rawPhone)
    if (rawPhone && !phone) {
      res.warnings.push({ row, reason: `Nomor tidak valid: "${rawPhone}" (tamu tetap diimpor tanpa nomor)` })
    }
    if (!rawPhone) {
      res.warnings.push({ row, reason: 'Nomor WA kosong' })
    }

    // Jika nomor WA kosong, bedakan berdasarkan grup agar dua tamu bernama sama (mis. "Budi" Keluarga & "Budi" Kantor) tetap masuk
    const key = phone ? `${name.toLowerCase()}|${phone}` : `${name.toLowerCase()}||${(group ?? '').toLowerCase()}`
    if (seen.has(key)) return void res.errors.push({ row, reason: 'Duplikat (nama dan nomor/grup sama)' })
    seen.add(key)

    res.valid.push({ name, phone, group })
  })
  return res
}

export async function parseGuestsFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_EXCEL_BYTES) {
    throw new Error('Ukuran file Excel/CSV terlalu besar (maksimal 2 MB).')
  }
  return parseGuestsBuffer(await file.arrayBuffer())
}

export async function downloadGuestTemplate() {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.aoa_to_sheet([
    ['Nama', 'No WA', 'Grup'],
    ['Budi Santoso', '081234567890', 'Keluarga'],
    ['Siti Aminah', '+6281298765432', 'Teman Kantor'],
  ])
  ws['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 18 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Tamu')
  XLSX.writeFile(wb, 'template-tamu.xlsx')
}

export async function exportGuestsToExcel(guests: GuestRow[], invSlug: string) {
  const XLSX = await import('xlsx')
  const header = ['Nama', 'No WA', 'Grup', 'Link Undangan', 'Status Kirim', 'Status Dibuka', 'Jumlah Buka']
  const rows = guests.map((g) => [
    neutralizeSpreadsheetCell(g.name),
    neutralizeSpreadsheetCell(g.phone ?? ''),
    neutralizeSpreadsheetCell(g.group_name ?? ''),
    publicUrl(`/invite/${invSlug}/${g.slug}`),
    g.wa_sent_at ? new Date(g.wa_sent_at).toLocaleString('id-ID') : 'Belum',
    g.opened_at ? new Date(g.opened_at).toLocaleString('id-ID') : 'Belum',
    g.open_count,
  ])
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  ws['!cols'] = [
    { wch: 26 },
    { wch: 16 },
    { wch: 16 },
    { wch: 44 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Tamu')
  XLSX.writeFile(wb, `daftar-tamu-${invSlug}.xlsx`)
}
