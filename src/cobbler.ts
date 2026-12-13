import * as T from 'three'

// The toe and heel pivots are also used by planted() in gait.ts.
export const contact = { sole: 0.084, heel: -0.076, toe: 0.196 }

const lasts = new Map<string, T.BufferGeometry>()
const calfskin = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.39,
})
const workBoot = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.79,
})

/** Sections along a shoe last. Both pivots are part of the bottom of the
 * stacked sole. Let the toe spring clear the floor beyond the front pivot. */
function last(side: number, pattern: number) {
  const work = pattern === 4,
    lady = pattern === 1
  const upper = new T.Color([0x281f1b, 0x231c20, 0x1d1818, 0x211e1f, 0x473124, 0x45281c][pattern])
  const stitch = upper.clone().multiplyScalar(1.78)
  const sole = new T.Color(0x19140f)
  const welt = new T.Color(work ? 0x614936 : 0x49311d)
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const n = 18
  // z, half width at the ball, collar / vamp height, sole offset, shade.
  const patternRows = [
    [-0.088, 0.004, 0.023, 0.012, 0.68],
    [-0.084, 0.026, 0.052, 0.005, 0.85],
    [contact.heel, 0.039, 0.075, 0, 0.91],
    [-0.058, 0.046, 0.092, 0, 0.99],
    [-0.019, 0.048, 0.101, 0, 0.96],
    [-0.018, 0.048, 0.101, 0.016, 0.97],
    [0.011, 0.047, 0.099, 0.018, 0.89],
    [0.039, 0.048, 0.078, 0.014, 0.85],
    [0.056, 0.052, 0.039, 0.009, 0.96],
    [0.071, 0.054, 0.014, 0.004, 0.95],
    [0.087, 0.057, -0.003, 0, 1],
    [0.104, 0.06, -0.015, 0, 0.8],
    [0.11, 0.06, -0.014, 0, 1],
    [0.117, 0.061, -0.019, 0, 0.87],
    [0.125, 0.061, -0.017, 0, 0.98],
    [0.132, 0.061, -0.022, 0, 0.69],
    [0.134, 0.061, -0.019, 0, 1.15],
    [0.137, 0.06, -0.019, 0, 1],
    [0.158, 0.057, -0.018, 0, 1],
    [0.179, 0.049, -0.02, 0, 0.98],
    [contact.toe, 0.034, -0.026, 0, 0.97],
    [0.205, 0.023, -0.034, 0.006, 0.87],
    [0.209, 0.012, -0.041, 0.008, 0.84],
    [0.211, 0.001, -0.045, 0.009, 0.81],
  ]
  function strip(row: number, column: number, x: number, y: number, z: number, tint: T.Color, shade: number) {
    const i = positions.length / 3
    positions.push(x, y, z)
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    if (row && column) indices.push(i - columnCount - 1, i, i - columnCount, i - columnCount - 1, i - 1, i)
  }
  let columnCount = n + 1
  // Work from the medial side, up over the vamp, down around the welt and
  // across the base. The almost vertical edge below the welt catches light.
  for (const [row, [z, w, h, rise, light]] of patternRows.entries()) {
    const width = w * (lady ? 0.84 : work ? 1.06 : 1)
    const base = rise - contact.sole
    const z0 = T.MathUtils.smoothstep(z, 0.03, 0.18)
    const x0 = side * 0.006 * z0
    for (let j = 0; j <= n; j++) {
      let u: number,
        y: number,
        tint = upper,
        shade = light
      if (j <= 10) {
        const a = (j / 10 - 0.5) * Math.PI
        u = Math.sin(a) * 0.944
        y = base + 0.017 + Math.cos(a) ** 0.8 * (h - base - 0.017)
        if (work) shade *= 0.88 + 0.09 * Math.cos(32 * z + 3 * a) + 0.06 * Math.sin(91 * z + 1.6 * a)
      } else {
        const [offset, high] = [
          [1, 0.016],
          [1, 0.012],
          [0.985, 0.002],
          [0.94, 0],
          [-0.94, 0],
          [-0.985, 0.002],
          [-1, 0.012],
          [-1, 0.016],
        ][j - 11]
        u = offset
        y = base + high
        tint = j === 11 || j === 18 ? welt : sole
      }
      strip(row, j, x0 + width * u, y, z, tint, shade)
    }
    // Complete the medial edge and close the sole.
    if (row) {
      const p = positions.length / 3 - 1
      indices.push(p - columnCount, p - n, p - n - columnCount, p - columnCount, p, p - n)
    }
  }
  const front = (patternRows.length - 1) * columnCount
  for (let j = 2; j <= n; j++) indices.push(0, j - 1, j, front, front + j, front + j - 1)
  // Flush a lace down over the eyelets. Keep the whole upper, cap seam,
  // tongue and lacing in one vertex-colour batch.
  for (let i = 0; i < 4; i++) {
    const k = 7 + i
    const [z0, w0, h0] = patternRows[k],
      [z1, w1, h1] = patternRows[k + 1]
    for (const s of [-1, 1]) {
      columnCount = 3
      for (let j = 0; j <= 6; j++) {
        const t = j / 6,
          x = s * (t - 0.5) * 0.046
        const z = z0 + (z1 - z0) * t
        const w = w0 + (w1 - w0) * t
        const rise = patternRows[k][3]
        const lateral = x / (w * (lady ? 0.79 : work ? 1 : 0.944))
        const y = rise - 0.067 + (h0 + (h1 - h0) * t + 0.067 - rise) * (1 - lateral * lateral) ** 0.4
        for (let l = 0; l < 3; l++)
          strip(
            j,
            l,
            x + s * 0.0005,
            y + (l === 1 ? 0.005 : 0.002) + (s === 1 ? 0.0008 : 0),
            z - s * (l - 1) * 0.0022,
            stitch,
            l === 1 ? 1 : 0.71,
          )
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function leatherShoes(ankle: T.Group, side: number, pattern: number) {
  const key = side + '/' + pattern
  if (!lasts.has(key)) lasts.set(key, last(side, pattern))
  const shoe = new T.Mesh(lasts.get(key)!, pattern === 4 ? workBoot : calfskin)
  shoe.name = 'Laced shoe'
  shoe.castShadow = shoe.receiveShadow = true
  ankle.add(shoe)
}
