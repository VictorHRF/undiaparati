// Genera public/apple-touch-icon.png (180×180) sin dependencias: fondo crema + corazón rosa.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const S = 180
const bg = [0xfa, 0xf4, 0xec], fg = [0xb9, 0x7d, 0x8a]
const raw = Buffer.alloc((S * 3 + 1) * S)
for (let y = 0; y < S; y++) {
  raw[y * (S * 3 + 1)] = 0
  for (let x = 0; x < S; x++) {
    // Ecuación implícita del corazón: (x²+y²−1)³ − x²y³ ≤ 0
    const u = ((x - S / 2) / S) * 3.2, v = -((y - S / 2) / S) * 3.2 + 0.25
    const inside = (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0
    const c = inside ? fg : bg
    raw.set(c, y * (S * 3 + 1) + 1 + x * 3)
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 2
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
writeFileSync(new URL('../public/apple-touch-icon.png', import.meta.url), png)
console.log('public/apple-touch-icon.png generado')
