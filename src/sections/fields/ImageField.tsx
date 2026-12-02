import { useRef, useState } from 'react'
import { Upload, X, Loader2 } from 'lucide-react'
import { uploadImage } from '@/lib/image'
import { useBuilder } from '@/stores/builderStore'
import { useSession } from '@/hooks/useSession'
import { FieldWrap } from './Fields'

interface ImageFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
  hint?: string
}

export function ImageField({ label, value, onChange, hint }: ImageFieldProps) {
  const { session } = useSession()
  const invitationId = useBuilder((s) => s.draft?.id)
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    if (!session?.user.id || !invitationId) {
      setError('Sesi admin tidak ditemukan')
      return
    }
    setUploading(true)
    setError(null)
    try {
      const url = await uploadImage(session.user.id, invitationId, file)
      onChange(url)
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

        <div className="flex items-center gap-2">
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
            {uploading ? 'Mengunggah…' : value ? 'Ganti Foto' : 'Upload Foto'}
          </button>
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="atau tempel URL gambar"
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </FieldWrap>
  )
}
