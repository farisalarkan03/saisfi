import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Image as ImageIcon, Loader2, Search, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { useSession } from '@/hooks/useSession'
import { deleteMyMedia, formatBytes, listMyMedia, uploadImageWithMeta, type R2MediaItem } from '@/lib/image'

export default function MediaLibraryModal({
  onPick,
  onClose,
}: {
  onPick: (url: string) => void
  onClose: () => void
}) {
  const { session } = useSession()
  const currentUserId = session?.user?.id ?? null
  const currentEmail = session?.user?.email ?? ''

  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<R2MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [compressNotice, setCompressNotice] = useState<string | null>(null)

  const loadFiles = useCallback(async () => {
    if (!currentUserId) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const list = await listMyMedia('image')
      setItems(list)
    } catch (err) {
      setItems([])
      setError(err instanceof Error ? err.message : 'Gagal memuat foto akun Anda.')
    } finally {
      setLoading(false)
    }
  }, [currentUserId])

  // Muat ulang setiap kali akun berubah agar tidak pernah tercampur antar akun
  useEffect(() => {
    setItems([])
    loadFiles()
  }, [currentUserId, loadFiles])

  async function handleUploadFiles(files: FileList | null) {
    if (!files || files.length === 0 || !currentUserId) return

    setUploading(true)
    setError(null)
    setCompressNotice(null)
    try {
      let totalBefore = 0
      let totalAfter = 0
      let lastUrl = ''

      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          throw new Error(`File "${file.name}" bukan gambar (gunakan JPG, PNG, atau WebP).`)
        }
        const res = await uploadImageWithMeta(file, false)
        totalBefore += res.originalSize
        totalAfter += res.compressedSize
        lastUrl = res.url
      }

      const savedPct =
        totalBefore > totalAfter ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100) : 0
      setCompressNotice(
        savedPct > 0
          ? `Dikompres otomatis: ${formatBytes(totalBefore)} → ${formatBytes(totalAfter)} (hemat ${savedPct}%) · Tersimpan di Cloudflare R2`
          : `Berhasil diunggah (${formatBytes(totalAfter)}) · Tersimpan di Cloudflare R2`,
      )

      await loadFiles()
      // Jika hanya unggah 1 gambar, tetap tampilkan di galeri agar user bisa langsung klik atau kelola
      void lastUrl
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleDelete(item: R2MediaItem) {
    if (!window.confirm(`Hapus gambar "${item.name}" dari penyimpanan akun Anda?`)) return
    setError(null)
    try {
      await deleteMyMedia(item.key)
      setItems((prev) => prev.filter((x) => x.key !== item.key))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus gambar')
    }
  }

  const q = search.trim().toLowerCase()
  const filteredUploads = items.filter((i) => !q || i.name.toLowerCase().includes(q))

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F95F] text-[#111315]">
              <ImageIcon size={17} />
            </span>
            <div>
              <h2 className="text-sm font-bold">Galeri Foto Akun Saya</h2>
              <p className="flex items-center gap-1 text-[11px] text-neutral-500">
                <ShieldCheck size={12} className="text-emerald-600" />
                <span>
                  Pribadi untuk {currentEmail || 'akun Anda'} · Otomatis dikompres kecil ke Cloudflare R2
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X size={17} />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-[#F6F8FB] px-6 py-3">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari foto unggahan saya…"
              className="w-full rounded-full border border-neutral-200 bg-white py-2 pr-3 pl-8 text-xs focus:border-[#1E7AD2] focus:outline-none"
            />
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUploadFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading || !currentUserId}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-bold text-[#111315] shadow-2xs hover:brightness-95 disabled:opacity-50"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? 'Mengompres & Mengunggah…' : 'Upload Foto Baru'}
            </button>
          </div>
        </div>

        {compressNotice && (
          <p className="mx-6 mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
            <span>{compressNotice}</span>
          </p>
        )}

        {error && <p className="mx-6 mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-700">{error}</p>}

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-bold text-neutral-700">
              Foto Tersimpan Milik Saya ({filteredUploads.length})
            </p>
            <span className="text-[11px] text-neutral-400">Hanya terlihat oleh akun Anda</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-neutral-400">
              <Loader2 size={16} className="animate-spin text-[#1E7AD2]" />
              <span>Memuat foto pribadi Anda…</span>
            </div>
          ) : filteredUploads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-200 py-12 text-center text-xs text-neutral-400">
              <p className="font-semibold text-neutral-600">Belum ada foto yang Anda unggah</p>
              <p className="mt-1">
                Klik tombol <strong>Upload Foto Baru</strong> di kanan atas. Foto otomatis dikompresi menjadi kecil dan hanya terlihat di akun Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {filteredUploads.map((it) => (
                <div
                  key={it.key}
                  className="group relative overflow-hidden rounded-2xl border border-neutral-200 bg-[#F6F8FB] transition hover:border-[#1E7AD2]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onPick(it.url)
                      onClose()
                    }}
                    className="block w-full text-left"
                  >
                    <img src={it.url} alt={it.name} loading="lazy" className="aspect-square w-full object-cover" />
                    <div className="flex items-center justify-between gap-1 px-2.5 py-1.5">
                      <p className="truncate text-[11px] font-medium text-neutral-700">{it.name}</p>
                      <span className="shrink-0 text-[10px] text-neutral-400">{formatBytes(it.size)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(it)}
                    title="Hapus foto dari akun saya"
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-rose-600 opacity-0 shadow-xs transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
