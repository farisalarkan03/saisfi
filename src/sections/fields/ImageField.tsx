import { useRef, useState } from 'react'
import { FolderOpen, Loader2, Upload, X } from 'lucide-react'
import { useSession } from '@/hooks/useSession'
import { formatBytes, uploadImageWithMeta } from '@/lib/image'
import MediaLibraryModal from '@/pageBuilder/MediaLibraryModal'
import { FieldWrap } from './Fields'

interface ImageFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
  hint?: string
}

export function ImageField({ label, value, onChange, hint }: ImageFieldProps) {
  const { session } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [savedNote, setSavedNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    if (!session?.user.id) {
      setError('Sesi akun tidak ditemukan, silakan login ulang')
      return
    }
    setUploading(true)
    setError(null)
    setSavedNote(null)
    try {
      const res = await uploadImageWithMeta(file, false)
      onChange(res.url)
      const savedPct =
        res.originalSize > res.compressedSize
          ? Math.round(((res.originalSize - res.compressedSize) / res.originalSize) * 100)
          : 0
      setSavedNote(
        savedPct > 0
          ? `Dikompres otomatis: ${formatBytes(res.originalSize)} → ${formatBytes(res.compressedSize)} (-${savedPct}%)`
          : `Tersimpan (${formatBytes(res.compressedSize)})`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <FieldWrap label={label} hint={hint}>
      <div className="space-y-2">
        {value && (
          <div className="relative overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
            <img src={value} alt={label} className="h-32 w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute top-1.5 right-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-black"
              aria-label="Hapus gambar"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Mengompres…' : value ? 'Ganti Foto' : 'Upload Foto'}
          </button>

          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            title="Pilih dari foto unggahan akun saya"
          >
            <FolderOpen size={13} /> Foto Saya
          </button>

          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="atau tempel URL"
            className="min-w-[120px] flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {savedNote && <p className="text-[11px] font-medium text-emerald-700">{savedNote}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}

        {libraryOpen && (
          <MediaLibraryModal
            onPick={(pickedUrl) => onChange(pickedUrl)}
            onClose={() => setLibraryOpen(false)}
          />
        )}
      </div>
    </FieldWrap>
  )
}
