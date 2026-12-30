import assert from 'node:assert/strict'
import test from 'node:test'
import { plaster } from '../src/relief.ts'

test('plaster mirrors slopes and wraps shading across every edge with one sample per quadrant cell', () => {
  // Different slopes in X and Y expose transposed or reversed normals.
  const field = (x, y) => x * x * 0.6 + y * 0.3 + x * y * 0.1
  for (const n of [1, 15, 32, 128]) {
    let samples = 0
    const { paint, normals } = plaster(
      (x, y) => {
        samples++
        return field(x, y)
      },
      n,
      2,
      3,
      0.2,
    )
    assert.equal(samples, Math.ceil(n / 2) ** 2)
    const coord = (i) => Math.abs((2 * (((i + n) % n) + 0.5)) / n - 1)
    const h = (i, j) => Math.fround(field(coord(i), coord(j)))
    const reach = [2, 5, 10].map((r) => Math.max(1, Math.round((r * n) / 512)))
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = ((h(x + 1, y) - h(x - 1, y)) * 0.2 * n) / 4
        const dy = ((h(x, y + 1) - h(x, y - 1)) * 0.2 * n) / 6
        const length = Math.sqrt(dx * dx + dy * dy + 1)
        const offset = (y * n + x) * 4
        const pixel = (data) => Array.from(data.subarray(offset, offset + 4))
        assert.deepEqual(pixel(normals), [
          ...[-dx, -dy, 1].map((v) => Math.floor(127.5 + (v * 127) / length)),
          255,
        ])
        let shade = 0
        for (const r of reach) {
          for (const near of [h(x + r, y), h(x - r, y), h(x, y + r), h(x, y - r)])
            shade += Math.max(0, near - h(x, y))
        }
        const tone = 1 - 0.36 * Math.min(1, shade / 4.4) - 0.045 * (1 - h(x, y))
        assert.deepEqual(
          pixel(paint),
          [249 * tone, 243 * tone ** 1.05, 230 * tone ** 1.16, 255].map(Math.floor),
        )
      }
    }
  }
})
