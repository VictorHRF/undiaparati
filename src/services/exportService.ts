import type { Adventure, AdventureEvent, AdventureState } from '../types/adventure'
import type { Memory } from '../types/memory'
import { chapterById } from '../config/chapters'
import { adventureConfig } from '../config/adventure'
import { describeStateErrors } from '../domain/stateSchema'

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

const pad = (n: number) => String(n).padStart(2, '0')

export function memoryFileName(m: Memory, index: number) {
  const chapter = m.chapterId === 'general' ? 'general' : `${chapterById[m.chapterId].number}-${m.chapterId}`
  return `${pad(index + 1)}-${chapter}${m.activityId && m.activityId !== m.chapterId ? `-${m.activityId}` : ''}.jpg`
}

async function fetchBlob(url: string): Promise<Blob> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`No se pudo descargar (${res.status}).`)
  return res.blob()
}

export async function downloadMemory(m: Memory, url: string, index = 0) {
  const blob = await fetchBlob(url)
  downloadBlob(blob, `un-dia-para-ti-${memoryFileName(m, index)}`)
}

/** ZIP del álbum completo: carpetas por capítulo + recuerdos.json con metadatos. */
export async function buildAlbumZip(
  memories: Memory[],
  getUrls: (paths: string[]) => Promise<Record<string, string>>,
  onProgress?: (done: number, total: number) => void,
): Promise<{ blob: Blob; failed: number }> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const sorted = [...memories].sort((a, b) => (a.capturedAt ?? a.createdAt).localeCompare(b.capturedAt ?? b.createdAt))
  const urls = await getUrls(sorted.map((m) => m.storagePath))
  let failed = 0
  let done = 0
  for (const [i, m] of sorted.entries()) {
    const url = urls[m.storagePath]
    try {
      if (!url) throw new Error('sin URL')
      const blob = await fetchBlob(url)
      const folder = m.chapterId === 'general' ? '00-general' : `${chapterById[m.chapterId].number}-${chapterById[m.chapterId].title}`
      zip.file(`${folder}/${memoryFileName(m, i)}`, blob, { binary: true, date: new Date(m.capturedAt ?? m.createdAt) })
    } catch {
      failed++
    }
    onProgress?.(++done, sorted.length)
  }
  zip.file(
    'recuerdos.json',
    JSON.stringify(
      sorted.map((m, i) => ({ archivo: memoryFileName(m, i), ...m })),
      null,
      2,
    ),
  )
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  return { blob, failed }
}

export interface BackupFile {
  format: 'un-dia-para-ti-backup'
  formatVersion: 1
  exportedAt: string
  adventure: Adventure | null
  version: number
  state: AdventureState
  memories: Memory[]
  events: AdventureEvent[]
}

export function buildBackup(args: {
  adventure: Adventure | null
  version: number
  state: AdventureState
  memories: Memory[]
  events: AdventureEvent[]
}): Blob {
  const backup: BackupFile = { format: 'un-dia-para-ti-backup', formatVersion: 1, exportedAt: new Date().toISOString(), ...args }
  return new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
}

/** Valida un respaldo importado. Devuelve el estado o la lista de problemas. */
export async function readBackup(file: File): Promise<{ state: AdventureState } | { errors: string[] }> {
  if (file.size > 5 * 1024 * 1024) return { errors: ['El archivo es demasiado grande para ser un respaldo.'] }
  let json: unknown
  try {
    json = JSON.parse(await file.text())
  } catch {
    return { errors: ['El archivo no es JSON válido.'] }
  }
  const b = json as Partial<BackupFile>
  if (b?.format !== 'un-dia-para-ti-backup') return { errors: ['No es un respaldo de «Un día para ti».'] }
  const errors = describeStateErrors(b.state)
  if (errors.length) return { errors }
  return { state: b.state as AdventureState }
}

/** Collage PNG opcional con hasta 9 fotos estilo Polaroid. */
export async function buildCollage(urls: string[]): Promise<Blob> {
  const size = 2048
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#FAF4EC'
  ctx.fillRect(0, 0, size, size)
  const grad = ctx.createRadialGradient(300, 200, 50, 300, 200, 900)
  grad.addColorStop(0, 'rgba(235,203,210,0.6)')
  grad.addColorStop(1, 'rgba(235,203,210,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  ctx.fillStyle = '#69474E'
  ctx.textAlign = 'center'
  ctx.font = '600 120px "Playfair Display Variable", Georgia, serif'
  ctx.fillText(adventureConfig.appName, size / 2, 200)
  ctx.font = '400 54px "DM Sans Variable", system-ui, sans-serif'
  ctx.fillStyle = '#B97D8A'
  ctx.fillText(`${adventureConfig.recipient} · ${adventureConfig.eventDateLabel}`, size / 2, 290)

  const chosen = urls.slice(0, 9)
  const cols = chosen.length <= 4 ? 2 : 3
  const rows = Math.ceil(chosen.length / cols)
  const cell = (size - 240) / cols
  const top = 360
  const cellH = Math.min(cell * 1.1, (size - top - 80) / Math.max(rows, 1))
  const images = await Promise.all(
    chosen.map(
      (u) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => resolve(img)
          img.onerror = () => resolve(null)
          img.src = u
        }),
    ),
  )
  images.forEach((img, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const cx = 120 + c * cell + cell / 2
    const cy = top + r * cellH + cellH / 2
    const w = cell * 0.86
    const h = cellH * 0.9
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(((i % 3) - 1) * 0.04)
    ctx.shadowColor = 'rgba(105,71,78,0.25)'
    ctx.shadowBlur = 30
    ctx.fillStyle = '#FFFBF7'
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.shadowBlur = 0
    const pw = w - 40
    const ph = h - 110
    if (img) {
      const scale = Math.max(pw / img.width, ph / img.height)
      const sw = pw / scale
      const sh = ph / scale
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -pw / 2, -h / 2 + 20, pw, ph)
    } else {
      ctx.fillStyle = '#EBCBD2'
      ctx.fillRect(-pw / 2, -h / 2 + 20, pw, ph)
    }
    ctx.restore()
  })
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo generar el collage.'))), 'image/png'))
}
