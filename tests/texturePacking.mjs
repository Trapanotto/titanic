import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:5188/').href)
  for (const format of ['bc7', 'astc']) {
    const result = await page.evaluate(async (format) => {
      const { squeeze } = await import('/src/squeeze.ts')
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl2')
      // Apple Silicon exposes both formats, while phones often only offer ASTC.
      const get = gl.getExtension.bind(gl)
      gl.getExtension = (name) => {
        if (format === 'astc' && name === 'EXT_texture_compression_bptc') return null
        if (format === 'bc7' && name === 'WEBGL_compressed_texture_astc') return null
        return get(name)
      }
      const sizes = [
        [256, 128],
        [128, 128],
        format === 'astc' ? [161, 193] : [160, 192],
        [1024, 32],
        [32, 1024],
      ]
      let allocations = 0,
        largest = 0
      const blocks = []
      const storage = gl.texStorage2D.bind(gl)
      gl.texStorage2D = (...args) => {
        if (args[2] === gl.RGBA32UI) {
          allocations++
          largest = Math.max(largest, args[3] * args[4])
        }
        storage(...args)
      }
      // Inspect the exact bytes sent to the compressed texture at every mip.
      const upload = gl.compressedTexSubImage2D.bind(gl)
      gl.compressedTexSubImage2D = (...args) => {
        const bytes = new Uint8Array(args[7])
        gl.getBufferSubData(gl.PIXEL_UNPACK_BUFFER, 0, bytes)
        if (!args[3]) blocks.push([])
        blocks.at(-1).push(...bytes)
        upload(...args)
      }
      const pack = squeeze({
        domElement: canvas,
        getContext: () => gl,
        getRenderTarget: () => null,
        setRenderTarget() {},
        resetState() {},
      })
      if (!pack.kind) return null
      async function run(budget, maxBlocks) {
        largest = 0
        allocations = 0
        const textures = sizes.map(([w, h], i) => {
          const texture = gl.createTexture()
          gl.bindTexture(gl.TEXTURE_2D, texture)
          gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.SRGB8_ALPHA8, w, h)
          const pixels = Uint8Array.from(
            { length: w * h * 4 },
            (_, j) => (j * 73 + i * 41 + Math.floor(j / (w * 4)) * 13) % 256,
          )
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          gl.generateMipmap(gl.TEXTURE_2D)
          return texture
        })
        for (let n = 0; n < 200; n++) {
          const pending = pack.work(budget, maxBlocks)
          if (!pending && allocations) break
          await new Promise(requestAnimationFrame)
        }
        for (const texture of textures) gl.deleteTexture(texture)
        return { allocations, largest, blocks: blocks.splice(0) }
      }
      const separate = await run(1, Infinity)
      const shared = await run(undefined, 800)
      const equal =
        separate.blocks.length === shared.blocks.length &&
        separate.blocks.every(
          (bytes, i) =>
            bytes.length === shared.blocks[i].length && bytes.every((n, j) => n === shared.blocks[i][j]),
        )
      return {
        kind: pack.kind,
        error: gl.getError(),
        separate: separate.allocations,
        shared: shared.allocations,
        largest: shared.largest,
        levels: shared.blocks.length,
        equal,
      }
    }, format)
    if (result) {
      console.log(result)
      assert.equal(result.kind, format)
      assert.equal(result.error, 0)
      assert.equal(result.separate, 5)
      assert.equal(result.shared, 3)
      assert.ok(result.largest <= 800)
      assert.equal(result.levels, 47)
      assert.ok(result.equal)
    } else console.log('Unsupported texture compression format', format)
  }
} finally {
  await browser.close()
}
