import { maxPhotoDimension, maxUploadBytes } from '../config/photoCatalog'

async function encode(bitmap: ImageBitmap, limit: number, thumbnail = false) {
  const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser could not prepare the photograph.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  for (const quality of thumbnail ? [.78, .6] : [.89, .79, .68]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality))
    if (blob?.type !== 'image/webp') throw new Error('This browser does not support WebP uploads.')
    if (blob.size <= (thumbnail ? 250_000 : maxUploadBytes)) return blob
  }
  throw new Error('Try a smaller export of this photograph.')
}

export async function preparePhoto(file: File) {
  if (file.size > 25_000_000) throw new Error('Choose an image under 25 MB.')
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error('Choose a JPEG, PNG, WebP, or AVIF photograph.')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This image could not be opened. Try exporting it as JPEG.')
  })
  try {
    const photo = await encode(bitmap, maxPhotoDimension)
    const thumbnail = await encode(bitmap, 480, true)
    return { photo, thumbnail }
  } finally {
    bitmap.close()
  }
}
