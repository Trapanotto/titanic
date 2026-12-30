import * as T from 'three'
import { takeAsset, deltaHead, portraitBytes } from './assets.ts'
import { transformHead } from './headDelta.ts'
import { cast, type Member } from './cast.ts'
import { expression } from './expression.ts'
import { headwear } from './portrait.ts'

// Heads with a real skull beneath the portrait: MakeHuman's anatomy (CC0), bent
// in Blender until its features lie under those of our six portraits, with one
// skin for face, ears and neck and strands of hair. All heads share one layout
// of the skin, so that two sitters can lend one person their complexion.
// See tools/heads. Without the files, as in the model tests, the older heads
// of portrait.ts and profile.ts stand in.
type Layout = {
  count: number
  indices: number
  lo: [number, number, number]
  span: number
  uvlo: [number, number]
  uvspan: number
  p: number
  n: number
  uv: number
  i: number
  t?: number
  at?: [number, number, number]
  light?: [number, number]
  morph?: Record<string, number>
}
const pieces = ['skin', 'far', 'hair', 'beard', 'lashes', 'eyeL', 'eyeR'] as const
type Name = (typeof pieces)[number]
// `broad`: how much of the index belongs to the broad strands.
type Part = { g: T.BufferGeometry; at?: T.Vector3; moods: string[]; broad?: number }
type Parts = Partial<Record<Name, Part>>
const heads = new Map<number, Parts>(),
  maps: T.Texture[] = [],
  reliefs: T.Texture[] = []
let strands: T.Texture, eyeball: T.Texture
// The seventh head is a child's. It has the skin of the second sitter.
const kid = 6,
  headOf = (m: Member) => (m.child ? kid : m.face),
  skinOf = (m: Member) => (m.child ? 1 : m.face)

// Where the head hangs on the neck of our tailored figures, and how large it is.
const pivot = new T.Vector3(0, 1.504, 0.063)
const size = [1.06, 1.03, 1.06, 1.06, 1.06, 1.085, 1.04]

async function image(name: string, colour: boolean, batch: AbortSignal) {
  const t = new T.Texture(
    await createImageBitmap(await takeAsset(`heads/${name}.webp` as Parameters<typeof takeAsset>[0], batch), {
      imageOrientation: 'flipY',
      colorSpaceConversion: 'none',
    }),
  )
  t.flipY = false
  if (colour) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}
async function carve(face: number, light: boolean, batch: AbortSignal) {
  const path = `heads/${light ? 'light' : 'head'}${face}.bin` as Parameters<typeof takeAsset>[0]
  const packed = await takeAsset(path, batch)
  const file = await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if (batch.aborted) throw batch.reason
  const long = new DataView(file).getUint32(0, true)
  const layout = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))) as {
    parts: Record<Name, Layout>
  }
  const from = 4 + long,
    parts: Parts = {}
  if (deltaHead(path)) transformHead(file, from, layout.parts, false)
  for (const name of pieces) {
    const l = layout.parts[name]
    if (!l) continue
    // The broad strands come first. A weak machine makes do with them.
    const [count, indices] = light && l.light ? l.light : [l.count, l.indices]
    const g = new T.BufferGeometry()
    const whole = new Uint16Array(file, from + l.p, count * 3),
      position = new Float32Array(count * 3)
    for (let i = 0; i < position.length; i++) position[i] = l.lo[i % 3] + (whole[i] / 65535) * l.span
    const flat = new Uint16Array(file, from + l.uv, count * 2),
      uv = new Float32Array(count * 2)
    for (let i = 0; i < uv.length; i++) uv[i] = l.uvlo[i % 2] + (flat[i] / 65535) * l.uvspan
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    // Keep only the packed attributes that Three uses directly. Even one
    // view into the file would retain all the converted positions and poses.
    const normals = new Int8Array(file, from + l.n, count * 4).slice()
    g.setAttribute('normal', new T.BufferAttribute(normals, 4, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setIndex(new T.BufferAttribute(new Uint16Array(file, from + l.i, indices).slice(), 1))
    if (l.t !== undefined) {
      const strand = new Int8Array(file, from + l.t, count * 4).slice()
      g.setAttribute('strand', new T.BufferAttribute(strand, 4, true))
    }
    if (l.morph) {
      g.morphTargetsRelative = true
      g.morphAttributes.position = Object.values(l.morph).map((at) => {
        const small = new Int16Array(file, from + at, count * 3),
          delta = new Float32Array(count * 3)
        for (let i = 0; i < delta.length; i++) delta[i] = (small[i] / 32767) * 0.06 * size[face]
        return new T.BufferAttribute(delta, 3)
      })
    }
    parts[name] = {
      g,
      at: l.at && new T.Vector3(...l.at),
      moods: Object.keys(l.morph ?? {}),
      broad: l.light?.[1],
    }
  }
  return parts
}
let sparse = false
// Detailed heads are optional. Once the mandatory pictures are ready, give
// them two more seconds after each completed file. A broken connection to one
// portrait should not keep the whole ship waiting through every network retry.
export async function likenesses(light = false, required: Promise<unknown> = Promise.resolve()) {
  const batch = new AbortController()
  const models = new Map<number, Parts>()
  const textures = new Map<string, T.Texture>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let finish!: () => void
  const stalled = new Promise<void>((resolve) => (finish = resolve))
  const extend = () => {
    clearTimeout(timer)
    // A large model can still be streaming while all four transfers are
    // occupied. Allow one extra interval only if new bytes have arrived.
    const before = portraitBytes()
    timer = setTimeout(() => {
      if (portraitBytes() > before) timer = setTimeout(finish, 2000)
      else finish()
    }, 2000)
  }
  const collect = async <T>(work: Promise<T>, keep: (value: T) => void) => {
    try {
      keep(await work)
    } catch {
      // Only people needing this file will use their simpler portrait.
    }
    if (timer !== undefined) extend()
  }
  const load = (name: string, colour = false) =>
    collect(image(name, colour, batch.signal), (t) => textures.set(name, t))
  const each = [0, 1, 2, 3, 4, 5]
  const model = (i: number) => collect(carve(i, light, batch.signal), (parts) => models.set(i, parts))
  const ready = Promise.all([
    load('strands'),
    load('eye', true),
    ...(light ? [] : [load('lashes')]),
    // Finish usable sets progressively rather than queuing every mesh last.
    ...each.flatMap((i) => [load('skin' + i, true), load('relief' + i), model(i)]),
    model(kid),
  ])
  try {
    await required
    extend()
    await Promise.race([ready, stalled])
  } finally {
    clearTimeout(timer)
    timer = undefined
    // No later file can enter the snapshot. Stop transfers and queued retries
    // before room art and footsteps start using the connection.
    batch.abort()
  }

  // Publish one snapshot. Late arrivals must not change a character between
  // near and distant views, which cache geometry and materials independently.
  heads.clear()
  if (!textures.has('strands') || !textures.has('eye')) return
  sparse = light
  strands = textures.get('strands')!
  eyeball = textures.get('eye')!
  lash.alphaMap = textures.get('lashes') ?? null
  maps.length = reliefs.length = 0
  for (const i of each) {
    const skin = textures.get('skin' + i)
    const relief = textures.get('relief' + i)
    if (skin) maps[i] = skin
    if (relief) reliefs[i] = relief
  }
  for (const [face, parts] of models) {
    const skin = face === kid ? 1 : face
    if (maps[skin] && reliefs[skin]) heads.set(face, parts)
  }
}
export const hasLikeness = (identity: number) => heads.has(headOf(cast[identity]))

const step = T.MathUtils.smoothstep
// The same skull for several people: jaw, brow, nose, eyes and chin differ.
function shape(m: Member, identity: number, face: number) {
  const worker = m.coat === 4,
    wide = worker ? 0.06 : 0.05,
    deep = worker ? 0.069 : 0.06
  const cheekbone = Math.sin(identity * 8.624 + 0.94),
    long = Math.cos(identity * 2.13 + 0.29),
    tip = Math.sin(identity * 3.717 + 1.5)
  const own = (v: number | undefined) => (m.child ? 0 : (v ?? 1) - 1)
  const jaw = own(m.jaw) - (m.coat === 1 || m.child ? 0 : 0.03),
    brow = own(m.brow),
    nose = own(m.nose),
    eyes = own(m.eyes),
    chin = own(m.chin)
  return (p: T.Vector3) => {
    // The throat narrows to fit the stiff collar or the open shirt.
    if (p.y < 1.565) {
      const nape = step(-p.z, -0.03, 0.01),
        back = 1 - (worker ? 0.25 : 0.2) * nape
      const r = Math.hypot(p.x / (wide * back), (p.z - 0.03) / (deep * back))
      if (r > 1) {
        const low =
          (1 - step(p.y, 1.505 + 0.017 * nape, 1.55 + 0.015 * nape)) *
          Math.max(step(-p.z, -0.095, -0.055), 1 - step(p.y, 1.505, 1.532))
        const s = 1 + (1 / r - 1) * low
        p.x *= s
        p.z = 0.03 + (p.z - 0.03) * s
      }
    }
    const { x, y, z } = p,
      f = (at: number, width: number) => Math.exp(-(((y - at) / width) ** 2)),
      front = step(z, 0.02, 0.1),
      a = Math.abs(x)
    const low = f(1.54, 0.032) * step(z, -0.03, 0.05),
      middle = f(1.594, 0.021) * Math.exp(-((x / 0.017) ** 2)) * front,
      cheek = f(1.6, 0.024) * Math.exp(-(((a - 0.045) / 0.024) ** 2)) * front
    p.x *=
      1 +
      low * jaw +
      f(1.675, 0.045) * brow * 0.8 +
      f(1.634, 0.02) * eyes * 0.5 * front +
      cheek * cheekbone * 0.02 +
      middle * tip * 0.07
    p.y -= (1 - step(y, 1.52, 1.585)) * step(y, 1.44, 1.5) * front * (0.0035 * long + 0.02 * chin)
    p.z += 0.02 * middle * nose + 0.024 * f(1.522, 0.018) * front * chin + 0.0022 * cheek * cheekbone
    p.sub(pivot).multiplyScalar(size[face])
  }
}
const people = new Map<number, Parts>()
function likenessOf(identity: number) {
  let own = people.get(identity)
  if (own) return own
  people.set(identity, (own = {}))
  const m = cast[identity],
    face = headOf(m),
    bend = shape(m, identity, face),
    fit = fitOf(m),
    v = new T.Vector3()
  for (const [name, part] of Object.entries(heads.get(face)!) as [Name, Part][]) {
    if (part.at) {
      // The ball itself keeps its form and moves with the lids.
      const at = part.at.clone(),
        g = part.g.clone().scale(size[face], size[face], size[face])
      bend(at)
      // Figures sewn together lose the place on the ball. It is kept beside.
      g.setAttribute('ball', g.attributes.position.clone())
      own[name] = { ...part, g, at }
      continue
    }
    const g = new T.BufferGeometry(),
      from = part.g.attributes.position,
      to = new Float32Array(from.count * 3),
      hatted = m.hat !== 'bare' && (name === 'skin' || name === 'far')
    for (let i = 0; i < from.count; i++) {
      bend(v.fromBufferAttribute(from, i))
      if (hatted) {
        // Under the hat the skull gives way, so that no brow comes through the cloth.
        const s = 1 - 0.17 * step(v.y - brimAt(fit, v.z), -0.022, -0.006)
        v.x *= s
        v.z = (v.z + 0.01) * s - 0.01
      }
      v.toArray(to, i * 3)
    }
    for (const [key, a] of Object.entries(part.g.attributes)) g.setAttribute(key, a)
    g.setAttribute('position', new T.BufferAttribute(to, 3))
    let { broad } = part
    g.setIndex(part.g.index)
    if (name === 'hair' && m.hat !== 'bare') {
      const [index, rest] = tucked(part.g.index!, to, fit, broad!)
      g.setIndex(index)
      broad = rest
    }
    g.morphTargetsRelative = part.g.morphTargetsRelative
    if (part.g.morphAttributes.position) g.morphAttributes.position = part.g.morphAttributes.position
    if (name === 'skin') hold(g)
    own[name] = { ...part, g, broad }
  }
  return own
}
// A cap is worn lower in front, by `drop`.
const brimAt = (fit: Fit, z: number) => fit.line - (Math.sin(fit.tilt) + (fit.drop ?? 0)) * z
// What the hat covers is left out. It would only show through the crown.
function tucked(index: T.BufferAttribute, p: Float32Array, fit: Fit, broad: number) {
  let rest = 0
  const kept: number[] = [],
    under = (i: number) => p[i * 3 + 1] > brimAt(fit, p[i * 3 + 2])
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k))
    if (!(under(a) || under(b) || under(c))) kept.push(a, b, c)
    if (i < broad) rest = kept.length
  }
  return [new T.BufferAttribute(new Uint16Array(kept), 1), rest] as const
}
// The throat stays with the collar, the skull goes with the head.
function hold(g: T.BufferGeometry) {
  const p = g.attributes.position,
    weight = new Float32Array(p.count * 4),
    bone = new Uint8Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const nape = step(p.getY(i) + 0.45 * p.getZ(i), -0.055, 0.035)
    weight[i * 4] = 1 - nape
    weight[i * 4 + 1] = nape
    bone[i * 4 + 1] = 1
  }
  g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
  g.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
}

const once = <V>(make: (identity: number) => V) => {
  const made = new Map<number, V>()
  return (identity: number) => {
    if (!made.has(identity)) made.set(identity, make(identity))
    return made.get(identity)!
  }
}
const dye = (colour: number) => new T.Color(colour).lerp(new T.Color(0x6b5238), 0.25)
const whiskered = (face: number) => face === 0 || face === 3 || face === 5
// Each way of drawing keeps a material of its own: with expression, from afar,
// with a beard. Three.js would look up the program anew at every change.
const skin = once((identity) => complexion(identity)),
  distantSkin = once((identity) => complexion(identity))
function complexion(identity: number) {
  const member = cast[identity],
    face = skinOf(member),
    donor = member.child ? face : (member.donor ?? face)
  const m = new T.MeshStandardMaterial({
    map: maps[face],
    bumpMap: reliefs[face],
    side: T.DoubleSide,
    bumpScale: member.child ? 0.35 : member.coat === 1 ? 0.6 : 0.9,
    roughness: 0.56,
  })
  // No two people blush alike.
  const warm = 0.03 * Math.sin(identity * 5.31)
  const undertone = new T.Color(member.complexion ?? 0xffffff)
    .lerp(new T.Color(0xffffff), 0.6)
    .multiply(new T.Color(1 + warm, 1, 1 - warm * 1.4))
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      undertone: { value: undertone },
      hairTone: { value: dye(member.hair).multiplyScalar(0.5) },
      donor: { value: maps[donor] ?? maps[face] },
      // Nobody lends a beard to the clean-shaven, or a bare chin to a beard.
      lent: {
        value: new T.Vector2((member.blend ?? 0) * 1.1, whiskered(donor) === whiskered(face) ? 1 : 0),
      },
    })
    shader.vertexShader =
      'attribute vec4 strand; varying float vOpen;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen=strand.w*1.6;')
    // Folds, nostrils, the rims of the lids and the line between the lips lie
    // in shade. What light gets there has passed through skin and is red.
    shader.fragmentShader =
      'varying float vOpen; uniform vec3 undertone, hairTone; uniform sampler2D donor; uniform vec2 lent;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(donor,vMapUv).rgb,lent.x*max(lent.y,1.-smoothstep(.64,.69,vMapUv.x)));
      diffuseColor.rgb*=undertone;
      float open=smoothstep(.12,.92,vOpen);
      float grown=texture2D(bumpMap,vMapUv).g;
      diffuseColor.rgb=mix(diffuseColor.rgb,hairTone,.88*smoothstep(.04,.9,grown));
      diffuseColor.rgb*=mix(vec3(.30,.17,.14),vec3(1.),open);
      // Through a gap one looks into the dark, not out at the back of the head.
      if(!gl_FrontFacing)diffuseColor.rgb=vec3(.03,.009,.007);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(.9,roughnessFactor,open);',
        )
        .replace(
          '#include <opaque_fragment>',
          `
      // Light that has travelled through the skin leaves it red: at the edge
      // of the shadow and where the surface turns away.
      vec3 through=reflectedLight.indirectDiffuse;
      float grazing=1.-smoothstep(0.,.46,max(0.,normal.z));
      float shadow=1.-smoothstep(.018,.33,dot(reflectedLight.directDiffuse,vec3(.3,.6,.1)));
      outgoingLight+=through*shadow*(.12+.22*grazing)*vec3(.92,.43,.31);
      outgoingLight+=through*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.)*vec3(.3,.17,.11);
      #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'likeness'
  return m
}
const irises = [0x8fa08c, 0x7a4a26, 0x6b4528, 0x7d7355, 0x8aa3b4, 0x8ea6b8]
const eye = once((identity) => {
  const member = cast[identity]
  const m = new T.MeshStandardMaterial({ roughness: 0.09, color: 0xcac2ba, map: eyeball })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.iris = {
      value: new T.Color(member.iris ?? irises[member.child ? 2 : member.face])
        .lerp(new T.Color(0x8a8378), 0.22)
        .multiplyScalar(2.1),
    }
    shader.vertexShader =
      'attribute vec3 ball; varying vec3 vBall;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall=ball;')
    // The lids shade the upper part of the ball.
    shader.fragmentShader =
      'varying vec3 vBall; uniform vec3 iris;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      // Both irises of the picture, by their centres.
      float ring=1.-smoothstep(.106,.121,min(distance(vMapUv,vec2(.294,.298)),distance(vMapUv,vec2(.706,.703))));
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.5,1.36,1.2),dot(diffuseColor.rgb,vec3(.33))*iris,ring*step(0.,vBall.z));
      float lid=smoothstep(-.0045,.0052,vBall.y);
      float corner=smoothstep(.006,.0125,abs(vBall.x));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.40,.37),lid*.8)*mix(vec3(1.),vec3(.62,.44,.39),corner);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `// The bright sky in the moist eye. Without it a gaze looks lifeless.
      vec3 mirrored=reflect(-normalize(vViewPosition),normal);
      float glint=smoothstep(.95,.982,dot(mirrored,normalize(vec3(-.32,.42,.85))));
      outgoingLight+=glint*(reflectedLight.indirectDiffuse*4.+.03);
      #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'likeness-eye'
  return m
})
const dyes = new Map<string, T.MeshStandardMaterial>()
function hair(colour: number, moving = false) {
  const kind = `${colour}/${moving}`
  let m = dyes.get(kind)
  if (m) return m
  dyes.set(
    kind,
    (m = new T.MeshStandardMaterial({
      color: dye(colour).multiplyScalar(1.45),
      alphaMap: strands,
      alphaTest: 0.36,
      roughness: 0.6,
      side: T.DoubleSide,
    })),
  )
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 strand; varying vec4 vStrand;\n' +
      shader.vertexShader.replace(
        '#include <skinnormal_vertex>',
        `#include <skinnormal_vertex>
        vec3 lie=strand.xyz;
        #ifdef USE_SKINNING
        lie=mat3(skinMatrix)*lie;
        #endif
        vStrand=vec4(normalMatrix*lie,strand.w*1.6);`,
      )
    shader.fragmentShader =
      'varying vec4 vStrand;\n' +
      shader.fragmentShader
        // Colour in red, coverage in green.
        .replace(
          '#include <alphamap_fragment>',
          `vec4 tuft=texture2D(alphaMap,vAlphaMapUv);
          diffuseColor.a*=tuft.g;
          diffuseColor.rgb*=vStrand.w*(.28+.92*tuft.r);`,
        )
        // A hair is a thin cylinder: it shines along a line across its length.
        .replace(
          '#include <normal_fragment_maps>',
          `
          vec3 along=normalize(vStrand.xyz+1e-5), toEye=normalize(vViewPosition);
          vec3 round=normalize(toEye-along*dot(toEye,along)+1e-4);
          normal=normalize(mix(normalize(vNormal),round,.5));`,
        )
        // Much of the shine passes through and comes back in the colour of the hair.
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          material.specularColor*=.25+.5*min(vec3(1.),diffuseColor.rgb*2.);`,
        )
  }
  m.customProgramCacheKey = () => 'likeness-hair'
  return m
}
const lash = new T.MeshStandardMaterial({
  color: 0x3a281c,
  roughness: 0.7,
  alphaTest: 0.55,
  side: T.DoubleSide,
})

// Hats were cut for the older heads. Position, tilt and scale on the new ones.
// Hair ends at the line where the brim begins.
type Fit = {
  at: [number, number, number]
  tilt: number
  scale: [number, number, number]
  line: number
  drop?: number
}
const fitOf = (m: Member) =>
  fits[m.child ? 'child' : m.coat === 1 ? 'lady' : m.hat === 'flat' ? 'cap' : 'man']
const fits: Record<'man' | 'cap' | 'lady' | 'child', Fit> = {
  // A man's hat comes down to the brow and takes in the hair at the back.
  man: { at: [0, 0.004, -0.012], tilt: -0.05, scale: [0.93, 0.98, 0.99], line: 0.186 },
  cap: { at: [0, 0.002, -0.012], tilt: -0.05, scale: [0.97, 0.98, 1], line: 0.178, drop: 0.15 },
  lady: { at: [0, -0.014, -0.004], tilt: -0.03, scale: [0.94, 1, 0.97], line: 0.178 },
  child: { at: [0, 0.004, -0.012], tilt: -0.05, scale: [0.95, 0.98, 0.99], line: 0.178, drop: 0.15 },
}
// From across a room: no expression, the broad strands only, all of it one with the head.
const thinned = once((identity) => {
  const parts = likenessOf(identity),
    list: { g: T.BufferGeometry; hair: boolean }[] = [{ g: parts.far!.g, hair: false }]
  for (const part of [parts.hair, parts.beard]) {
    if (!part) continue
    const g = new T.BufferGeometry(),
      index = part.g.index!,
      count = part.broad ?? index.count
    for (const [key, a] of Object.entries(part.g.attributes)) g.setAttribute(key, a)
    g.setIndex(new T.BufferAttribute(index.array.slice(0, sparse ? Math.round(count / 6) * 3 : count), 1))
    list.push({ g: compact(g), hair: true })
  }
  return list
})
// Only the points that are still in use.
function compact(g: T.BufferGeometry) {
  const from = g.index!,
    to = new Map<number, number>(),
    index = new Uint16Array(from.count)
  for (let i = 0; i < from.count; i++) {
    const v = from.getX(i)
    if (!to.has(v)) to.set(v, to.size)
    index[i] = to.get(v)!
  }
  const small = new T.BufferGeometry()
  for (const [key, a] of Object.entries(g.attributes) as [string, T.BufferAttribute][]) {
    const Kind = a.array.constructor as Float32ArrayConstructor,
      array = new Kind(to.size * a.itemSize)
    for (const [old, now] of to)
      for (let c = 0; c < a.itemSize; c++) array[now * a.itemSize + c] = a.array[old * a.itemSize + c]
    small.setAttribute(key, new T.BufferAttribute(array, a.itemSize, a.normalized))
  }
  return small.setIndex(new T.BufferAttribute(index, 1))
}
function dressed(member: Member, identity: number) {
  // Her pearls hang from the lobes of these ears.
  const worn = headwear(identity, [0.0755, 0.081, -0.005]),
    fit = fitOf(member)
  worn.position.set(...fit.at)
  worn.rotation.x = fit.tilt
  worn.scale.set(...fit.scale)
  return worn
}
export function distantLikeness(head: T.Group, identity: number) {
  const member = cast[identity]
  for (const { g, hair: strand } of thinned(identity)) {
    const m = new T.Mesh(g, strand ? hair(member.hair) : distantSkin(identity))
    m.castShadow = !strand
    m.receiveShadow = true
    head.add(m)
  }
  for (const { g, at } of [likenessOf(identity).eyeL!, likenessOf(identity).eyeR!]) {
    const ball = new T.Mesh(g, eye(identity))
    ball.position.copy(at!)
    head.add(ball)
  }
  head.add(dressed(member, identity))
  return () => {}
}
export function likeness(base: T.Group, head: T.Group, identity: number) {
  const member = cast[identity],
    parts = likenessOf(identity)
  const face = new T.SkinnedMesh(parts.skin!.g, skin(identity))
  face.name = 'Likeness'
  // Bound in the frame of the head, as it stands at rest.
  const body = new T.Bone(),
    skull = new T.Bone()
  body.position.copy(head.position)
  base.add(body)
  head.add(skull, face)
  face.updateMatrixWorld(true)
  head.updateWorldMatrix(true, true)
  body.scale.copy(head.scale)
  body.updateWorldMatrix(true, true)
  face.bind(new T.Skeleton([body, skull]))
  face.boundingSphere = new T.Sphere(new T.Vector3(), 0.4)
  face.castShadow = true
  const locks = new T.Mesh(parts.hair!.g, hair(member.hair, !!parts.beard)),
    moving: { m: T.Mesh; moods: string[] }[] = [{ m: face, moods: parts.skin!.moods }]
  head.add(locks, dressed(member, identity))
  const eyes = [parts.eyeL!, parts.eyeR!].map(({ g, at }) => {
    const ball = new T.Mesh(g, eye(identity))
    ball.position.copy(at!)
    head.add(ball)
    return ball
  })
  if (parts.beard)
    moving.push({ m: new T.Mesh(parts.beard.g, hair(member.hair, true)), moods: parts.beard.moods })
  if (lash.alphaMap) moving.push({ m: new T.Mesh(parts.lashes!.g, lash), moods: parts.lashes!.moods })
  for (const { m } of moving) if (m !== face) head.add(m)
  for (const m of [locks, ...eyes, ...moving.map(({ m }) => m)]) m.receiveShadow = true
  const state = { morphTargetInfluences: [0, 0, 0, 0, 0, 0] },
    act = expression(state as unknown as T.Mesh, member.face, identity),
    mood: Record<string, number> = {}
  return (...given: Parameters<typeof act>) => {
    act(...given)
    const [close, smile, brow, x, y, speak] = state.morphTargetInfluences
    mood.blink = Math.max(0, close)
    mood.smile = 0.62 * smile
    mood.open = 0.3 * speak
    mood.brow = 0.7 * brow
    for (const { m, moods } of moving)
      for (let i = 0; i < moods.length; i++) m.morphTargetInfluences![i] = mood[moods[i]]
    for (const ball of eyes) ball.rotation.set(-0.34 * y, 0.46 * x, 0, 'YXZ')
  }
}
