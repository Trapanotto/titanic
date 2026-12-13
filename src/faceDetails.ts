import { clamp, pi, rng } from './craft.ts'
import { cast } from './cast.ts'

// Both sets of landmarks run from the temple towards the nose. Build these
// patches once per close portrait. They use the same material, index buffer
// and six expression targets as the surrounding skin.
const eyes = [
  {
    upper: [33, 246, 161, 160, 159, 158, 157, 173, 133],
    lower: [33, 7, 163, 144, 145, 153, 154, 155, 133],
    arch: [70, 63, 105, 66, 107],
    base: [46, 53, 52, 65, 55],
  },
  {
    upper: [263, 466, 388, 387, 386, 385, 384, 398, 362],
    lower: [263, 249, 390, 373, 374, 380, 381, 382, 362],
    arch: [300, 293, 334, 296, 336],
    base: [276, 283, 282, 295, 285],
  },
]

export function faceDetails(
  identity: number,
  shapes: number[][],
  uv: number[],
  secondary: number[],
  socket: number[],
  indices: number[],
) {
  const member = cast[identity]
  const lady = member.face === 1
  const random = rng(27159 + 773 * identity)
  // Remove just the old flat eye triangles. The surrounding skin retains
  // its exact eyelid vertices, even while the gaze moves during a blink.
  let end = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (socket[4 * a + 2] === 1 && socket[4 * b + 2] === 1 && socket[4 * c + 2] === 1) continue
    indices[end++] = a
    indices[end++] = b
    indices[end++] = c
  }
  indices.length = end
  for (const [side, { upper, lower, arch, base }] of eyes.entries()) {
    const s = side * 2 - 1
    const k = upper[4] * 4
    // Interpolation in the rest pose alone causes floating lashes on a
    // moving eyelid. Apply the same anchor weights to every expression.
    function point(
      top: number[],
      bottom: number[],
      u: number,
      v: number,
      dx: number,
      dy: number,
      dz: number,
      strand = 0,
      closedY = dy,
      closedZ = dz,
    ) {
      const index = uv.length / 2
      const x = clamp(u) * (top.length - 1)
      const i = Math.min(top.length - 2, Math.floor(x)),
        f = x - i
      const a = top[i],
        b = top[i + 1],
        c = bottom[i],
        d = bottom[i + 1]
      function sample(data: number[], n: number, offset: number) {
        return (
          (1 - v) * ((1 - f) * data[a * n + offset] + f * data[b * n + offset]) +
          v * ((1 - f) * data[c * n + offset] + f * data[d * n + offset])
        )
      }
      for (let j = 0; j < shapes.length; j++) {
        const p = shapes[j]
        p.push(
          sample(p, 3, 0) + dx * 0.001,
          sample(p, 3, 1) + (j === 1 ? closedY : dy) * 0.001,
          sample(p, 3, 2) + (j === 1 ? closedZ : dz) * 0.001,
        )
      }
      uv.push(sample(uv, 2, 0), sample(uv, 2, 1))
      secondary.push(u, v, -1)
      if (strand) socket.push(0, 0, 2, strand)
      else socket.push(socket[k], socket[k + 1], 1, socket[k + 3])
      return index
    }
    // The cornea rises between the lids. Its exposed area collapses
    // exactly into their shared seam when fully closed.
    const n = 16
    for (let j = 0; j <= 5; j++) {
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / 5
        const bulge = 1.08 * Math.sin(pi * u) * Math.sin(pi * v)
        const p = point(upper, lower, u, v, 0, 0, bulge, 0, 0, 0)
        if (i && j) {
          const a = p - n - 2,
            b = a + 1,
            c = p - 1
          if (side === 0) indices.push(a, c, p, a, p, b)
          else indices.push(a, p, c, a, b, p)
        }
      }
    }
    for (let i = 0; i < 35; i++) {
      const u = 0.038 + (0.839 * (i + random())) / 35
      const length = (lady ? 6.7 : 4.85) * (0.77 + 0.31 * random()) * (1.11 - 0.75 * u)
      const spread = s * (0.43 - u * 0.49 + random() * 0.24) * length
      const value = 0.46 + 0.38 * random()
      const bend = length * (0.26 + random() * 0.25)
      const width = 0.13 + random() * 0.093
      const p = point(upper, lower, u, 0, -width, 0, -0.18, value)
      point(upper, lower, u, 0, width, 0, -0.18, value)
      for (const a of [-1, 1])
        point(
          upper,
          lower,
          u,
          0,
          0.4 * spread + width * a * 0.68,
          -0.27,
          length * 0.52,
          value * 0.94,
          -0.23 * length,
        )
      point(upper, lower, u, 0, spread, bend, length, value * 1.34, -0.43 * length)
      indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2, p + 2, p + 3, p + 4)
    }
    // Short tapered fibres lie along the arch. Hairs at the bridge are
    // more upright and a little less dense than the outer sweep.
    for (let i = 0; i < 78; i++) {
      const u = 0.046 + (0.921 * (i + random())) / 78
      const v = 0.39 + 0.54 * random()
      const value = 0.79 + 0.87 * random()
      const run = 0.068 + random() * 0.049 - 0.036 * u
      const rise = 0.12 + 0.13 * random() + 0.34 * u * u
      const w = 0.033 + 0.024 * random()
      const p = point(arch, base, u, v - w, 0, 0, 0.21, value)
      point(arch, base, u, v + w, 0, 0, 0.21, value)
      point(arch, base, u - run * 0.43, v - rise * 0.74 - w * 0.52, 0, 0, 0.81, value)
      point(arch, base, u - run * 0.43, v - rise * 0.74 + w * 0.52, 0, 0, 0.81, value)
      point(arch, base, u - run, v - rise, 0, 0, 0.52, value * 1.21)
      indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2, p + 2, p + 3, p + 4)
    }
    if (member.whiskers) {
      // Anchor each whisker between the philtrum and the top of the
      // vermilion. The swept tips follow the moving corner of the lip.
      const roots = side ? [164, 393, 391, 322, 410] : [164, 167, 165, 92, 186]
      const lip = side ? [0, 267, 269, 270, 409] : [0, 37, 39, 40, 185]
      const curl = member.face === 0
      for (let i = 0; i < 138; i++) {
        const start = 0.016 + random() * 0.797
        const height = 0.067 + random() * 0.71
        const width = 0.101 + random() * 0.187
        const run = 0.173 + random() * 0.228
        const drop = 0.51 + random() * 0.535
        const value = 0.71 + random() * 0.86
        const depth = 1.24 + random() * 1.68
        const sweep = 0.75 + random() * 0.61
        let index = 0
        for (let j = 0; j <= 5; j++) {
          const t = j / 5,
            u = start + run * t
          const v = height + t * drop
          const h = width * (1 - t * t)
          const tail = Math.max(0, u - 0.69) * sweep
          const x = s * (h * 0.56 + Math.max(0, u - 1) * 37 + tail * 5)
          const y = tail * (curl ? 8 : -11) - tail * t * (curl ? 4 : 8)
          const z = -0.255 + t * (depth + 1.2) + depth * Math.sin(pi * t) - tail * 8
          const p = point(roots, lip, u, v, x - h * 0.69, y - h, z, value)
          if (j < 5) point(roots, lip, u, v, x + h * 0.69, y + h, z + 0.17, value * 1.29)
          if (j) {
            indices.push(index, index + 1, p)
            if (j < 5) indices.push(index + 1, p + 1, p)
          }
          index = p
        }
      }
    }
  }
}
