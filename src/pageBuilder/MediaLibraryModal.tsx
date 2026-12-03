import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Image as ImageIcon, Loader2, Search, Trash2, Upload, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface MediaItem {
  name: string
  path: string
  url: string
  createdAt: string
}

const PRESET_IMAGES: MediaItem[] = [
  { name: 'Pasangan Formal', path: 'preset-1', url: '/images/couple-formal.jpg', createdAt: '' },
  { name: 'Pasangan Ivory', path: 'preset-2', url: '/images/couple-ivory.jpg', createdAt: '' },
  { name: 'Pasangan & Smartphone', path: 'preset-3', url: '/images/couple-phone.jpg', createdAt: '' },
  { name: 'Langit Hero SAISFI', path: 'preset-4', url: '/images/hero-sky.jpg', createdAt: '' },
]

/** Kompres gambar otomatis ke WebP <= 1600px agar ringan dimuat di halaman landing */
async function compressImageFile(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.size < 180 * 1024) return file
  return new Promise((resolve) => {
    const img = new Image()
    const objUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objUrl)
      const maxDim = 1600
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return resolve(file)
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => resolve(blob && blob.size < file.size ? blob : file),
        'image/webp',
        0.84,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      resolve(file)
    }
    img.src = objUrl
  })
}

export default function MediaLibraryModal({
  onPick,
  onClose,
}: {
  onPick: (url: string) => void
  onClose: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }
    setUserId(user.id)
    const folder = `${user.id}/builder-media`
    const { data, error: err } = await supabase.storage
      .from('invitation-assets')
      .list(folder, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    const mapped: MediaItem[] = (data ?? [])
      .filter((f) => f.name && !f.name.startsWith('.'))
      .map((f) => {
        const fullPath = `${folder}/${f.name}`
        const { data: pub } = supabase.storage.from('invitation-assets').getPublicUrl(fullPath)
        return {
          name: f.name,
          path: fullPath,
          url: pub.publicUrl,
          createdAt: f.created_at ?? '',
        }
      })
    setItems(mapped)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  async function handleUpload(file?: File | null) {
    if (!file || !userId) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      return setError('Format file harus JPG, PNG, atau WebP.')
    }
    if (file.size > 10 * 1024 * 1024) {
      return setError('Ukuran file maksimal 10 MB.')
    }

    setUploading(true)
    setError(null)
    try {
      const compressed = await compressImageFile(file)
      const ext = compressed.type === 'image/webp' ? 'webp' : file.name.split('.').pop() || 'jpg'
      const cleanBase = file.name
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32)
      const path = `${userId}/builder-media/${Date.now()}-${cleanBase || 'img'}.${ext}`

      const { error: upErr } = await supabase.storage
        .from('invitation-assets')
        .upload(path, compressed, { contentType: compressed.type || file.type, upsert: false })

      if (upErr) throw upErr
      await loadFiles()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleDelete(item: MediaItem) {
    if (item.path.startsWith('preset-')) return
    if (!window.confirm(`Hapus gambar "${item.name}" dari pustaka media?`)) return
    const { error: err } = await supabase.storage.from('invitation-assets').remove([item.path])
    if (err) return setError(err.message)
    setItems((prev) => prev.filter((x) => x.path !== item.path))
  }

  const q = search.trim().toLowerCase()
  const filteredUploads = items.filter((i) => !q || i.name.toLowerCase().includes(q))
  const filteredPresets = PRESET_IMAGES.filter((i) => !q || i.name.toLowerCase().includes(q))

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white text-[#111315] shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F95F] text-[#111315]">
              <ImageIcon size={17} />
            </span>
            <div>
              <h2 className="text-sm font-bold">Pustaka Media</h2>
              <p className="text-[11px] text-neutral-500">Unggah gambar (otomatis dikompres WebP) atau pilih aset yang ada</p>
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
              placeholder="Cari nama gambar…"
              className="w-full rounded-full border border-neutral-200 bg-white py-2 pr-3 pl-8 text-xs focus:border-[#1E7AD2] focus:outline-none"
            />
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUpload(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-4 py-2 text-xs font-bold text-[#111315] shadow-2xs hover:brightness-95 disabled:opacity-50"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? 'Mengunggah…' : 'Unggah Gambar'}
            </button>
          </div>
        </div>

        {error && <p className="mx-6 mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-700">{error}</p>}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          <div>
            <p className="mb-2.5 text-xs font-bold text-neutral-700">Unggahan Saya ({filteredUploads.length})</p>
            {loading ? (
              <p className="py-8 text-center text-xs text-neutral-400">Memuat pustaka media…</p>
            ) : filteredUploads.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-neutral-200 py-8 text-center text-xs text-neutral-400">
                Belum ada gambar yang diunggah. Klik tombol Unggah Gambar di kanan atas.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {filteredUploads.map((it) => (
                  <div
                    key={it.path}
                    className="group relative overflow-hidden rounded-2xl border border-neutral-200 bg-[#F6F8FB]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onPick(it.url)
                        onClose()
                      }}
                      className="block w-full text-left"
                    >
                      <img src={it.url} alt={it.name} className="aspect-square w-full object-cover" />
                      <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-neutral-700">{it.name}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(it)}
                      title="Hapus media"
                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-rose-600 opacity-0 shadow-xs transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold text-neutral-700">Aset Bawaan SAISFI</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {filteredPresets.map((it) => (
                <button
                  key={it.path}
                  type="button"
                  onClick={() => {
                    onPick(it.url)
                    onClose()
                  }}
                  className="group overflow-hidden rounded-2xl border border-neutral-200 bg-[#F6F8FB] text-left transition hover:border-[#1E7AD2]"
                >
                  <div className="relative">
                    <img src={it.url} alt={it.name} className="aspect-square w-full object-cover" />
                    <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315] opacity-0 shadow-xs transition group-hover:opacity-100">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </div>
                  <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-neutral-700">{it.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
