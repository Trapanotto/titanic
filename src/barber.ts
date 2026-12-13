import * as T from 'three'
import { cast } from './cast.ts'
import { clamp, pi, rng, sides, type XYZ } from './craft.ts'

// Hair co-ordinates are in millimetres about the head joint. The continuous
// cap keeps the part and nape closed. Swept sections follow the comb line
// with a curved cross-section, tapering into small wisps at each end.
const combed = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.605,
  side: T.DoubleSide,
})
combed.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 flow;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    flow=uv;`,
    )
  shader.fragmentShader =
    'varying vec2 flow;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    // The strand coordinate follows the local comb line. Filter its
    // fine structure in screen space to prevent distant crawling.
    float a=flow.x+1.86*sin(flow.y*6.76+flow.x*.054)+.32*sin(flow.y*14.7+flow.x*.218);
    float fade=1.-smoothstep(.37,3.79,fwidth(a));
    float wave=.5+.5*cos(1.067*a+.48*sin(.44*a));
    float fiber=(.42*sin(a)+.29*sin(1.67*a+.246)+.21*cos(a*2.32+1.677))*fade;
    float locks=.96+.196*sin(.236*a+flow.y*2.2)+.079*sin(a*.73+sin(2.7*flow.y));
    float curl=.5+.5*cos(flow.y*11.6+sin(.29*a+flow.y*8.2));
    diffuseColor.rgb*=max(.24,1.+fiber)*mix(.93,locks,1.-smoothstep(1.6,10.,fwidth(a)));
    diffuseColor.rgb*=.87+.29*curl;
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor+=.108-.122*curl-.118*fade*wave;
    `,
      )
}
export function coiffure(identity: number) {
  const member = cast[identity],
    lady = member.coat === 1
  const tone = new T.Color(member.hair)
  const bare = member.hat === 'bare'
  const random = rng(717 + identity * 543)
  const side = identity % 3 === 0 ? -1 : 1
  const wave = 1.9 + random() * 1.6
  const radius = 85 * (1 + ((member.brow ?? 1) - 1) * 0.47) + (lady ? 8 : 0) + (member.face === 5 ? 4 : 0)
  const top = bare ? 232 : lady ? 229 : 218
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  function point(x: number, y: number, z: number, u: number, v: number, value: number) {
    pos.push(x * 0.001, y * 0.001, z * 0.001)
    uv.push(u, v)
    rgb.push(tone.r * value, tone.g * value, tone.b * value)
  }
  function join(n: number, i: number, j: number) {
    if (!(i && j)) return
    const k = pos.length / 3 - 1
    idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
  }
  const n = 92
  for (let i = 0; i <= 16; i++)
    for (let j = 0; j <= n; j++) {
      const v = i / 16,
        a = (2 * pi * j) / n + pi,
        s = Math.sin(a),
        c = Math.cos(a)
      const ripple =
        0.54 * Math.cos(10 * a - 4 * v) + 0.37 * Math.sin(13 * a + 6 * v) + 0.17 * Math.sin(24 * a + 4 * v)
      const temple = Math.max(0, 1 - Math.abs(c - 0.357) * 6.1)
      const low =
        112 +
        (lady ? 55 : 57) * c -
        3 * (1 - c) -
        17 * temple +
        3.35 * ripple +
        1.32 * Math.sin(a * 37.85) +
        0.78 * Math.sin(63 * a) +
        2.7 * Math.sin(3 * a + 0.385) * c * c +
        5 * Math.max(0, -c) ** 2
      const start = Math.asin((low - 116) / (top - 116))
      const b = start + (pi * 0.5 - start) * v
      const neckline = Math.max(0, -c) ** 2 * (1 - clamp(v * 4.5))
      const r = Math.max(0, Math.cos(b)) * (1 - 0.26 * neckline) * (0.968 + 0.032 * clamp(v * 8))
      const swell = (lady ? 6 : wave) * ripple
      point(
        r * (radius + swell + 2.4) * s - 5 * side * v,
        116 + Math.sin(b) * (top - 116) + swell * r - 6 * neckline,
        -13 + c * r * ((c > 0 ? 142 : 111) + swell) + 16 * neckline,
        j * 25 + side * v * 156 + 22 * Math.sin(a * 4 + v),
        v,
        (0.66 + 0.17 * ripple) * (0.76 + 0.24 * clamp(v * 9)),
      )
      join(n, i, j)
    }
  // Round under the nape and fill the rolled chignon. Each strand is
  // anchored to a solid mass, including when seen from behind.
  if (lady) {
    for (let i = 0; i <= 22; i++)
      for (let j = 0; j <= 48; j++) {
        const a = (pi * j) / 24,
          b = pi * (i / 22 - 0.5),
          r = Math.cos(b)
        point(
          57 * r * Math.sin(a),
          103 + 49 * Math.sin(b),
          -113 + 43 * r * Math.cos(a),
          a * 252 + b * 32,
          b,
          0.59 + 0.11 * Math.sin(a * 13 + b),
        )
        join(48, i, j)
      }
  }
  function lock(nodes: XYZ[], width: number, depth: number, light: number, steps = 11) {
    const curve = new T.CatmullRomCurve3(nodes.map((p) => new T.Vector3(...p)))
    const shift = random() * 93
    const count = width < 1 ? 1 : width < 3 ? 3 : 5
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const p = curve.getPoint(t),
        along = curve.getTangent(t)
      const up = new T.Vector3(p.x, p.y - 117, p.z + 12).normalize()
      const across = new T.Vector3().crossVectors(along, up).normalize()
      up.crossVectors(across, along).normalize()
      const w = 0.016 + 0.984 * Math.sin(pi * t) ** (width > 4 ? 1.02 : 0.69)
      for (let j = 0; j <= count; j++) {
        const q = (j / count) * 2 - 1,
          h = 1 - 1.37 * q * q
        const pointAt = p
          .clone()
          .addScaledVector(across, q * w * width)
          .addScaledVector(up, w * depth * h)
        point(
          pointAt.x,
          pointAt.y,
          pointAt.z,
          shift + q * width * 6.8 + 2.28 * Math.sin(t * 6.3 + 0.05 * shift),
          t,
          light * (0.74 + 0.26 * h) * (0.56 + 0.44 * w),
        )
        join(count, i, j)
      }
    }
  }

  // Thin, staggered wisps at the leading edge, following the sweep of
  // the fringe rather than standing vertically like a row of bristles.
  for (let i = 0; i < 64; i++) {
    const a = (i / 63 - 0.5) * 2.12 + (random() - 0.5) * 0.052,
      c = Math.cos(a)
    const y = 118 + 54 * c - 3 * (1 - c) + Math.cos(a * 11) * 2.8
    const p: XYZ[] = []
    for (let j = 0; j <= 4; j++) {
      const t = j / 4,
        b = a + side * (0.018 + 0.24 * t + 0.065 * t * t) + 0.012 * random()
      const h = y - 5.6 * random() + t * (bare ? 20 : 17)
      const f = Math.sqrt(Math.max(0, 1 - ((h - 116) / (top - 116)) ** 2))
      p.push([(radius + 1.6) * f * Math.sin(b), h, -13 + (140 + 1.9 * Math.sin(pi * t)) * f * Math.cos(b)])
    }
    lock(p, 0.16 + random() * 0.26, 0.31, 0.8 + random() * 0.86, 6)
    const fine = p.map(([x, y, z], j) => [x - 3 * side, y - 3 + 0.43 * j, z + 1.78] as XYZ)
    lock(fine, 0.26, 0.21, 1.12, 6)
  }

  // Offset part with a long wave combed over the forehead. Stagger the
  // fine strands so the silhouette breaks softly at the temples.
  const loose = [2, 10, 12, 15].includes(identity)
  const lift = bare ? (loose ? 5 : member.coat === 4 ? 7 : 12) : lady ? 8 : 12
  for (let i = 0; i < (bare || lady ? 15 : 0); i++) {
    const q = i / 14,
      h = q * 36 + lift
    const line: XYZ[] = [
      [side * (38 + q * 7), 173 + h * 0.66, 69 - 19 * q],
      [side * (16 + q * 18), 177 + h, 96 - 38 * q],
      [side * (-15 + q * 34), (loose ? 168 : 174) + h * 1.08, 100 - 40 * q],
      [side * (-47 + q * 24), 170 + h * 0.95, 83 - 16 * q],
      [side * (-70 + q * 15), 163 + h * 0.84, 54 - 12 * q],
      [side * -72, 140 + h * 0.73, 19 - 18 * q],
    ]
    for (const a of line) {
      a[1] += random() * 2.4
      a[2] += random() * 1.4
    }
    lock(line, 7 + random() * 3, 0.82 + random() * 1.22, 0.72 + random() * 0.56)
    const wisp = line.map(([x, y, z]) => [x, y - 1.75 + random() * 1.5, z + 2.38] as XYZ)
    lock(wisp, 0.37, 0.46, 0.87 + random() * 0.62)
  }
  for (const s of sides) {
    // Sideburns and swept locks over the ear.
    for (let j = 0; j < 12; j++) {
      const f = j / 11,
        h = f * 32 + (lady ? 0 : 5)
      const sideWidth = radius + (lady ? 5 : 0)
      const points: XYZ[] = [
        [s * (30 + 13 * f), 172 + h * 0.82, 65 - 19 * f],
        [s * (57 + 6 * f), 165 + h, 70 - 23 * f],
        [s * (sideWidth - 12), 150 + h, 44 - 14 * f],
        [s * (sideWidth - 5), 142 + h * 0.86, 10],
        [s * (sideWidth - 8), 133 + h * 0.75, -17],
        [s * (sideWidth - 24), 107 + h * 0.48, -61],
        [s * 41, 91 + h * 0.31, -91],
      ]
      for (const p of points) {
        p[1] += (random() - 0.5) * 4.86
        p[0] += s * (random() - 0.5) * 2.28
      }
      lock(points, lady ? 10 : 6, lady ? 3.5 : 1.45, 0.71 + random() * 0.48)
      const wisp = points.map(
        ([x, y, z]) => [x + s * (2 + random() * 3), y + random() * 8 - 3, z + 2.6] as XYZ,
      )
      lock(wisp, 0.28 + random() * 0.24, 0.52, 1.02 + random() * 0.54)
    }
    for (let j = 0; j < 6; j++) {
      const d = j * 1.95
      lock(
        [
          [s * 72, 156, 45 - d],
          [s * 78, 139, 38 - d],
          [s * 75, 126, 33 - d],
          [s * 73, 107 + random() * 17, 31 - d],
        ],
        2.3,
        1.75,
        0.75 + random() * 0.4,
        9,
      )
    }
    if (lady) {
      for (let j = 0; j < 9; j++) {
        const h = j * 4.7
        lock(
          [
            [s * 61, 152 + h * 0.68, 28],
            [s * 84, 125 + h, 10],
            [s * 94, 108 + h, -28],
            [s * 80, 94 + h, -67],
            [s * 44, 90 + h * 0.91, -101],
            [s * 7, 113 + h * 0.59, -114],
          ],
          12,
          7.6,
          0.75 + random() * 0.64,
        )
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6
        const p: XYZ[] = []
        for (let k = 0; k <= 8; k++) {
          const t = k / 8,
            b = a + t * 1.36
          p.push([
            s * (56 - 40 * t) * Math.sin(b),
            103 + (51 - 34 * t) * Math.cos(b),
            -109 - 48 * Math.sin(t * 2.23),
          ])
        }
        lock(p, 13.4, 8, 0.81 + random() * 0.42)
      }
      for (let j = 0; j < 5; j++) {
        const d = j * 0.88
        lock(
          [
            [s * 81, 123, 29],
            [s * (86 + d), 105, 25],
            [s * (88 + d), 98, 10],
            [s * (83 + d), 83, 7],
            [s * (83 + d), 77, 14],
          ],
          0.68,
          0.44,
          1.14,
        )
      }
    }
    if (member.whiskers) {
      const white = member.face === 5
      const curled = member.face === 0
      for (let j = 0; j < 31; j++) {
        const q = j / 30,
          t = random()
        const y = 69.8 - 7 * q
        lock(
          [
            [s * 0.09, y + 0.5, 101],
            [s * (8 + 3 * t), y + 1.4, 101 + 2 * t],
            [s * (19 + t), y - 2, 95 + 2 * t],
            [s * 28, y - 7.8, 87 + t],
            [s * (curled ? 43 : 35), y - (curled ? 8 : 17) + t * 3, curled ? 81 : 80],
          ],
          j % 3 === 0 ? 1.96 : 0.44,
          1.05,
          0.5 + random() * 0.76,
          9,
        )
      }
      if (white)
        for (let i = 0; i < 46; i++) {
          const u = i / 45
          lock(
            [
              [s * 58 * u, 44 + 23 * u, 89 - 51 * u * u],
              [s * (55 * u + random() * 1.4), 34 + 24 * u, 88 + random() * 2 - 46 * u * u],
              [s * (45 * u + random() * 2.5), 17 + 17 * u, 81 + random() * 3 - 33 * u * u],
              [s * (34 * u + random() * 3), 9 + 13 * u + random() * 5, 70 - 24 * u * u],
            ],
            1.25,
            1.23,
            0.57 + random() * 0.74,
            8,
          )
        }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const hair = new T.Mesh(g, combed)
  hair.castShadow = hair.receiveShadow = true
  return hair
}
