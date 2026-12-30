import assert from 'node:assert/strict'
import test from 'node:test'
import { costumes } from '../src/craft.ts'
import { cast } from '../src/cast.ts'

for (const scale of [0.75, 1]) {
  test(`both cheek samples stay within the portrait sheet at scale ${scale}`, async (t) => {
    const { flesh, sideSkin } = await import('../src/flesh.ts?scale=' + scale)
    const image = { naturalWidth: 1536 * scale, naturalHeight: 1024 * scale }
    costumes[2].image = image
    const draws = []
    let reads = 0
    const context = {
      drawImage(source, x, y, w, h) {
        assert.equal(source, image)
        assert.ok(x >= 0 && x + w <= image.naturalWidth && y >= 0 && y + h <= image.naturalHeight)
        draws.push([(x + w / 2) / scale, (y + h / 2) / scale])
      },
      getImageData(x, y, w, h) {
        reads++
        return { data: new Uint8ClampedArray(w * h * 4).fill(128) }
      },
    }
    globalThis.document = { createElement: () => ({ getContext: () => context }) }
    t.after(() => {
      delete globalThis.document
      costumes[2].image = null
    })
    for (const [face, [left, right, y]] of sideSkin.entries()) {
      const id = cast.findIndex((m) => m.face === face)
      const tone = flesh(id)
      assert.ok(tone.toArray().every(Number.isFinite))
      assert.deepEqual(flesh(id), tone)
      assert.deepEqual(draws.splice(0), [
        [left + 0.5, y + 0.5],
        [right + 0.5, y + 0.5],
      ])
    }
    assert.equal(reads, sideSkin.length)
  })
}
