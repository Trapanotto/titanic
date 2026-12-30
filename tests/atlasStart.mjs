import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const b =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
  })
  p.setDefaultTimeout(90000)
  const fallback = process.argv.includes('--fallback')
  let cabinetRequests = 0
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    const m = (window.atlas = { live: 0, peak: 0, closed: 0, released: 0, tiles: 0, pixels: 0, checksum: 0 })
    const tracked = new WeakSet()
    function track(img) {
      if (img.width !== 940 && img.width !== 1152) return
      tracked.add(img)
      m.live += img.width * img.height * 4
      m.peak = Math.max(m.peak, m.live)
    }
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this)
      if (this.src.startsWith('blob:')) track(this)
    }
    const remove = HTMLImageElement.prototype.removeAttribute
    HTMLImageElement.prototype.removeAttribute = function (key) {
      if (key === 'src' && tracked.has(this)) {
        m.live -= this.width * this.height * 4
        m.released++
      }
      return remove.call(this, key)
    }
    const create = window.createImageBitmap
    window.createImageBitmap = async (...args) => {
      if (window.failCabinet && args[0] instanceof Blob && args.length === 1) {
        window.failCabinet = false
        throw new DOMException('Test bitmap decoder unavailable')
      }
      const image = await create(...args)
      if (args[0] instanceof Blob) track(image)
      return image
    }
    const close = ImageBitmap.prototype.close
    ImageBitmap.prototype.close = function () {
      if (tracked.has(this)) {
        m.live -= this.width * this.height * 4
        m.closed++
      }
      close.call(this)
    }
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...args) {
      const result = draw.call(this, img, ...args)
      if (
        tracked.has(img) &&
        img.width === 940 &&
        args.length === 8 &&
        [228, 308, 464].includes(this.canvas.width)
      ) {
        m.tiles++
        m.pixels += this.canvas.width * this.canvas.height
        for (const n of this.getImageData(0, 0, this.canvas.width, this.canvas.height).data)
          m.checksum = (Math.imul(m.checksum, 31) + n) >>> 0
      }
      return result
    }
  })
  // A slow cabinet texture must not block decoding other ready atlases.
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  await p.route('**/mobile/cabinet.webp', async (route) => {
    cabinetRequests++
    await gate
    await route.continue()
  })
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await p.tap('#home.preparing [data-action=tour]')
  try {
    await p.waitForFunction(() => window.atlas.closed === 4)
    assert.equal(await p.evaluate(() => window.atlas.tiles), 26)
    if (fallback)
      await p.evaluate(() => {
        window.failCabinet = true
      })
  } finally {
    release()
  }
  await p.waitForSelector('#stick:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  const m = await p.evaluate(() => window.atlas)
  console.log(m)
  // Nominal decoded RGBA source pixels, not browser process memory.
  assert.equal(m.tiles, 35)
  assert.equal(m.pixels, 3400480 - 228 ** 2 - 308 ** 2 - 464 ** 2)
  assert.equal(cabinetRequests, 1)
  assert.equal(m.closed, fallback ? 4 : 5)
  assert.equal(m.released, fallback ? 1 : 0)
  assert.equal(m.live, 10607744)
  assert.ok(m.peak <= 14146688)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
