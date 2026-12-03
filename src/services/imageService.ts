/**
 * Procesamiento de fotografías en el navegador (APIs nativas, sin librerías):
 * validar → decodificar respetando la orientación EXIF → redimensionar a 1920 px
 * → JPEG (objetivo ~0.5–1 MB) → miniatura de 480 px → fecha de captura EXIF.
 *
 * HEIC/HEIF: Safari en iPhone normalmente entrega JPEG al elegir desde la galería.
 * Si el navegador no puede decodificar el archivo, se informa con un mensaje claro;
 * no se afirma compatibilidad con formatos que el navegador no soporta.
 */

export const MAX_DIMENSION = 1920
export const THUMB_DIMENSION = 480
export const MAX_INPUT_BYTES = 40 * 1024 * 1024
export const TARGET_BYTES = 1024 * 1024

export type ImageErrorCode = 'UNSUPPORTED' | 'TOO_LARGE' | 'HEIC_UNSUPPORTED' | 'DECODE_FAILED' | 'ENCODE_FAILED'

export class ImageError extends Error {
  readonly code: ImageErrorCode
  constructor(code: ImageErrorCode, message: string) {
    super(message)
    this.name = 'ImageError'
    this.code = code
  }
}

export interface ProcessedImage {
  blob: Blob
  thumbBlob: Blob
  width: number
  height: number
  capturedAt: string | null
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i
const HEIC = /heic|heif/i

export function validateImageFile(file: File): void {
  const looksLikeImage = file.type.startsWith('image/') || IMAGE_EXT.test(file.name)
  if (!looksLikeImage) throw new ImageError('UNSUPPORTED', `«${file.name}» no es una imagen.`)
  if (file.size === 0) throw new ImageError('UNSUPPORTED', `«${file.name}» está vacío.`)
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('TOO_LARGE', `«${file.name}» supera 40 MB.`)
}

export function computeTargetSize(width: number, height: number, max: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 }
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

type Drawable = ImageBitmap | HTMLImageElement

async function decode(file: File): Promise<{ source: Drawable; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
    } catch {
      /* algunos Safari: probar con <img> */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) }
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ImageError('ENCODE_FAILED', 'No se pudo comprimir la foto.'))), 'image/jpeg', quality),
  )
}

function draw(source: Drawable, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('ENCODE_FAILED', 'El navegador no permite procesar imágenes.')
  ctx.fillStyle = '#ffffff' // PNG transparentes → fondo blanco en JPEG
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

export async function processImage(file: File): Promise<ProcessedImage> {
  validateImageFile(file)
  let decoded
  try {
    decoded = await decode(file)
  } catch {
    if (HEIC.test(file.type) || HEIC.test(file.name)) {
      throw new ImageError(
        'HEIC_UNSUPPORTED',
        `Este navegador no puede abrir fotos HEIC («${file.name}»). En el iPhone, elige la foto desde la app (se convierte a JPEG) o activa Ajustes → Cámara → Formatos → «Más compatible».`,
      )
    }
    throw new ImageError('DECODE_FAILED', `No pudimos abrir «${file.name}». Prueba con otra foto.`)
  }
  try {
    const main = computeTargetSize(decoded.width, decoded.height, MAX_DIMENSION)
    const canvas = draw(decoded.source, main.width, main.height)
    let blob = await toBlob(canvas, 0.86)
    for (const q of [0.78, 0.7, 0.62]) {
      if (blob.size <= TARGET_BYTES * 1.2) break
      blob = await toBlob(canvas, q)
    }
    const t = computeTargetSize(decoded.width, decoded.height, THUMB_DIMENSION)
    const thumbBlob = await toBlob(draw(decoded.source, t.width, t.height), 0.74)
    const capturedAt = await readExifDate(file).catch(() => null)
    return { blob, thumbBlob, width: main.width, height: main.height, capturedAt }
  } finally {
    decoded.close()
  }
}

/** Lee DateTimeOriginal (0x9003) de un JPEG. Devuelve ISO o null. */
export async function readExifDate(file: Blob): Promise<string | null> {
  const buf = await file.slice(0, 256 * 1024).arrayBuffer()
  return parseExifDate(new DataView(buf))
}

export function parseExifDate(view: DataView): string | null {
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null
  let offset = 2
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset)
    const size = view.getUint16(offset + 2)
    if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
      const tiff = offset + 10
      const little = view.getUint16(tiff) === 0x4949
      const u16 = (o: number) => view.getUint16(o, little)
      const u32 = (o: number) => view.getUint32(o, little)
      const readTag = (ifd: number, tag: number): number | null => {
        if (ifd + 2 > view.byteLength) return null
        const count = u16(ifd)
        for (let i = 0; i < count; i++) {
          const entry = ifd + 2 + i * 12
          if (entry + 12 > view.byteLength) return null
          if (u16(entry) === tag) return entry
        }
        return null
      }
      const ifd0 = tiff + u32(tiff + 4)
      const exifPtr = readTag(ifd0, 0x8769)
      if (exifPtr === null) return null
      const exifIfd = tiff + u32(exifPtr + 8)
      const dateEntry = readTag(exifIfd, 0x9003) ?? readTag(ifd0, 0x0132)
      if (dateEntry === null) return null
      const strOffset = tiff + u32(dateEntry + 8)
      let text = ''
      for (let i = 0; i < 19 && strOffset + i < view.byteLength; i++) text += String.fromCharCode(view.getUint8(strOffset + i))
      const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(text)
      if (!m) return null
      const [y, mo, d, h, mi, s] = m.slice(1).map(Number)
      const date = new Date(y, mo - 1, d, h, mi, s)
      return Number.isNaN(date.getTime()) || y < 2000 ? null : date.toISOString()
    }
    if ((marker & 0xff00) !== 0xff00) return null
    offset += 2 + size
  }
  return null
}
