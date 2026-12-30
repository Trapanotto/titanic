import test from 'node:test'
import assert from 'node:assert/strict'
import { materials, tiles } from '../src/craft.ts'

test('skipping unused atlas cells keeps all later material numbers and crop positions', async (t) => {
  globalThis.Image = class {
    width = 1254
    async decode() {}
  }
  globalThis.document = {
    createElement() {
      const canvas = {
        getContext: () => ({
          fillRect() {},
          drawImage(img, x, y) {
            canvas.crop = [img.src, x, y]
          },
        }),
      }
      return canvas
    },
  }
  t.after(() => {
    delete globalThis.Image
    delete globalThis.document
  })
  await materials()
  let id = 0
  for (const [name, n] of [
    ['atelier', 4],
    ['yard', 3],
    ['trims', 2],
    ['cabinet', 3],
  ]) {
    const size = 1254 / n
    for (let i = 0; i < n * n; i++, id++) {
      if ([3, 17, 27].includes(id)) assert.equal(tiles[id], undefined)
      else
        assert.deepEqual(tiles[id].image.crop, [
          './' + name + '.webp',
          (i % n) * size + 2,
          Math.floor(i / n) * size + 2,
        ])
    }
  }
  assert.equal(tiles.length, id)
})
