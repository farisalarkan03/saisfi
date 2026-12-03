import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, FolderOpen, Loader2, Plus, Upload, X } from 'lucide-react'
import { OrnamentDivider, useInvitation } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { useSession } from '@/hooks/useSession'
import { formatBytes, uploadImageWithMeta } from '@/lib/image'
import { getPlan } from '@/lib/plans'
import MediaLibraryModal from '@/pageBuilder/MediaLibraryModal'
import { useBuilder } from '@/stores/builderStore'
import { styleOf } from '@/templates'
import type { PropsOf } from '@/types/sections'
import { SelectField, TextField } from './fields/Fields'
import { ListField } from './fields/ListField'

export default function Gallery({ props }: { props: PropsOf<'gallery'> }) {
  const { templateId } = useInvitation()
  const variant = props.variant ?? styleOf(templateId).variants.gallery ?? 'grid'
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const [carouselIdx, setCarouselIdx] = useState(0)

  const images = props.images.filter((img) => Boolean(img.url))

  const prevLightbox = () =>
    setLightboxIdx((i) => (i === null ? null : (i - 1 + images.length) % images.length))
  const nextLightbox = () =>
    setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length))

  return (
    <section className="px-6 py-12 text-center">
      <p className="text-xs tracking-[0.25em] uppercase opacity-70">Galeri</p>
      <h2 className="inv-heading mt-2 text-3xl font-semibold">Momen Bahagia</h2>
      <OrnamentDivider />

      {images.length === 0 ? (
        <p className="mt-6 text-xs opacity-60">Belum ada foto di galeri.</p>
      ) : variant === 'carousel' ? (
        <div className="mt-6 space-y-3">
          <div className="relative overflow-hidden" style={{ borderRadius: 'var(--radius)' }}>
            <button
              type="button"
              onClick={() => setLightboxIdx(carouselIdx)}
              className="block w-full"
            >
              <img
                src={images[carouselIdx % images.length].url}
                alt={images[carouselIdx % images.length].caption || 'Foto galeri'}
                className="aspect-[4/5] w-full object-cover"
              />
            </button>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setCarouselIdx((i) => (i - 1 + images.length) % images.length)}
                  className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white"
                  aria-label="Sebelumnya"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setCarouselIdx((i) => (i + 1) % images.length)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white"
                  aria-label="Berikutnya"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
          {images[carouselIdx % images.length].caption && (
            <p className="text-xs opacity-75">{images[carouselIdx % images.length].caption}</p>
          )}
          <div className="flex justify-center gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCarouselIdx(idx)}
                className="h-2 w-2 rounded-full transition-opacity"
                style={{
                  backgroundColor: 'var(--c-primary)',
                  opacity: idx === carouselIdx % images.length ? 1 : 0.3,
                }}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      ) : variant === 'masonry' ? (
        <div className="mt-6 columns-2 gap-2.5 space-y-2.5">
          {images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="block w-full overflow-hidden break-inside-avoid"
              style={{ borderRadius: 'var(--radius)' }}
            >
              <img src={img.url} alt={img.caption || `Foto ${idx + 1}`} className="w-full object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="overflow-hidden"
              style={{ borderRadius: 'var(--radius)' }}
            >
              <img
                src={img.url}
                alt={img.caption || `Foto ${idx + 1}`}
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxIdx !== null && images[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 text-white"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2 hover:bg-white/25"
            aria-label="Tutup lightbox"
          >
            <X size={20} />
          </button>
          <div className="relative flex max-h-[80vh] max-w-md items-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={images[lightboxIdx].url}
              alt={images[lightboxIdx].caption || 'Preview'}
              className="max-h-[75vh] w-auto rounded-lg object-contain"
            />
          </div>
          {images[lightboxIdx].caption && (
            <p className="mt-3 text-center text-sm text-white/85">{images[lightboxIdx].caption}</p>
          )}
          {images.length > 1 && (
            <div className="mt-4 flex gap-4" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={prevLightbox}
                className="rounded-full bg-white/15 px-4 py-1.5 text-xs hover:bg-white/25"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={nextLightbox}
                className="rounded-full bg-white/15 px-4 py-1.5 text-xs hover:bg-white/25"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export function GalleryEditor({
  props,
  onChange,
}: {
  props: PropsOf<'gallery'>
  onChange: (patch: Partial<PropsOf<'gallery'>>) => void
}) {
  const { session } = useSession()
  const invitationId = useBuilder((s) => s.draft?.id)
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const entitlement = getPlan(planCode)
  const maxAllowed = entitlement.maxGallery > 0 ? entitlement.maxGallery : 5
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [compressNote, setCompressNote] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleMultiUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    if (!session?.user.id || !invitationId) {
      setError('Sesi admin tidak ditemukan')
      return
    }
    const remaining = maxAllowed - props.images.length
    if (remaining <= 0) {
      setError(`Batas maksimal galeri paket ${entitlement.name} adalah ${maxAllowed} foto.`)
      return
    }
    setUploading(true)
    setError(null)
    setCompressNote(null)
    try {
      const uploaded: { url: string; caption: string }[] = []
      let totalOrig = 0
      let totalComp = 0
      for (const file of Array.from(files).slice(0, remaining)) {
        const res = await uploadImageWithMeta(file, entitlement.galleryHd)
        totalOrig += res.originalSize
        totalComp += res.compressedSize
        uploaded.push({ url: res.url, caption: '' })
      }
      onChange({ images: [...props.images, ...uploaded] })
      if (totalOrig > totalComp) {
        const pct = Math.round(((totalOrig - totalComp) / totalOrig) * 100)
        setCompressNote(
          `${uploaded.length} foto dikompres otomatis: ${formatBytes(totalOrig)} → ${formatBytes(totalComp)} (-${pct}%)`,
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function addByUrl() {
    const trimmed = urlInput.trim()
    if (!trimmed) return
    try {
      new URL(trimmed)
    } catch {
      setError('URL gambar tidak valid')
      return
    }
    setError(null)
    onChange({ images: [...props.images, { url: trimmed, caption: '' }] })
    setUrlInput('')
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-[11px] text-neutral-600">
        Kuota galeri paket <strong>{entitlement.name}</strong>:{' '}
        <strong>{props.images.length} / {entitlement.maxGallery || 0}</strong> foto
        {entitlement.galleryHd ? ' (Kualitas HD)' : ''}
      </div>
      {entitlement.maxGallery === 0 && (
        <PlanLockBanner required="silver" featureName="Galeri Foto Publik" />
      )}
      <SelectField
        label="Varian Galeri"
        value={props.variant}
        onChange={(variant) => onChange({ variant })}
        options={[
          { value: 'grid', label: 'Grid' },
          { value: 'masonry', label: 'Masonry' },
          { value: 'carousel', label: 'Carousel' },
        ]}
      />

      <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handleMultiUpload(e.target.files)}
          className="hidden"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Mengompres…' : 'Upload Foto'}
          </button>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <FolderOpen size={14} /> Foto Saya
          </button>
        </div>

        <div className="flex gap-1.5">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Atau tempel URL foto…"
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={addByUrl}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:bg-neutral-50"
          >
            <Plus size={13} /> Tambah
          </button>
        </div>
        {compressNote && <p className="text-[11px] font-medium text-emerald-700">{compressNote}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>

      {libraryOpen && (
        <MediaLibraryModal
          onPick={(pickedUrl) => {
            if (props.images.length >= maxAllowed) {
              setError(`Batas maksimal galeri paket ${entitlement.name} adalah ${maxAllowed} foto.`)
              return
            }
            onChange({ images: [...props.images, { url: pickedUrl, caption: '' }] })
          }}
          onClose={() => setLibraryOpen(false)}
        />
      )}

      <ListField
        label={`Foto (${props.images.length})`}
        items={props.images}
        onChange={(images) => onChange({ images })}
        addLabel="Tambah URL"
        createItem={() => ({ url: 'https://placehold.co/800x800', caption: '' })}
        renderItem={(img, _idx, update) => (
          <div className="space-y-2">
            <img src={img.url} alt={img.caption || 'Foto'} className="h-24 w-full rounded object-cover" />
            <TextField
              label="Caption (opsional)"
              value={img.caption}
              onChange={(caption) => update({ caption })}
            />
          </div>
        )}
      />
    </div>
  )
}
