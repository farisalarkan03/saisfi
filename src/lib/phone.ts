/** Ubah berbagai format nomor menjadi 628xxxxxxxx. Return null jika tidak valid. */
export function normalizePhone(raw: unknown): string | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const hasPlus = s.startsWith('+')
  let d = s.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (!hasPlus && d.startsWith('8')) d = '62' + d // Excel sering menghapus angka 0 di depan
  return /^\d{9,15}$/.test(d) ? d : null
}
