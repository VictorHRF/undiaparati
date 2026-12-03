// Uso: npm run qr -- https://tu-dominio.vercel.app
// Genera qr/cumpleanera.{svg,png} y qr/admin.{svg,png}. No inventa dominios: la URL es obligatoria.
import QRCode from 'qrcode'
import { mkdirSync } from 'node:fs'

const base = process.argv[2]
if (!base || !/^https?:\/\//.test(base)) {
  console.error('Indica la URL de producción: npm run qr -- https://tu-dominio.vercel.app')
  process.exit(1)
}
const root = base.replace(/\/+$/, '')
mkdirSync('qr', { recursive: true })
const opts = { margin: 2, width: 1024, color: { dark: '#69474E', light: '#FFFFFF' }, errorCorrectionLevel: 'M' }
for (const [name, path] of [['cumpleanera', '/cumpleanera'], ['admin', '/admin']]) {
  const url = root + path
  await QRCode.toFile(`qr/${name}.png`, url, opts)
  await QRCode.toFile(`qr/${name}.svg`, url, { ...opts, type: 'svg' })
  console.log(`qr/${name}.png y .svg → ${url}`)
}
console.log('Recuerda: el QR de /admin da acceso al panel a quien lo escanee (no hay autenticación).')
