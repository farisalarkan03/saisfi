import { nanoid } from 'nanoid'
import { supabase } from './supabase'

export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas context tidak tersedia')
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Kompres gambar gagal'))),
      'image/webp',
      quality,
    ),
  )
}

export async function uploadImage(
  ownerId: string,
  invitationId: string,
  file: File,
  hd = false,
): Promise<string> {
  const blob = await compressImage(file, hd ? 2400 : 1600, hd ? 0.92 : 0.82)
  const path = `${ownerId}/${invitationId}/${nanoid(10)}.webp`
  const { error } = await supabase.storage
    .from('invitation-assets')
    .upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from('invitation-assets').getPublicUrl(path).data.publicUrl
}

// Musik (mp3) diunggah langsung tanpa kompres, batas 10 MB diatur di bucket.
export async function uploadAudio(ownerId: string, invitationId: string, file: File): Promise<string> {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Ukuran file audio melebihi batas 10 MB')
  }
  const path = `${ownerId}/${invitationId}/${nanoid(10)}.mp3`
  const { error } = await supabase.storage
    .from('invitation-assets')
    .upload(path, file, { contentType: 'audio/mpeg', cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from('invitation-assets').getPublicUrl(path).data.publicUrl
}
