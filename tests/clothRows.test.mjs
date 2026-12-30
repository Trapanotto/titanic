import assert from 'node:assert/strict'
import test from 'node:test'
import { costumes } from '../src/craft.ts'
import { coordinate } from '../src/portrait.ts'

test('cloth sampling reads only the requested seam once per costume and preserves edge clearance', (t) => {
  const reads = []
  const data = new Uint8ClampedArray(1254 * 4)
  let expectedWidth = 1254
  const context = {
    clearRect() {
      data.fill(0)
    },
    drawImage(image, x, y) {
      reads.push([image.side, x, y])
      // Green background with a nine-pixel strip of cloth.
      for (let i = 0; i < 1254; i++) if (Math.abs(i - image.center) > 4) data[4 * i + 1] = 255
    },
    getImageData(x, y, width, height) {
      assert.deepEqual([x, y, width, height], [0, 0, expectedWidth, 1])
      return { data }
    },
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  t.after(() => {
    delete globalThis.document
  })
  assert.equal(coordinate(0, 200, 10, 0.4), 200.4)
  costumes[0].image = { naturalWidth: 1254, side: 0, center: 200 }
  costumes[1].image = { naturalWidth: 1254, side: 1, center: 220 }
  assert.equal(coordinate(0, 200, 10.1, 3), 201)
  assert.equal(coordinate(1, 200, 10, 0), 219)
  assert.equal(coordinate(0, 200, 9.7, -5), 199)
  assert.equal(coordinate(0, 200, 11, 70.5), 270.5)
  // The last third of the pattern extends beyond the compact image width.
  expectedWidth = 940
  costumes[0].image = { naturalWidth: expectedWidth, side: 0, center: 750 }
  assert.equal(coordinate(0, 1000, 1000, 10), 1003)
  assert.equal(coordinate(0, 1000, 1000, 0), 1000)
  assert.deepEqual(reads, [
    [0, 0, -10],
    [1, 0, -10],
    [0, 0, -11],
    [0, 0, -749],
  ])
})
