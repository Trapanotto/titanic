// packs all heads for public/heads and prints the sizes
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
import { packLightHeads } from './light.mjs'
import { gzipSync } from 'node:zlib'
const W = process.env.TITANIC_HEADS.replace(/[/\\]?$/, '/'),
  B = W + 'bilder/',
  out = {}
const b = await chromium.launch({ channel: 'msedge', headless: true }),
  p = await b.newPage()
const list = [0, 1, 2, 3, 4, 5].flatMap((i) => [
  [B + `haut${i}.png`, `skin${i}`, 1024, 2048, 0.84],
  [B + `relief${i}.png`, `relief${i}`, 512, 1024, 0.62],
])
list.push(
  [B + 'straehnen.png', 'strands', 512, 512, 0.92, 'pack'],
  [W + 'makehuman/pack/eyes/materials/grey_eye.png', 'eye', 512, 512, 0.88, 'solid'],
  [W + 'makehuman/pack/eyelashes/eyelashes02/eyelashes02.png', 'lashes', 256, 256, 0.8, 'pack'],
)
for (const [src, name, w, h, q, mode] of list) {
  const r = await p.evaluate(
    async ([u, w, h, q, mode]) => {
      const i = new Image()
      i.src = u
      await i.decode()
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const g = c.getContext('2d')
      g.imageSmoothingQuality = 'high'
      if (mode === 'solid') {
        g.fillStyle = '#cfc6c0'
        g.fillRect(0, 0, w, h)
      }
      g.drawImage(i, 0, 0, w, h)
      if (mode === 'pack') {
        const d = g.getImageData(0, 0, w, h)
        for (let k = 0; k < d.data.length; k += 4) {
          d.data[k + 1] = d.data[k + 3]
          d.data[k + 2] = 0
          if (!d.data[k + 3]) d.data[k] = 150
          d.data[k + 3] = 255
        }
        g.putImageData(d, 0, 0)
      }
      return c.toDataURL('image/webp', q)
    },
    ['data:image/png;base64,' + readFileSync(src).toString('base64'), w, h, q, mode],
  )
  const buf = Buffer.from(r.split(',')[1], 'base64')
  writeFileSync(`public/heads/${name}.webp`, buf)
  out[`heads/${name}.webp`] = buf.length
}
for (let i = 0; i < 7; i++) {
  const z = gzipSync(readFileSync(B + `head${i}.bin`), { level: 9 })
  writeFileSync(`public/heads/head${i}.bin`, z)
  out[`heads/head${i}.bin`] = z.length
}
Object.assign(out, packLightHeads())
await b.close()
console.log(
  Object.entries(out)
    .map(([k, v]) => `  '${k}': ${v},`)
    .join('\n'),
)
console.log('GESAMT', Object.values(out).reduce((a, b) => a + b) >> 10, 'KB')
