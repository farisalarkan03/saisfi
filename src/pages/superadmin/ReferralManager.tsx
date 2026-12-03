import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Plus, Shuffle, Ticket, Trash2 } from 'lucide-react'
import { formatRupiah } from '@/lib/plans'
import { supabase } from '@/lib/supabase'

interface ReferralRow {
  id: string
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
  note: string | null
  created_at: string
}

const CODE_RE = /^[A-Z0-9_-]{3,24}$/

function randomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return `SAISFI${Array.from(bytes, (b) => chars[b % chars.length]).slice(0, 4).join('')}`
}

function discountLabel(r: ReferralRow): string {
  return r.discount_type === 'percent' ? `${r.discount_value}% OFF` : `- ${formatRupiah(r.discount_value)}`
}

export default function ReferralManager({
  dark,
  cardBg,
  subSurface,
  mutedText,
}: {
  dark: boolean
  cardBg: string
  subSurface: string
  mutedText: string
}) {
  const [rows, setRows] = useState<ReferralRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [code, setCode] = useState('')
  const [type, setType] = useState<'percent' | 'fixed'>('percent')
  const [value, setValue] = useState('')
  const [maxUses, setMaxUses] = useState('')
  const [expires, setExpires] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('referral_codes')
      .select('*')
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setRows((data ?? []) as ReferralRow[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleCreate() {
    setError(null)
    setNotice(null)
    const cleanCode = code.trim().toUpperCase()
    const num = Number(value)

    if (!CODE_RE.test(cleanCode)) {
      return setError('Kode 3-24 karakter: huruf kapital, angka, tanda - atau _')
    }
    if (!Number.isInteger(num) || num <= 0) return setError('Nilai potongan harus berupa angka bulat positif')
    if (type === 'percent' && num > 90) return setError('Potongan persen maksimal 90%')
    if (type === 'fixed' && num < 1000) return setError('Potongan nominal minimal Rp 1.000')

    const uses = maxUses.trim() ? Number(maxUses) : null
    if (uses !== null && (!Number.isInteger(uses) || uses <= 0)) return setError('Kuota pemakaian harus angka bulat positif')

    setSaving(true)
    const { error: err } = await supabase.from('referral_codes').insert({
      code: cleanCode,
      discount_type: type,
      discount_value: num,
      max_uses: uses,
      expires_at: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
      note: note.trim() || null,
    })
    setSaving(false)

    if (err) {
      return setError(err.code === '23505' ? `Kode ${cleanCode} sudah ada, gunakan kode lain.` : err.message)
    }
    setNotice(`Kode ${cleanCode} berhasil dibuat.`)
    setCode('')
    setValue('')
    setMaxUses('')
    setExpires('')
    setNote('')
    load()
  }

  async function toggleActive(r: ReferralRow) {
    setError(null)
    const { error: err } = await supabase
      .from('referral_codes')
      .update({ is_active: !r.is_active })
      .eq('id', r.id)
    if (err) return setError(err.message)
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_active: !r.is_active } : x)))
  }

  async function remove(r: ReferralRow) {
    if (!window.confirm(`Hapus kode referral ${r.code}?`)) return
    setError(null)
    const { error: err } = await supabase.from('referral_codes').delete().eq('id', r.id)
    if (err) return setError(err.message)
    setRows((prev) => prev.filter((x) => x.id !== r.id))
  }

  async function copy(r: ReferralRow) {
    try {
      await navigator.clipboard.writeText(r.code)
      setCopiedId(r.id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // abaikan
    }
  }

  const inputCls = `w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#D9F95F] ${subSurface}`
  const now = Date.now()

  return (
    <div className="space-y-5">
      <div className={`rounded-[24px] p-4 sm:p-6 ${cardBg}`}>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315]">
            <Ticket size={16} />
          </span>
          <div>
            <h2 className="text-base font-bold sm:text-lg">Kode Referral</h2>
            <p className={`text-xs ${mutedText}`}>Buat kode potongan harga yang bisa dipakai customer saat checkout.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">Kode</span>
            <div className="flex gap-1.5">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={24}
                placeholder="HEMAT20"
                className={`${inputCls} font-mono tracking-wide`}
              />
              <button
                type="button"
                onClick={() => setCode(randomCode())}
                title="Buat kode acak"
                className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl ${subSurface} hover:text-emerald-600`}
              >
                <Shuffle size={14} />
              </button>
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">Jenis Potongan</span>
            <select value={type} onChange={(e) => setType(e.target.value as 'percent' | 'fixed')} className={inputCls}>
              <option value="percent">Persen (%)</option>
              <option value="fixed">Nominal (Rp)</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">{type === 'percent' ? 'Besar Potongan (1-90 %)' : 'Besar Potongan (Rp)'}</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={type === 'percent' ? '20' : '10000'}
              className={inputCls}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">Kuota Pemakaian (opsional)</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Tanpa batas"
              className={inputCls}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">Berlaku Sampai (opsional)</span>
            <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={inputCls} />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold">Catatan Internal (opsional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. Promo Ramadhan" className={inputCls} />
          </label>
        </div>

        {error && <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-700">{error}</p>}
        {notice && <p className="mt-3 rounded-xl bg-[#F3FDD0] px-3.5 py-2 text-xs text-[#3D5200]">{notice}</p>}

        <button
          type="button"
          disabled={saving}
          onClick={handleCreate}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D9F95F] px-5 py-2.5 text-xs font-bold text-[#111315] shadow-xs transition hover:brightness-95 disabled:opacity-60 sm:w-auto"
        >
          <Plus size={14} /> {saving ? 'Menyimpan…' : 'Buat Kode Referral'}
        </button>
      </div>

      <div className={`rounded-[24px] p-4 sm:p-6 ${cardBg}`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold">Daftar Kode ({rows.length})</h3>
        </div>

        {loading ? (
          <p className={`py-10 text-center text-xs ${mutedText}`}>Memuat kode referral…</p>
        ) : rows.length === 0 ? (
          <p className={`rounded-2xl p-10 text-center text-xs ${subSurface} ${mutedText}`}>
            Belum ada kode referral. Buat kode pertama Anda di atas.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((r) => {
              const expired = r.expires_at ? new Date(r.expires_at).getTime() < now : false
              const full = r.max_uses !== null && r.used_count >= r.max_uses
              const live = r.is_active && !expired && !full
              return (
                <div key={r.id} className={`rounded-2xl p-4 ${subSurface} ${live ? '' : 'opacity-70'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm font-extrabold tracking-wide">{r.code}</p>
                      <p className="mt-0.5 text-xs font-bold text-emerald-600">{discountLabel(r)}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        live
                          ? 'bg-[#D9F95F] text-[#111315]'
                          : dark
                            ? 'bg-white/10 text-zinc-400'
                            : 'bg-neutral-200 text-neutral-600'
                      }`}
                    >
                      {live ? 'Aktif' : expired ? 'Kedaluwarsa' : full ? 'Kuota Habis' : 'Nonaktif'}
                    </span>
                  </div>

                  <div className={`mt-2.5 space-y-0.5 text-[11px] ${mutedText}`}>
                    <p>
                      Terpakai: <strong className={dark ? 'text-zinc-200' : 'text-neutral-800'}>{r.used_count}</strong>
                      {r.max_uses !== null ? ` / ${r.max_uses}` : ' (tanpa batas)'}
                    </p>
                    <p>
                      Berlaku:{' '}
                      {r.expires_at
                        ? `s/d ${new Date(r.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`
                        : 'tanpa batas waktu'}
                    </p>
                    {r.note && <p className="truncate">Catatan: {r.note}</p>}
                  </div>

                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleActive(r)}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${dark ? 'bg-white/10' : 'bg-white'} hover:text-emerald-600`}
                    >
                      {r.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copy(r)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${dark ? 'bg-white/10' : 'bg-white'} hover:text-emerald-600`}
                    >
                      {copiedId === r.id ? <Check size={11} /> : <Copy size={11} />}
                      {copiedId === r.id ? 'Tersalin' : 'Salin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      className="ml-auto inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600 hover:bg-rose-500 hover:text-white"
                      title="Hapus kode"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
