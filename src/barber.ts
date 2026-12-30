import * as T from 'three'
import { cast } from './cast.ts'
import { clamp, costumes, pi, rng, sides } from './craft.ts'
import { flesh } from './flesh.ts'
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
    // White and fair hair shines through. Dark gaps between its strands look painted.
    float pale=smoothstep(.12,.5,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
    float streaks=filaments+.74*tuft+.36*band;
    diffuseColor.rgb*=max(.34,.955+streaks*(1.-.72*pale))*(.85+.21*lift);
    if(root.z<.999){
      // Mix in linear light instead of cutting an aliased outline out
      // of the scalp. No alpha blending or per-strand sorting.
      vec3 base=textureLod(portraits,root.xy,1.).rgb;
      // The sitter may have had darker hair there than this person.
      // Right at the edge the skin itself shows, or the cut looks like a cap.
      vec3 umber=max(base*vec3(.93,.804,.742),diffuseColor.rgb*.66*smoothstep(.02,.4,root.z+.12*filaments));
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
    vec3 along=dFdx(vViewPosition)*dFdy(a)-dFdy(vViewPosition)*dFdx(a);
    along*=inversesqrt(max(1e-12,dot(along,along)));
    // Each triangle is flat. Its smoothed normal hides the rows in the shine.
    along=normalize(along-normal*dot(along,normal)+vec3(1e-5));
    // Lamps and windows all round leave a soft ring of light on the strands.
    // Without it black hair in a room is a flat shape.
    vec3 over=normalize(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)*1.3+normalize(vViewPosition));
    float ring=dot(along,over)+.05+.16*tuft;
    ring=exp(-ring*ring*15.)*max(0.,.55+(1.1*filaments+.8*tuft)*(1.-.6*pale));
    vec3 around=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.004));
    outgoingLight+=around*(diffuseColor.rgb*.9+.034)*ring*cover;
    #if NUM_DIR_LIGHTS > 0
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
// Outline of a head of hair without a hat, as the distance from its axis in
// millimetres: widest at `at`, closing over the crown and drawn in to the nape.
type Outline = { most: number; at: number; under: number; nape?: number }
const short: Outline[] = [
  { most: 101, at: 166, under: 0.002 },
  { most: 83, at: 150, under: 0.0032 },
  { most: 106, at: 136, under: 0.0044, nape: 0.024 },
]
const upswept: Outline[] = [
  { most: 98, at: 204, under: 0.0052 },
  { most: 88, at: 162, under: 0.0034 },
  { most: 113, at: 146, under: 0.0052 },
]
function reach(o: Outline, y: number, top: number) {
  if (y < o.at) return o.most - o.under * (o.at - y) ** 2 - (o.nape ?? 0) * Math.max(0, o.at - 34 - y) ** 2
  return o.most * Math.sqrt(Math.max(0, 1 - ((y - o.at) / (top - o.at)) ** 2))
}
export function coiffure(identity: number, skin: T.BufferGeometry) {
  const member = cast[identity],
    lady = member.coat === 1
  const tone = new T.Color(member.hair)
  const fair = 0.55 * T.MathUtils.smoothstep(tone.r * 0.3 + tone.g * 0.59 + tone.b * 0.11, 0.06, 0.32)
  const bare = member.hat === 'bare'
  const nape = flesh(identity).multiplyScalar(0.92)
  const random = rng(717 + identity * 543)
  const side = identity % 3 === 0 ? -1 : 1
  const wave = 1.9 + random() * 1.6
  const radius = 84 * (1 + ((member.brow ?? 1) - 1) * 0.47) + (lady ? 9 : 0) + (member.face === 5 ? 4 : 0)
  const cropped = bare && !lady
  const top = cropped ? 224 : bare ? 241 : lady ? 229 : 218
  // Where the comb drew the parting, in millimetres from the middle.
  const seam = 27 * side
  const outline = !lady ? short : bare ? upswept : null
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
    // How much of the scalp shows between the clipped hairs.
    bald = 0,
  ) {
    pos.push(x * 0.001, y * 0.001, z * 0.001)
    uv.push(u, v)
    roots.push(tU, tV, coverage)
    rgb.push(
      T.MathUtils.lerp(tone.r * value, nape.r, bald),
      T.MathUtils.lerp(tone.g * value, nape.g, bald),
      T.MathUtils.lerp(tone.b * value, nape.b, bald),
    )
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
      const swell = (lady ? 4.9 : wave) * ripple - division * (cropped ? 2 : 5)
      const start = Math.asin(clamp((root.y - 116) / (top - 116), -0.92, 0.916))
      const b = start + (pi * 0.5 - start) * v
      const r = Math.cos(b)
      const path = (b - start) * 104
      const yy0 = 116 + Math.sin(b) * (top - 116)
      // Short hair lies close at the nape and fills out only above the occiput.
      const napeward = lady
        ? 0
        : T.MathUtils.smoothstep(back, 0.1, 0.6) * (1 - T.MathUtils.smoothstep(yy0, 78, 142))
      const volume = T.MathUtils.smoothstep(path, 2, lady ? 36 : 42) * (1 - 0.92 * napeward)
      const fullness = (lady ? 5 : bare ? 4 : 0) * Math.max(0, 1 - v * 2.6)
      const yy = 116 + Math.sin(b) * (top - 116) + swell * r * 0.61 * volume
      // A second sample along the same azimuth prevents the temple or
      // occipital ridge emerging through the hair, even on a wide head.
      const under = yy < (cropped ? 214 : 189) ? sample(j % n, yy) : null
      const floor = under?.u
        ? Math.hypot(under.x, under.z + 5) +
          Math.min(6.2 - 4 * napeward, path * (0.32 - 0.22 * napeward)) -
          0.24 +
          // The skull has a sharp ridge here that falls between two rows of hair.
          (outline
            ? (lady ? 9 : 5.6) *
              back *
              Math.exp(-(((yy - 101) / (lady ? 19 : 27)) ** 2)) *
              T.MathUtils.smoothstep(path, 4, lady ? 16 : 34)
            : 0)
        : 0
      let shell = r * (radius + swell + fullness + front * (lady ? 44 : 53) + back * 23)
      let filled = volume
      if (outline) {
        // Between brow, temple and occiput the outline follows an ellipse.
        const long = reach(outline[c > 0 ? 0 : 2], yy, top) + 0.02,
          wide = reach(outline[1], yy, top) + 0.02
        shell =
          1 / Math.hypot(c / long, s / wide) +
          (lady ? 3.1 * ripple - 4 * division : 0.9 * ripple) * Math.min(1, r * 1.6)
        filled = T.MathUtils.smoothstep(path, 0, lady ? 27 + 26 * front : 15)
      }
      let R =
        floor === 0
          ? shell
          : T.MathUtils.lerp(
              floor,
              Math.max(shell, floor * (1 - 0.6 * T.MathUtils.smoothstep(yy, 192, 213))),
              filled,
            )
      // Clipped short, the hair runs out on the neck. Follow its surface, which rises
      // into the skull here, and stay a hair's breadth outside of it.
      if (!lady && i && back > 0 && yy < 112) {
        const nuchal = 73 + (bare ? 22 : 27) * T.MathUtils.smoothstep(yy, 5, 83)
        const lift = 2.2 * T.MathUtils.smoothstep(yy, 57, 84) - 0.6
        R = Math.max(R, 1 / Math.hypot(c / (nuchal + lift), s / (62 + lift)))
      }
      const azimuth = Math.hypot(root.x, root.z + 5)
      const xx = (R * root.x) / azimuth - 4 * side * v * T.MathUtils.smoothstep(yy, 176, 203)
      const rear = (R * (root.z + 5)) / azimuth - 5
      const tuck =
        T.MathUtils.smoothstep(back, 0.66, 0.985) *
        T.MathUtils.smoothstep(path, 0, 7.2) *
        (lady && !bare ? 1 : 0)
      const nape = -(73 + 33 * T.MathUtils.smoothstep(yy, 51, 92)) * back
      const zz = T.MathUtils.lerp(rear, Math.min(rear, nape), tuck)
      let f = q * 470 + 6.1 * Math.sin(7 * q + v * 6.5) + 2.78 * Math.sin(19 * q + v * 9)
      let x = xx,
        y = yy,
        shade = 0.764 + 0.121 * ripple - 0.29 * division,
        cover = clamp(path / (12.8 + back * 3.7 + (bare ? 9 * front : 0)))
      // At the nape it does not thin out to bare skin but to stubble.
      const stubble = lady ? 0 : 0.86 * T.MathUtils.smoothstep(back, 0.3, 0.62)
      if (cropped) {
        // Brilliantine and a side parting. On top the strands run across and
        // slightly back from the parting, at the sides down and behind the ear.
        const above = T.MathUtils.smoothstep(yy, 176, 203)
        const off = (xx - seam) * -side
        const drawn = T.MathUtils.smoothstep(zz, -84, 18) * above
        const groove = Math.exp(-((off / 2.3) ** 2)) * drawn
        const sweep =
          off > 0 ? Math.exp(-(((off - 19) / 21) ** 2)) : 0.32 * Math.exp(-(((off + 11) / 9) ** 2))
        y += (3.6 * sweep * (0.72 + 0.28 * front) - 1.3 * groove) * drawn
        x += side * -1.4 * sweep * drawn
        const across = 0.62 * zz + 0.86 * Math.abs(off) + 4.5 * Math.sin(off * 0.045 + spring)
        // From the crown it falls to the nape, combed back a little at the sides.
        const down = 92 * Math.abs(a) + 0.5 * (yy - 140) * (1 - 0.8 * T.MathUtils.smoothstep(back, 0.4, 1))
        f =
          7.2 *
            T.MathUtils.lerp(
              down,
              across,
              // The strands turn over a hand's breadth, not in one row.
              T.MathUtils.smoothstep(zz, -84, 18) * T.MathUtils.smoothstep(yy, 138, 214),
            ) +
          3 * Math.sin(yy * 0.09 + zz * 0.06)
        const clump = Math.sin(f * 0.08 + spring) * 0.6 + Math.sin(f * 0.039 + 1.7 * spring) * 0.4
        y += 0.95 * clump * above
        shade = 0.84 + 0.2 * clump + 0.1 * sweep * drawn - 0.3 * groove - 0.13 * (1 - above)
        // Scalp shows through along the parting and thins towards the edges.
        cover = Math.min(clamp(path / (13.5 + back * 30 + 8 * s ** 6)), 1 - 0.4 * groove)
      }
      // Clippers leave no line: from the collar up the hair grows longer over
      // three fingers' breadth, and the lower edge runs out unevenly.
      const ragged = 24 + 5.4 * Math.sin(a * 23 + spring) + 3.6 * Math.sin(a * 41 + 2 * spring)
      cover = Math.max(
        cover,
        stubble *
          T.MathUtils.smoothstep(path, 2, ragged + 6) *
          (cropped ? 0.42 + 0.58 * T.MathUtils.smoothstep(path, 16, 60) : 1),
      )
      // On fair and grey heads the same shadow would draw black stripes.
      shade = T.MathUtils.lerp(shade, 0.8, fair)
      const bald = lady
        ? 0
        : T.MathUtils.smoothstep(back, -0.02, 0.3) * (1 - T.MathUtils.smoothstep(path, 6, ragged + 22)) ** 1.3
      point(x, y, zz, f, v, shade, cover, under?.u || root.u, under?.v || root.v, bald)
      join(n, i, j)
    }
  // Sample the newly fitted surface for loose hairs. Their tips remain
  // tapered even in profile; no disconnected ribbons or straight fringe.
  const outward = new T.Vector3()
  function at(p: T.Vector3, j: number, row: number, offset: number) {
    const i = Math.floor(row)
    const col = Math.floor(j)
    const alpha = j - col
    p.set(0, 0, 0)
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        const k = 3 * ((i + a) * (n + 1) + ((col + n + b) % n))
        const f = (a ? row - i : 1 + i - row) * (b ? alpha : 1 - alpha) * 1000
        p.x += f * pos[k]
        p.y += f * pos[k + 1]
        p.z += f * pos[k + 2]
      }
    outward.set(p.x, p.y - 103, p.z + 6).normalize()
    p.addScaledVector(outward, offset)
  }
  // Round under the nape and fill the rolled chignon. Each strand is
  // anchored to a solid mass, including when seen from behind.
  const knot = bare ? { w: 47, h: 41, d: 36, y: 121, z: -112 } : { w: 57, h: 49, d: 43, y: 103, z: -113 }
  if (lady) {
    for (let i = 0; i <= 18; i++)
      for (let j = 0; j <= 42; j++) {
        const a = (pi * j) / 21,
          b = pi * (i / 18 - 0.5),
          r = Math.cos(b)
        point(
          knot.w * r * Math.sin(a),
          knot.y + knot.h * Math.sin(b),
          knot.z + knot.d * r * Math.cos(a),
          a * 252 + b * 32,
          b,
          0.59 + 0.11 * Math.sin(a * 13 + b),
        )
        join(42, i, j)
      }
  }
  // Only point samples are used. Each strand can overwrite the previous
  // control points without rebuilding a curve or caching its arc lengths.
  const strand = (length: number) => new T.CatmullRomCurve3(Array.from({ length }, () => new T.Vector3()))
  const center = new T.Vector3(),
    along = new T.Vector3(),
    up = new T.Vector3(),
    across = new T.Vector3(),
    pointAt = new T.Vector3()
  function lock(curve: T.CatmullRomCurve3, width: number, depth: number, light: number, steps = 11) {
    const shift = random() * 93
    const count = width < 1 ? 1 : width < 4 ? 2 : 4
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      curve.getPoint(t, center)
      curve.getTangent(t, along)
      up.set(center.x, center.y - 117, center.z + 12).normalize()
      across.crossVectors(along, up).normalize()
      up.crossVectors(across, along).normalize()
      const w = 0.016 + 0.984 * Math.sin(pi * t) ** (width > 4 ? 1.02 : 0.69)
      for (let j = 0; j <= count; j++) {
        const q = (j / count) * 2 - 1,
          h = 1 - 1.37 * q * q
        pointAt
          .copy(center)
          .addScaledVector(across, q * w * width)
          .addScaledVector(up, w * depth * h)
        point(
          pointAt.x,
          pointAt.y,
          pointAt.z,
          shift + q * width * 2.2 + 2.28 * Math.sin(t * 6.3 + 0.05 * shift),
          t,
          // A single hair has no shaded edge. It would read as an ink stroke.
          width < 0.2 ? light * 1.15 : light * (0.74 + 0.26 * h) * (0.56 + 0.44 * w),
        )
        join(count, i, j)
      }
    }
  }

  // Single hairs along a short, brushed front would only flicker.
  const fringe = strand(6)
  for (let i = 0; i < (cropped ? 46 : bare ? 120 : 202); i++) {
    const j = i < 166 ? n * 0.25 + random() * n * 0.5 : random() * n
    const a = (2 * pi * j) / n - pi
    const turn = Math.abs(a) < 1.11 ? Math.tanh((a - part) * 4.5) : Math.sign(a)
    const span = 3.7 + random() * 3.9
    const wave = turn * (1.91 + random() * 4.1)
    const y = 0.38 + random() * 2.51
    const rise = 0.72 + random() * 1.26
    const shift = 0.93 + random() * 1.45
    for (let k = 0; k < fringe.points.length; k++) {
      const t = k / 5
      at(fringe.points[k], j + wave * t, y + span * t * t, Math.sin(t * pi) * rise - 1.11 * (1 - t) ** 4)
      fringe.points[k].y -= shift * (1 - t) ** 3
    }
    lock(fringe, 0.072 + random() * 0.087, 0.104, 0.69 + random() * 0.37, 6)
  }
  // Smaller raised waves lie directly on the combed head underneath.
  // A restrained amount of lift avoids a stack of disconnected sections.
  const ridge = strand(8)
  for (let j = 0; j < (lady ? 37 : bare ? 26 : 18); j++) {
    const a = (random() - 0.5) * 2.65
    const col = n * (0.5 + a / (2 * pi))
    const y = 2.5 + random() * 5.81
    const length = 5.9 + random() * 4.38
    const turn = Math.tanh((a - part) * 4.6)
    const rise = (lady ? 1.98 : 1.25) * (0.76 + random() * 0.52)
    const sweep = (5.74 + random() * 4.7) * turn
    for (let k = 0; k <= 7; k++) {
      const t = k / 7
      const v = y + length * t
      at(ridge.points[k], col + sweep * (t + 0.13 * Math.sin(t * 5.7)), v, rise * Math.sin(t * pi) - 1.54)
    }
    lock(ridge, 0.19 + random() * 0.28, 0.141, 0.64 + random() * 0.34, 12)
  }
  if (lady) {
    const roll = strand(12),
      bun = strand(9)
    for (const s of sides) {
      for (let j = 0; j < 35; j++) {
        const h = j * 0.18 + random() * 0.65
        const start = 0.89 + random() * 0.26
        const rise = 1.08 + 0.82 * random()
        for (let k = 0; k <= 11; k++) {
          const t = k / 11
          const angle = start + t * 1.45
          const row = 3.98 + h + 2.95 * t - 0.88 * Math.sin(7 * t)
          at(roll.points[k], n * (0.5 + (s * angle) / (2 * pi)), row, rise * Math.sin(t * pi) - 1.15)
        }
        lock(roll, 0.16 + 0.26 * random(), 0.162, 0.62 + 0.37 * random(), 17)
      }
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5
        for (let k = 0; k <= 8; k++) {
          const t = k / 8,
            b = a + t * 1.36
          bun.points[k].set(
            s * (knot.w - 1 - 0.7 * knot.w * t) * Math.sin(b),
            knot.y + (knot.h + 2 - 0.69 * knot.h * t) * Math.cos(b),
            knot.z + 4 - 1.12 * knot.d * Math.sin(t * 2.23),
          )
        }
        lock(bun, 13.4, 6, 0.71 + random() * 0.21)
      }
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
  hair.receiveShadow = true
  // The head below casts the same shadow. A short cut would only stipple it.
  hair.castShadow = !cropped
  return hair
}
