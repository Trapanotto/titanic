import { rng, clamp } from './scalars.ts'

export const rippleSize = 256
export function rippleField() {
  const n = rippleSize,
    data = new Uint8Array(n * n * 4),
    rand = rng(17)
  // Integer frequencies repeat after n samples. Cache one period per wave
  // instead of recomputing its cosine and length at every texel.
  const waves = Array.from({ length: 30 }, () => {
    const a = 1 + Math.floor(52 * rand()),
      b = Math.round(39 * rand() - 19),
      phase = rand() * Math.PI * 2,
      length = Math.hypot(a, b)
    const slope = new Float64Array(n)
    for (let i = 0; i < n; i++) slope[i] = Math.cos((i * 2 * Math.PI) / n + phase) / length
    return { a, b, slope }
  })
  // Accumulate one row at a time, visiting each wave only once per row.
  const x = new Float64Array(n),
    z = new Float64Array(n)
  for (let v = 0; v < n; v++) {
    x.fill(0)
    z.fill(0)
    for (const { a, b, slope } of waves) {
      for (let u = 0; u < n; u++) {
        const d = slope[(u * a + v * b) & (n - 1)]
        x[u] += a * d
        z[u] += b * d
      }
    }
    for (let u = 0; u < n; u++) {
      const at = (v * n + u) * 4
      data[at] = clamp(128 + 7 * x[u], 0, 255)
      data[at + 1] = clamp(128 + 10 * z[u], 0, 255)
    }
  }
  // Wrapped Worley cell walls in A make the wake filamentary at short range.
  // R/G remain the paired slope field. B also feeds the contact foam in the film.
  // Cells of one size would show as a net of scales. Three sizes of them are bent
  // by broad noise, take turns, and their walls break off here and there.
  const walls = (count: number) => {
    const spots = Float64Array.from({ length: 2 * count * count }, () => rand())
    // The displacement and its one-cell neighbourhood stay within one wrap.
    const wrap = (i: number) => (i < 0 ? i + count : i < count ? i : i - count)
    return (x: number, y: number) => {
      const u = x * count,
        v = y * count,
        i = Math.floor(u),
        j = Math.floor(v)
      let closest = 9,
        next = 9
      for (let b = j - 1; b <= j + 1; b++) {
        const row = wrap(b) * count
        for (let a = i - 1; a <= i + 1; a++) {
          const offset = 2 * (row + wrap(a))
          const d = (a + spots[offset] - u) ** 2 + (b + spots[offset + 1] - v) ** 2
          if (d < closest) {
            next = closest
            closest = d
          } else if (d < next) next = d
        }
      }
      return Math.sqrt(next) - Math.sqrt(closest)
    }
  }
  const lattice = (count: number) => {
    const knots = Float64Array.from({ length: count * count }, () => rand())
    // Each row and column uses the same interpolation weights.
    const axis = Array.from({ length: n }, (_, index) => {
      const u = (index / n) * count
      const i = Math.floor(u)
      return { i, next: (i + 1) % count, weight: (u - i) ** 2 * (3 - 2 * (u - i)) }
    })
    return (x: number, y: number) => {
      const { i, next, weight: p } = axis[x]
      const row = axis[y]
      const a = row.i * count,
        b = row.next * count,
        q = row.weight
      const low = knots[a + i] + (knots[a + next] - knots[a + i]) * p,
        high = knots[b + i] + (knots[b + next] - knots[b + i]) * p
      return low + (high - low) * q
    }
  }
  const [large, middling, small] = [9, 21, 47].map(walls)
  const [bendX, bendY, fineX, fineY, turns, breaks, grit] = [5, 5, 17, 17, 7, 26, 80].map(lattice)
  const veil = new Float32Array(n * n)
  const wall = (gap: number, thin: number) => Math.exp(-thin * gap)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = i / n,
        r = j / n
      const x = s + 0.13 * (bendX(i, j) - 0.5) + 0.035 * (fineX(i, j) - 0.5),
        y = r + 0.13 * (bendY(i, j) - 0.5) + 0.035 * (fineY(i, j) - 0.5)
      const turn = turns(i, j)
      const net =
        (turn > 0.25 ? wall(large(x, y), 7) * clamp((turn - 0.25) * 3) * 0.9 : 0) +
        wall(middling(x, y), 5) * clamp(1.4 - Math.abs(turn - 0.5) * 3.4) +
        (turn < 0.75 ? wall(small(x, y), 3.6) * clamp((0.75 - turn) * 3) * 0.85 : 0)
      const rim = clamp(net * (0.25 + 1.15 * breaks(i, j)) + 0.42 * (grit(i, j) - 0.42))
      veil[i + j * n] = rim + 1e-4 * rand()
    }
  // Keep the share of dense and open water that the foam elsewhere counts on.
  const order = foamOrder(veil)
  order.forEach((at, rank) => {
    const rim = (rank / order.length) ** 3
    data[at * 4 + 2] = Math.round(219 + rim * 35)
    data[at * 4 + 3] = Math.round(33 + rim * 184 + rand() * 37)
  })
  return data
}

// All foam values are finite and nonnegative, so their float bits sort in
// numeric order. Four stable byte passes preserve the order of equal values.
// The 256 × 256 tile fits exactly in 16-bit indices.
function foamOrder(veil: Float32Array) {
  const bits = new Uint32Array(veil.buffer)
  const counts = new Uint32Array(256)
  let order = new Uint16Array(bits.length),
    next = new Uint16Array(bits.length)
  for (let i = 0; i < order.length; i++) order[i] = i
  for (let shift = 0; shift < 32; shift += 8) {
    counts.fill(0)
    for (let i = 0; i < bits.length; i++) counts[(bits[i] >>> shift) & 255]++
    let start = 0
    for (let i = 0; i < counts.length; i++) {
      const size = counts[i]
      counts[i] = start
      start += size
    }
    for (let i = 0; i < order.length; i++) {
      const at = order[i]
      next[counts[(bits[at] >>> shift) & 255]++] = at
    }
    const swap = order
    order = next
    next = swap
  }
  return order
}
