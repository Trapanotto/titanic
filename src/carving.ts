// Relief of the Louis XVI panelling, carved numerically. Kept free of three.js
// so that a worker can do it while the pictures are still on their way.
// A vertical 1024 × 2048 design grid, at ~1.3–1.7 texels/mm for a passage bay.
// Relief is symmetric, so only the left half has to be carved and lit.
let density = 2,
  W = 2048,
  H = 4096,
  stride = 1024
const sq = (x: number) => x * x
const halfPi = Math.PI / 2
const sides = [-1, 1]
type Point = [number, number]

class Carving {
  // The half-width height field fits in the back half of the final RGBA
  // buffer. Packing consumes it from the top before those bytes are reused.
  pixels = new Uint8Array(W * H * 4)
  height = new Float32Array(this.pixels.buffer, this.pixels.byteLength / 2)
  gold = new Uint8Array(stride * H)
  lift = 0

  // Cross section of the joinery. The raised bolection, cove and bead
  // profiles are sampled once, then mitred at their intersections.
  joinery() {
    const section = new Float32Array(80 * density),
      gilded = new Uint8Array(section.length)
    const stops = [
      [0, 1],
      [2, 1],
      [4, 6],
      [5, 7],
      [8, 7],
      [11, 3],
      [12, 3],
      [13, 9],
      [16, 12],
      [22, 14],
      [25, 14],
      [27, 13],
      [28, 10],
      [29, 10],
      [31, 14],
      [34, 16],
      [36, 16],
      [39, 13],
      [41, 8],
      [42, 8],
      [44, 9],
      [46, 9],
      [48, 7],
      [51, 4],
      [55, 2.5],
      [58, 2],
      [61, 3],
      [62, 5],
      [64, 6],
      [66, 4],
      [67, 1],
      [72, 0],
      [80, 0],
    ]
    for (let i = 0; i < section.length; i++) {
      const p = i / density
      const j = stops.findIndex((a) => a[0] > p)
      const [a, b] = stops[j - 1],
        [c, d] = stops[j]
      section[i] = b + ((d - b) * (p - a)) / (c - a)
      gilded[i] = (p >= 29 && p < 41) || (p >= 61 && p < 67) ? 255 : 0
    }
    for (let row = 0; row < H; row++) {
      const y = row / density
      // Allow for the rail at 0.80 m and the cornice under the overhead.
      const dy =
        y < 1404
          ? Math.min(row - 151 * density, 1371 * density - row)
          : Math.min(row - 1440 * density, 1946 * density - row)
      for (let col = 0; col < stride; col++) {
        const index = col + row * stride
        const d = Math.min(col - 94 * density, dy) | 0
        if (d >= 0 && d < section.length) {
          this.height[index] = section[d]
          this.gold[index] = gilded[d]
        } else if (d < 0) {
          this.height[index] = 2.4
          if (dy > 0 && col < 92 * density) {
            const local = col / density
            const fillet = Math.min(Math.abs(local - 20), Math.abs(local - 73))
            if (fillet < 5) this.height[index] = 3 + 4 * Math.sqrt(1 - (fillet * fillet) / 25)
            if (local >= 25 && local < 68) this.height[index] = 3 + 0.85 * Math.cos((local - 25) * 0.731)
          }
        }
      }
    }
  }
  // Tapered almond-shaped gouge. Wing, central fold, vein and blade
  // curvature depend on distance along the blade, not a flat colour ramp.
  blade(
    x: number,
    y: number,
    angle: number,
    length: number,
    radius: number,
    base: number,
    relief: number,
    curl = 0,
    petal = false,
  ) {
    y += this.lift
    const c = Math.cos(angle),
      s = Math.sin(angle),
      pad = radius + Math.abs(curl) + 1
    const endX = x + c * length,
      endY = y + s * length
    const x0 = Math.max(0, Math.floor((Math.min(x, endX) - pad) * density))
    const x1 = Math.min(stride, Math.ceil((Math.max(x, endX) + pad) * density))
    const y0 = Math.max(0, Math.floor((Math.min(y, endY) - pad) * density))
    const y1 = Math.min(H, Math.ceil((Math.max(y, endY) + pad) * density))
    for (let j = y0; j < y1; j++) {
      const dy = j / density - y
      for (let i = x0; i < x1; i++) {
        const dx = i / density - x,
          u = (dx * c + dy * s) / length
        if (u <= 0 || u >= 1) continue
        const bulge = 4 * u * (1 - u)
        const radiusAtU = radius * Math.sqrt(bulge) * (petal ? 0.625 + 0.631 * u : 1.12 - 0.432 * u)
        const v = (dy * c - dx * s - curl * bulge) / radiusAtU
        if (Math.abs(v) > 1) continue
        const edge = Math.sqrt(1 - v * v),
          rib = Math.max(0, 1 - 7 * Math.abs(v))
        const fold = petal ? 0.79 + 0.21 * Math.abs(v) : 0.74 + 0.32 * rib + 0.25 * Math.abs(v)
        const veins = petal ? 0 : Math.cos(32 * u - 6 * Math.abs(v)) * 0.043
        const h = base + relief * edge * (fold + veins) * Math.sqrt(bulge)
        const idx = j * stride + i
        if (h > this.height[idx]) {
          this.height[idx] = h
          this.gold[idx] = 255
        }
      }
    }
  }
  // A spherical bead doubles as a sweep section for stems and curling ribbons.
  bead(x: number, y: number, r: number, base: number, h = r, gold = 255) {
    y += this.lift
    const x0 = Math.max(0, Math.floor((x - r) * density)),
      x1 = Math.min(stride, Math.ceil((x + r) * density))
    const y0 = Math.max(0, Math.floor((y - r) * density)),
      y1 = Math.min(H, Math.ceil((y + r) * density))
    for (let j = y0; j < y1; j++) {
      const v = 1 - sq((j / density - y) / r)
      if (v <= 0) continue
      for (let i = x0; i < x1; i++) {
        const d = v - sq((i / density - x) / r)
        if (d <= 0) continue
        const id = j * stride + i,
          t = base + h * Math.sqrt(d)
        if (t > this.height[id]) {
          this.height[id] = t
          this.gold[id] = gold
        }
      }
    }
  }
  stem(curve: (t: number) => Point, n: number, r: number, base: number) {
    for (let i = 0; i <= n; i++) {
      const [x, y] = curve(i / n)
      this.bead(x, y, r, base)
    }
  }
  ring(x: number, y: number, r: number, t: number, h: number) {
    this.stem(
      (a) => [x + r * Math.cos(a * 2 * Math.PI), y + r * Math.sin(a * 2 * Math.PI)],
      Math.ceil(r * 8),
      t,
      h,
    )
  }
  flower(x: number, y: number, r: number, base: number, count = 9) {
    this.bead(x, y, r * 0.61, base, r * 0.39)
    for (let j = 0; j < count; j++) {
      const a = (j * 2 * Math.PI) / count
      this.blade(x, y, a, r, 0.294 * r, base + 0.102 * r, 0.58 * r, r * 0.093, true)
    }
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) * Math.PI * 2) / count
      this.blade(x, y, a, r * 0.57, 0.147 * r, base + 0.375 * r, r * 0.354, r * -0.033, true)
    }
    this.bead(x, y, r * 0.206, base + 0.605 * r, r * 0.264)
    this.ring(x, y, r * 0.241, r * 0.049, base + 0.664 * r)
  }
  // Double laurel swag between a corner boss and a knotted central ribbon.
  garland() {
    function arc(t: number): Point {
      return [177 + 335 * t, 229 + 85 * t + 679 * t * (1 - t)]
    }
    this.stem(arc, 606, 5.8, 5)
    this.stem(
      (t) => {
        const [x, y] = arc(t)
        return [x, y + 13 * Math.sin(t * Math.PI)]
      },
      620,
      3,
      3,
    )
    for (let j = 0; j <= 28; j++) {
      const t = (j + 0.16) / 29,
        [x, y] = arc(t)
      const dir = Math.atan2(764 - 1358 * t, 335)
      const weight = 0.47 + 0.61 * Math.sin(t * Math.PI)
      for (const side of sides) {
        const offset = (j % 2) * 0.06
        const ang = dir + (t > 0.5 ? Math.PI : 0) + side * (0.774 + offset)
        const dx = -Math.sin(dir) * side * 5,
          dy = Math.cos(dir) * side * 5
        this.blade(x + dx, y + dy, ang, weight * 40, weight * 9, 3.8, 11, side * 4)
        this.blade(x, y, ang - side * 0.392, weight * 34, weight * 8.5, 6.6, 10, -side * 3)
        if (j % 3 === 1) this.bead(x + dx * 3, y + dy * 3, 4.66, 11)
      }
      this.bead(x, y, 3.34, 10.1)
    }
    for (const t of [0.203, 0.365, 0.549, 0.746, 0.885]) {
      const [x, y] = arc(t)
      this.flower(x, y, 11 + 11 * Math.sin(t * Math.PI), 13, 8)
    }
    // Small seed pearls underlaid beneath the foliage, and a central drop.
    for (let i = 0; i < 31; i++) {
      const t = (i + 1) / 32,
        [x, y] = arc(t)
      this.bead(x, y + 46 * Math.sin(t * Math.PI), 2.8, 2.5)
    }
    this.stem((t) => [512 - 16 * Math.sin(Math.PI * t), 310 + 116 * t], 143, 2.55, 3)
    this.blade(512, 310, 1.844, 69, 6, 2, 7, -4)
    this.blade(512, 310, 1.865, 49, 6, 4, 8, 6)
    this.blade(512, 382, 2.145, 62, 9, 4, 8, 8)
    this.blade(512, 408, 1.721, 52, 9, 4, 8, 3)
    this.blade(512, 438, halfPi, 43, 7.5, 6, 8)
    // Cursive figure-of-eight ribbon at the tie point.
    this.stem(
      (t) => [
        // Loops that lie level. Raised ones look like a pair of ears.
        512 - 60 * Math.sin(Math.PI * t),
        309 + 5 * Math.sin(Math.PI * t) - 18 * Math.sin(2 * Math.PI * t),
      ],
      203,
      5.15,
      6.2,
    )
    this.flower(512, 311, 23, 12, 7)
  }
  scroll(x: number, y: number, a: number, r: number) {
    const point = (t: number): Point => {
      const theta = a + t * 7.16,
        span = r * (1 - 0.924 * t)
      return [x + Math.cos(theta) * span, y + Math.sin(theta) * span]
    }
    this.stem(point, 196, 2.68, 3.45)
    for (const t of [0.024, 0.153, 0.265, 0.373]) {
      const [x0, y0] = point(t)
      this.blade(x0, y0, a + 7.16 * t + 0.76, 17.1, 4.84, 2.46, 6.57, -3)
    }
    this.bead(x, y, 4.71, 5)
  }
  carve() {
    this.joinery()
    // Bead-and-reel fillet inside the ogee.
    for (const [top, bottom] of [
      [151, 1371],
      [1440, 1946],
    ]) {
      for (let y = top + 30; y < bottom - 28; y += 10) this.bead(128, y, 3.43, 15.7, 3.18)
      for (const y of [top + 34, bottom - 34])
        for (let x = 133; x <= 512; x += 10) this.bead(x, y, 3.43, 15.7, 3.18)
    }
    // Leave the top 35 cm clear of the timber rail beside cabin doors.
    this.lift = 102
    this.garland()
    // Shadowed outer palmettes and cast rosettes with leaves in the corners.
    const x = 177,
      y = 229
    // Round and open on all sides. Any leaf that points to one side only turns
    // the rosette into the head of an animal.
    this.flower(x, y, 42, 6, 6)
    this.blade(x, y + 34, halfPi, 92, 9, 5, 9)
    this.stem((t) => [165 + 13 * Math.sin(2 * Math.PI * t), 243 + 274 * t], 288, 3, 4)
    for (let i = 0; i < 11; i++) {
      const t = i / 11,
        x = 165 + 13 * Math.sin(2 * Math.PI * t)
      for (const s of sides) this.blade(x, 259 + 253 * t, halfPi + s * 0.489, 41 - 11 * t, 6, 5, 7, 4 * s)
    }
    this.blade(165, 499, halfPi, 58, 8, 6, 11)
    this.lift = 0
    // A palmette sits in each corner of the fields, its leaves along both mouldings.
    // Scrolls that small read as figures.
    for (const [y, way] of [
      [1300, -1],
      [1511, 1],
      [1875, -1],
    ]) {
      const x = 170
      for (const [turn, long, wide] of [
        [0.04, 82, 8],
        [0.4, 58, 7],
        [0.785, 50, 7],
        [1.17, 58, 7],
        [1.53, 82, 8],
      ])
        this.blade(x + 8, y + way * 8, way * turn, long, wide, 5, 7, 3)
      this.flower(x + 6, y + way * 6, 15, 6)
    }
    // Repeated upright husks flank the main field.
    for (const y of [188, 1491]) {
      this.flower(53, y, 25, 6)
      for (let j = 0; j < 7; j++) {
        for (const s of sides) this.blade(53, y + 26 + j * 29, halfPi + s * 0.62, 35 - j, 6, 6, 7, s * 4)
        this.bead(53, y + 36 + j * 29, 4.1, 7)
      }
      this.blade(53, y + 214, halfPi, 46, 8, 5, 8)
    }
    for (let j = 0; j < 8; j++) {
      this.blade(512, 1795, -halfPi - j * 0.201, 74 - j * 2, 9, 3, 6.79, 4)
      this.blade(512, 1583, halfPi + j * 0.201, 69 - j * 2, 7, 3, 6.79, -4)
    }
    this.scroll(425, 1767, -0.23, 22)
    this.flower(512, 1794, 19, 8)
    this.flower(512, 1581, 16, 8)
  }

  pack() {
    // R/G = tangent normal. B = recessed shadows & grain. A = gold leaf.
    // Cavity at three scales keeps small mouldings legible in the mip chain.
    // Output row j ends at height row 2*j+1-H. While the 12-row shadow
    // kernel is active, the 16-row border keeps every sample ahead of writes.
    // In the border we only read the current row. Only the last one overlaps.
    const last = new Uint8Array(W * 4)
    const z = this.height,
      step = 4 * stride,
      far = 12 * stride
    let rand = 124875
    let pos = 0
    for (let j = 0; j < H; j++) {
      const pixels = j === H - 1 ? last : this.pixels
      let lo = j === H - 1 ? 0 : j * W * 4,
        hi = lo + 4 * (W - 1)
      const inside = j > 15 && j < H - 16
      for (let i = 0; i < stride; i++, pos++, lo += 4, hi -= 4) {
        const h = z[pos]
        const n = i > 0 && i < stride - 1 ? (z[pos - 1] - z[pos + 1]) * 0.428 : 0
        const up = inside ? (z[pos + stride] - z[pos - stride]) * 0.428 : 0
        const length = 1 / Math.sqrt(1 + n * n + up * up)
        let cavity = 0
        if (inside && i > 12) {
          const remaining = stride - i
          const a =
            z[pos - 4] +
            z[pos + (remaining > 4 ? 4 : 2 * remaining - 5)] +
            z[pos + step] +
            z[pos - step] -
            h * 4
          const b =
            z[pos - 12] +
            z[pos + (remaining > 12 ? 12 : 2 * remaining - 13)] +
            z[pos + far] +
            z[pos - far] -
            h * 4
          const shadow = z[pos - far - 5] - h
          cavity = Math.max(0, a) * 0.052 + Math.max(0, b) * 0.019 + Math.max(0, shadow) * 0.067
        }
        rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0
        const grain = ((rand >>> 24) - 128) * 0.043
        const shade = (217 + 26 * up * length + grain) / (1 + cavity)
        const dx = Math.round(n * length * 126.7)
        pixels[lo] = 128 + dx
        pixels[hi] = 128 - dx
        pixels[lo + 1] = pixels[hi + 1] = Math.round(128 + up * length * 126.7)
        pixels[lo + 2] = pixels[hi + 2] = shade
        pixels[lo + 3] = pixels[hi + 3] = this.gold[pos]
      }
    }
    this.pixels.set(last, this.pixels.length - last.length)
    return this.pixels
  }
}

export function carvePanel(detail: number) {
  density = detail
  W = 1024 * density
  H = 2048 * density
  stride = W / 2
  const carving = new Carving()
  carving.carve()
  return { pixels: carving.pack(), width: W, height: H }
}
