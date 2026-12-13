import * as T from 'three'
import { cast } from './cast.ts'
import { clamp, costumes, pi, rng, sides, type XYZ } from './craft.ts'
import { scalp } from './scalp.ts'

// The painted root is registered to the exact piece of skin it grows
// from. The filament direction drives both colour and reflected light.
const combed = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.71,
  side: T.DoubleSide,
})
combed.onBeforeCompile = (shader) => {
  shader.uniforms.portraits = { value: costumes[2] }
  shader.vertexShader =
    'attribute vec3 hairline; varying vec3 root; varying vec2 flow;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    flow=uv; root=hairline;`,
    )
  shader.fragmentShader =
    `uniform sampler2D portraits;
    varying vec3 root;
    varying vec2 flow;
    float strand(float n){
      float h=fract(n*.1031);
      h*=h+33.33;
      return fract(h*(h+h));
    }
    float comb(float a) {
      float e=fract(a);
      float depth=mix(strand(floor(a)),strand(floor(a)+1.),e*e*(3.-2.*e));
      return (depth-.5)*(1.-smoothstep(.21,1.24,fwidth(a)));
    }
    ` +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    // The three scales break up the streaks at close range. Their
    // derivative filters converge to a stable value as they recede.
    float a=flow.x+1.38*sin(flow.y*9.81+flow.x*.037)+.6*cos(flow.y*19.3+flow.x*.108);
    float filaments=comb(a*.585)*.892+comb(a*.297+17.431)*.637;
    float tuft=comb(a*.147+.73*sin(9.3*flow.y+a*.021));
    float band=comb(a*.049+flow.y*1.2);
    float lift=.66+.34*cos(flow.y*11.6+sin(.039*a+flow.y*9.3));
    float cover=smoothstep(.091,.912,root.z+filaments*.638+tuft*.314+band*.12);
    diffuseColor.rgb*=max(.34,.955+filaments+.46*tuft+.285*band)*(.85+.21*lift);
    if(root.z<.999){
      // Mix in linear light instead of cutting an aliased outline out
      // of the scalp. No alpha blending or per-strand sorting.
      vec3 base=textureLod(portraits,root.xy,1.).rgb;
      vec3 umber=base*vec3(.93,.804,.742);
      diffuseColor.rgb=mix(umber,diffuseColor.rgb,cover);
    }
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor+=.034-.127*lift-.083*filaments-.047*tuft;
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    #if NUM_DIR_LIGHTS > 0
    vec3 along=dFdx(vViewPosition)*dFdy(a)-dFdy(vViewPosition)*dFdx(a);
    along*=inversesqrt(max(1e-12,dot(along,along)));
    vec3 H=normalize(directionalLights[0].direction+normalize(vViewPosition));
    float t=dot(along,H)+.11+.12*tuft;
    float gloss=exp(-t*t*38.)*(.48+.35*filaments+.24*lift);
    float rim=max(dot(normal,directionalLights[0].direction),.0);
    outgoingLight+=directionalLights[0].color*diffuseColor.rgb*gloss*rim*.142*cover;
    #endif
    #include <opaque_fragment>
      `,
      )
}
export function coiffure(identity: number, skin: T.BufferGeometry) {
  const member = cast[identity],
    lady = member.coat === 1
  const tone = new T.Color(member.hair)
  const bare = member.hat === 'bare'
  const random = rng(717 + identity * 543)
  const side = identity % 3 === 0 ? -1 : 1
  const wave = 1.9 + random() * 1.6
  const radius = 84 * (1 + ((member.brow ?? 1) - 1) * 0.47) + (lady ? 9 : 0) + (member.face === 5 ? 4 : 0)
  const top = bare ? 227 : lady ? 229 : 218
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    roots: number[] = [],
    idx: number[] = []
  function point(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    value: number,
    coverage = 1,
    tU = 0,
    tV = 0,
  ) {
    pos.push(x * 0.001, y * 0.001, z * 0.001)
    uv.push(u, v)
    roots.push(tU, tV, coverage)
    rgb.push(tone.r * value, tone.g * value, tone.b * value)
  }
  function join(n: number, i: number, j: number) {
    if (!(i && j)) return
    const k = pos.length / 3 - 1
    idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
  }
  const n = 136
  const { roots: hairline, sample } = scalp(skin, identity, n)
  const rows = [
    0, 0.018, 0.039, 0.062, 0.091, 0.128, 0.174, 0.231, 0.297, 0.365, 0.436, 0.506, 0.573, 0.637, 0.698,
    0.753, 0.81, 0.86, 0.907, 0.954, 1,
  ]
  const part = (0.54 + 0.193 * Math.sin(2.31 * identity)) * side
  const spring = identity * 1.879
  // Comb the continuous surface from each person's hairline to the
  // crown. The part, wave and root heights differ between people.
  for (const [i, v] of rows.entries())
    for (let j = 0; j <= n; j++) {
      const a = (2 * pi * j) / n - pi
      const s = Math.sin(a),
        c = Math.cos(a)
      const root = hairline[j % n]
      const front = T.MathUtils.smoothstep(c, 0.1, 0.92)
      const back = Math.max(0, -c)
      const spread = Math.sin((a - part) * 1.15)
      const sweep = 0.219 * Math.tanh(spread * 2.84) * front + 0.23 * s
      const q = a - sweep * Math.sin(v * pi * 0.92) + 0.069 * Math.sin(6.3 * v + a + spring)
      const ripple =
        0.68 * Math.sin(q * 9 + v * 7 + spring) +
        0.38 * Math.cos(q * 17 - 3 * v) +
        0.2 * Math.sin(q * 27 + 6 * v)
      const division = front * Math.exp(-(((q - part) * 12) ** 2))
      const swell = (lady ? 4.9 : wave) * ripple - division * 5
      const start = Math.asin(clamp((root.y - 116) / (top - 116), -0.92, 0.916))
      const b = start + (pi * 0.5 - start) * v
      const r = Math.cos(b)
      const path = (b - start) * 104
      const volume = T.MathUtils.smoothstep(path, 2, lady ? 36 : 42)
      const fullness = (lady ? 5 : bare ? 4 : 0) * Math.max(0, 1 - v * 2.6)
      const yy = 116 + Math.sin(b) * (top - 116) + swell * r * 0.61 * volume
      // A second sample along the same azimuth prevents the temple or
      // occipital ridge emerging through the hair, even on a wide head.
      const under = yy < 189 ? sample(j % n, yy) : null
      const floor = under?.u ? Math.hypot(under.x, under.z + 5) + Math.min(6.2, path * 0.32) - 0.24 : 0
      const shell = r * (radius + swell + fullness + front * (lady ? 44 : 53) + back * 23)
      const R = floor === 0 ? shell : T.MathUtils.lerp(floor, Math.max(shell, floor), volume)
      const azimuth = Math.hypot(root.x, root.z + 5)
      const xx = (R * root.x) / azimuth - 4 * side * v * T.MathUtils.smoothstep(yy, 176, 203)
      const rear = (R * (root.z + 5)) / azimuth - 5
      const tuck = T.MathUtils.smoothstep(back, 0.66, 0.985) * T.MathUtils.smoothstep(path, 0, 7.2)
      const nape = -(73 + 33 * T.MathUtils.smoothstep(yy, 51, 92)) * back
      const zz = T.MathUtils.lerp(rear, Math.min(rear, nape), tuck)
      const f = q * 286 + 6.1 * Math.sin(7 * q + v * 6.5) + 2.78 * Math.sin(19 * q + v * 9)
      point(
        xx,
        yy,
        zz,
        f,
        v,
        0.764 + 0.121 * ripple - 0.29 * division,
        clamp(path / (12.8 + back * 3.7)),
        under?.u || root.u,
        under?.v || root.v,
      )
      join(n, i, j)
    }
  // Sample the newly fitted surface for loose hairs. Their tips remain
  // tapered even in profile; no disconnected ribbons or straight fringe.
  function at(j: number, row: number, offset: number): XYZ {
    const i = Math.floor(row)
    const col = Math.floor(j)
    const alpha = j - col
    const p = new T.Vector3()
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        const k = 3 * ((i + a) * (n + 1) + ((col + n + b) % n))
        const f = (a ? row - i : 1 + i - row) * (b ? alpha : 1 - alpha) * 1000
        p.x += f * pos[k]
        p.y += f * pos[k + 1]
        p.z += f * pos[k + 2]
      }
    const outward = new T.Vector3(p.x, p.y - 103, p.z + 6).normalize()
    return p.addScaledVector(outward, offset).toArray() as XYZ
  }
  // Round under the nape and fill the rolled chignon. Each strand is
  // anchored to a solid mass, including when seen from behind.
  if (lady) {
    for (let i = 0; i <= 18; i++)
      for (let j = 0; j <= 42; j++) {
        const a = (pi * j) / 21,
          b = pi * (i / 18 - 0.5),
          r = Math.cos(b)
        point(
          57 * r * Math.sin(a),
          103 + 49 * Math.sin(b),
          -113 + 43 * r * Math.cos(a),
          a * 252 + b * 32,
          b,
          0.59 + 0.11 * Math.sin(a * 13 + b),
        )
        join(42, i, j)
      }
  }
  function lock(nodes: XYZ[], width: number, depth: number, light: number, steps = 11) {
    const curve = new T.CatmullRomCurve3(nodes.map((p) => new T.Vector3(...p)))
    const shift = random() * 93
    const count = width < 1 ? 1 : width < 4 ? 2 : 4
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
          shift + q * width * 2.2 + 2.28 * Math.sin(t * 6.3 + 0.05 * shift),
          t,
          light * (0.74 + 0.26 * h) * (0.56 + 0.44 * w),
        )
        join(count, i, j)
      }
    }
  }

  for (let i = 0; i < 202; i++) {
    const j = i < 166 ? n * 0.25 + random() * n * 0.5 : random() * n
    const a = (2 * pi * j) / n - pi
    const turn = Math.abs(a) < 1.11 ? Math.tanh((a - part) * 4.5) : Math.sign(a)
    const span = 3.7 + random() * 3.9
    const wave = turn * (1.91 + random() * 4.1)
    const y = 0.38 + random() * 2.51
    const rise = 0.72 + random() * 1.26
    const shift = 0.93 + random() * 1.45
    const nodes: XYZ[] = []
    for (let k = 0; k <= 5; k++) {
      const t = k / 5
      const [x, h, z] = at(j + wave * t, y + span * t * t, Math.sin(t * pi) * rise - 1.11 * (1 - t) ** 4)
      nodes.push([x, h - shift * (1 - t) ** 3, z])
    }
    lock(nodes, 0.072 + random() * 0.087, 0.104, 0.69 + random() * 0.37, 6)
  }
  // Smaller raised waves lie directly on the combed head underneath.
  // A restrained amount of lift avoids a stack of disconnected sections.
  for (let j = 0; j < (lady ? 37 : bare ? 26 : 18); j++) {
    const a = (random() - 0.5) * 2.65
    const col = n * (0.5 + a / (2 * pi))
    const y = 2.5 + random() * 5.81
    const length = 5.9 + random() * 4.38
    const turn = Math.tanh((a - part) * 4.6)
    const rise = (lady ? 1.98 : 1.25) * (0.76 + random() * 0.52)
    const sweep = (5.74 + random() * 4.7) * turn
    const nodes: XYZ[] = []
    for (let k = 0; k <= 7; k++) {
      const t = k / 7
      const v = y + length * t
      nodes.push(at(col + sweep * (t + 0.13 * Math.sin(t * 5.7)), v, rise * Math.sin(t * pi) - 1.54))
    }
    lock(nodes, 0.19 + random() * 0.28, 0.141, 0.64 + random() * 0.34, 12)
  }
  if (lady)
    for (const s of sides) {
      for (let j = 0; j < 35; j++) {
        const h = j * 0.18 + random() * 0.65
        const start = 0.89 + random() * 0.26
        const rise = 1.08 + 0.82 * random()
        const points: XYZ[] = []
        for (let k = 0; k <= 11; k++) {
          const t = k / 11
          const angle = start + t * 1.45
          const row = 3.98 + h + 2.95 * t - 0.88 * Math.sin(7 * t)
          points.push(at(n * (0.5 + (s * angle) / (2 * pi)), row, rise * Math.sin(t * pi) - 1.15))
        }
        lock(points, 0.16 + 0.26 * random(), 0.162, 0.62 + 0.37 * random(), 17)
      }
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5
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
        lock(p, 13.4, 6, 0.71 + random() * 0.21)
      }
      for (let j = 0; j < 13; j++) {
        const d = random() * 3.4
        const z = 23 + random() * 1.8
        const h = random() * 5
        lock(
          [
            [s * 74, 139, z + 8],
            [s * (79 + d), 129, z + 6],
            [s * (81 + d), 116 + h, z + 4],
            [s * (79 + d), 111 + h, z + 9],
            [s * 77, 107 + h, z + 14],
            [s * 72, 105 + h, z + 11],
          ],
          0.094 + random() * 0.196,
          0.18,
          0.56 + random() * 0.5,
          10,
        )
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('hairline', new T.Float32BufferAttribute(roots, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const hair = new T.Mesh(g, combed)
  hair.castShadow = hair.receiveShadow = true
  return hair
}
