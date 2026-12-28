// Packs the original pictures and the sky for the web:  node tools/pack.mjs
// Reads originals/, writes public/. The sky is stored without any loss as an
// ordinary picture: the shared exponents stand below the colours. The last
// line lists the sizes that the loading bar in src/assets.ts counts against.
import { chromium } from 'playwright-core'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// --mobile builds only the smaller touch-device atlases and HDR sky.
const mobile = process.argv.includes('--mobile')
const prefix = mobile ? 'mobile/' : ''
await mkdir('public/' + prefix, { recursive: true })
const pictures = ['atelier', 'yard', 'cast', 'backs', 'portraits', 'coats', 'trims', 'cabinet']
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true })
const sizes = {}
try {
  const page = await browser.newPage()
  await page.route('http://pack.test/**', async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    await route.fulfill(
      name ? { body: await readFile('originals/' + name) } : { contentType: 'text/html', body: '' },
    )
  })
  await page.goto('http://pack.test/')
  await page.evaluate(() => {
    window.text = (blob) =>
      new Promise((done) => {
        const reader = new FileReader()
        reader.onload = () => done(reader.result.split(',')[1])
        reader.readAsDataURL(blob)
      })
  })
  const save = async (name, data) => {
    const bytes = Buffer.from(data, 'base64')
    await writeFile('public/' + prefix + name, bytes)
    sizes[prefix + name] = bytes.length
  }
  for (const name of pictures)
    await save(
      name + '.webp',
      await page.evaluate(
        async ({ name, mobile }) => {
          const image = new Image()
          image.src = '/' + name + '.png'
          await image.decode()
          const scale = mobile ? 0.75 : 1
          const canvas = new OffscreenCanvas(image.width * scale, image.height * scale)
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
          return text(await canvas.convertToBlob({ type: 'image/webp', quality: mobile ? 0.72 : 0.95 }))
        },
        { name, mobile },
      ),
    )
  for (const [name, step] of mobile
    ? [['sky.webp', 4]]
    : [
        ['sky.webp', 1],
        ['sky-small.webp', 2],
      ])
    await save(
      name,
      await page.evaluate(async (step) => {
        const b = new Uint8Array(await (await fetch('/horizon.hdr')).arrayBuffer())
        const head = new TextDecoder('latin1').decode(b.subarray(0, 300)).match(/-Y (\d+) \+X (\d+)\n/)
        const W = +head[2],
          H = +head[1] / 2 + 16
        let p = head.index + head[0].length
        const raw = new Uint8Array(W * H * 4)
        for (let y = 0; y < H; y++) {
          p += 4
          for (let c = 0; c < 4; c++)
            for (let n = 0; n < W;) {
              let k = b[p++]
              const same = k > 128
              if (same) k -= 128
              while (k--) raw[(y * W + n++) * 4 + c] = same ? b[p] : b[p++]
              if (same) p++
            }
        }
        const w = W / step,
          h = H / step,
          canvas = new OffscreenCanvas(w, h * 2),
          pen = canvas.getContext('2d'),
          sheet = pen.createImageData(w, h * 2)
        sheet.data.fill(255)
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            let pixel = raw.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)
            if (step > 1) {
              const sum = [0, 0, 0]
              for (let j = 0; j < step; j++)
                for (let i = 0; i < step; i++) {
                  const o = ((y * step + j) * W + x * step + i) * 4
                  for (let c = 0; c < 3; c++) sum[c] += (raw[o + c] * 2 ** (raw[o + 3] - 128)) / step ** 2
                }
              const e = Math.floor(Math.log2(Math.max(...sum, 1e-9) / 255)) + 1
              pixel = [...sum.map((v) => Math.min(255, Math.round(v / 2 ** e))), e + 128]
            }
            const o = (y * w + x) * 4,
              q = o + w * h * 4
            for (let c = 0; c < 3; c++) {
              sheet.data[o + c] = pixel[c]
              sheet.data[q + c] = pixel[3]
            }
          }
        pen.putImageData(sheet, 0, 0)
        return text(await canvas.convertToBlob({ type: 'image/webp', quality: 1 }))
      }, step),
    )
} finally {
  await browser.close()
}
console.log(sizes)
