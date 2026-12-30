import type {Period} from './routines.ts'
import * as T from 'three'
import { lamp } from './lampList.ts'
import { takeAsset, picture } from './assets.ts'
import { thinnable } from './thinning.ts'
import { windowShader } from './waterView.ts'
import { boiserie } from './boiserie.ts'
import { surface } from './surface.ts'
import { castSolid } from './stableShadow.ts'

export const V = T.Vector3,
  pi = Math.PI,
  half = pi / 2
export type XYZ = [number, number, number]
export const sides = [-1, 1]
export { rng, clamp } from './scalars.ts'
const shapes = new Map<string, T.BufferGeometry>()
function shape(key: string, build: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, build())
  return shapes.get(key)!
}
export const cube = shape('cube', () => new T.BoxGeometry())
const globe = shape('ball', () => new T.SphereGeometry(1, 16, 10))
const bead = shape('bead', () => new T.SphereGeometry(1, 9, 6))
const up = new V(0, 1, 0)
export const brass = 0xbb8441,
  dark = 0x202327,
  linen = 0xf9ead3,
  coal = 0x11181f,
  cream = 0xf2ead9,
  red = 0x782a34
export type Finish = number | string | T.Material
// Opal glass around a filament: brightest where one looks straight into the
// bowl, amber towards the rim. A single flat colour burnt out to a white disc.
export const light = new T.MeshBasicMaterial({ color: new T.Color(4, 2.35, 1.04) })
light.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 bowl; varying vec3 toBowl;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec3 bowlNormal=normal;
      #ifdef USE_INSTANCING
      mat3 bowlTurn=mat3(instanceMatrix);
      bowlNormal=bowlTurn*(bowlNormal/vec3(dot(bowlTurn[0],bowlTurn[0]),dot(bowlTurn[1],bowlTurn[1]),dot(bowlTurn[2],bowlTurn[2])));
      #endif
      bowl=normalMatrix*bowlNormal;
      toBowl=-mvPosition.xyz;`,
    )
  shader.fragmentShader =
    'varying vec3 bowl; varying vec3 toBowl;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float across=clamp(dot(normalize(bowl),normalize(toBowl)),0.,1.);
      // Far away only the average counts, and that stays as it was.
      float near=1.-smoothstep(9.,30.,length(toBowl));
      outgoingLight*=mix(vec3(1.),mix(vec3(.2,.15,.09),vec3(.62,.7,.86),across*across),near);
      #include <opaque_fragment>`,
    )
}
light.customProgramCacheKey = () => 'opal'
// Lanterns in the lifeboats burn on after the ship's dynamos fail.
export const lantern = light.clone()
lantern.onBeforeCompile = light.onBeforeCompile
lantern.customProgramCacheKey = light.customProgramCacheKey
export const ports = new T.MeshStandardMaterial({ color: 0x2b404b, roughness: 0.21, metalness: 0.3 })
export const dayglass = new T.ShaderMaterial({
  uniforms: {
    marine: { value: null as T.Texture | null },
    solar: { value: new V(84, 34, 48).normalize() },
    night: { value: 0 },
    t: { value: 0 },
    haze: { value: 0 },
    twilight: { value: 0 },
    heightOffset: { value: 0 },
    normalSampler: { value: null as T.Texture | null },
  },
  vertexShader: `varying vec3 ray;
 void main(){
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   ray=world.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  fragmentShader: windowShader,
})
const mats = new Map<string, T.Material>()
export const costumes = [new T.Texture(), new T.Texture(), new T.Texture(), new T.Texture()]
// Keep the original material numbers even for unused cells in a sheet.
export const tiles: (T.CanvasTexture | undefined)[] = []
// The officer's jacket was painted with a captain's four gold rows. On watch the
// lace was black and the officers of the watch had one row: lay plain cloth from
// higher up the sleeve over each cuff and draw a single dark band on it.
function watchCoat(img: ImageBitmap | HTMLImageElement) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!
  c.width = img.width
  c.height = img.height
  g.drawImage(img, 0, 0)
  const u = img.width / 1536
  for (const [from, to, w] of [
    [30, 0, 104],
    [412, 432, 80],
  ]) {
    g.drawImage(img, from * u, 798 * u, 78 * u, 100 * u, to * u, 902 * u, w * u, 122 * u)
    g.fillStyle = '#07080c'
    g.fillRect(to * u, 962 * u, w * u, 13 * u)
  }
  return c
}
function cutTile(img: ImageBitmap | HTMLImageElement, n: number, i: number) {
  const size = img.width / n
  const c = document.createElement('canvas')
  // Whole blocks of four pixels, see squeeze.ts.
  c.width = c.height = Math.floor((size - 4) / 4) * 4
  c.getContext('2d')!.drawImage(
    img,
    (i % n) * size + 2,
    Math.floor(i / n) * size + 2,
    size - 4,
    size - 4,
    0,
    0,
    c.width,
    c.height,
  )
  return c
}
export async function materials(compact = false) {
  const atlases = ['coats', 'atelier', 'yard', 'trims', 'cabinet'] as const
  const file = (name: (typeof atlases)[number] | 'cast' | 'backs' | 'portraits') =>
    compact ? (`mobile/${name}.webp` as const) : (`${name}.webp` as const)
  // Download in parallel. Only the three textures used directly by WebGL
  // retain their source image. Close each temporary atlas after copying it.
  const bitmaps = typeof location !== 'undefined' && typeof createImageBitmap === 'function'
  let coat: HTMLCanvasElement | undefined
  // Fetches overlap, but only one atlas is expanded at a time. Publish in
  // material order even when the smaller files finish first.
  const sheets = atlases.map(() => [] as T.CanvasTexture[])
  let decoding = Promise.resolve()
  const jobs = atlases.map(async (name, index) => {
    const src = file(name)
    const blob = bitmaps ? await takeAsset(src) : undefined
    decoding = decoding.then(async () => {
      const img = blob ? await createImageBitmap(blob).catch(() => picture(src, blob)) : await picture(src)
      try {
        if (name === 'coats') {
          coat = watchCoat(img)
          return
        }
        const n = name === 'atelier' ? 4 : name === 'trims' ? 2 : 3
        for (let i = 0; i < n * n; i++) {
          // Material 3 is procedural boiserie. The ship has no finishes
          // using 17 (yard cell 1) or 27 (trims cell 2).
          if ((name === 'atelier' && i === 3) || (name === 'yard' && i === 1) || (name === 'trims' && i === 2))
            continue
          const c = cutTile(img, n, i)
          const t = new T.CanvasTexture(c)
          t.colorSpace = T.SRGBColorSpace
          t.wrapS = t.wrapT = T.RepeatWrapping
          t.anisotropy = 8
          sheets[index][i] = t
        }
      } finally {
        if ('close' in img) img.close()
        else img.removeAttribute?.('src')
      }
    })
    await decoding
  })
  const [front, back, portraits] = await Promise.all([
    picture(file('cast')),
    picture(file('backs')),
    picture(file('portraits')),
    Promise.all(jobs),
  ])
  for (const sheet of sheets) tiles.push(...sheet)
  for (const [i, img] of [front, back, portraits, coat!].entries()) {
    const t = costumes[i]
    t.image = img
    t.anisotropy = 8
    t.colorSpace = T.SRGBColorSpace
    t.needsUpdate = true
  }
}
// Keep the texture objects used by uniforms, including each repeat variant.
// WebGL's immutable storage cannot be resized. Detach the old source from
// every variant before attaching a single, larger shared source.
function replacePicture(base: T.Texture, image: HTMLCanvasElement | HTMLImageElement) {
  const variants = new Set([base])
  for (const material of mats.values()) {
    const map = (material as T.MeshStandardMaterial).map
    if (map?.source === base.source) variants.add(map)
  }
  const source = new T.Source(image)
  for (const texture of variants) {
    texture.dispose()
    texture.source = source
    texture.needsUpdate = true
  }
}

// A turn is granted only after a real walking frame. Keep at most one
// decoded atlas in flight, cutting just one cell per turn. Unseen materials
// acquire their GPU storage on first use, exactly like the original tiles.
export async function refineMaterials(turn: () => Promise<void>) {
  for (const [name, offset, n] of [
    ['yard', 16, 3],
    ['atelier', 0, 4],
    ['trims', 25, 2],
    ['cabinet', 29, 3],
  ] as const) {
    await turn()
    let img: ImageBitmap | undefined
    try {
      const blob = await takeAsset(`${name}.webp`)
      await turn()
      img = await createImageBitmap(blob)
      for (let i = 0; i < n * n; i++) {
        const tile = tiles[offset + i]
        if (!tile) continue
        await turn()
        replacePicture(tile, cutTile(img, n, i))
      }
    } catch {
      // Missing detail must never prevent walking or upgrading other sheets.
    } finally {
      img?.close()
    }
  }
  for (const [index, name] of (['cast', 'backs', 'portraits', 'coats'] as const).entries()) {
    await turn()
    try {
      const img = await picture(`${name}.webp`)
      await turn()
      replacePicture(costumes[index], name === 'coats' ? watchCoat(img) : img)
    } catch {
      // Keep the initial portrait if its larger file is unavailable.
    }
  }
}

export function finish(f: Finish) {
  if (typeof f === 'object') return f
  const key = String(f)
  if (mats.has(key)) return mats.get(key)!
  let mat: T.MeshStandardMaterial
  if (typeof f === 'number') {
    mat = new T.MeshStandardMaterial({
      color: f,
      roughness: f === brass ? 0.28 : 0.66,
      metalness: f === brass ? 0.73 : 0.07,
    })
  } else {
    const [i, u = 1, v = 1] = f.split('/').map(Number)
    if (i === 3) {
      mat = boiserie(u, v)
      mats.set(key, mat)
      return mat
    }
    if (!tiles[i]) throw new Error('Material ' + i + ' fehlt')
    const map = tiles[i].clone()
    map.repeat.set(u, v)
    map.needsUpdate = true
    mat = new T.MeshStandardMaterial({
      map,
      roughness: [0, 1, 2, 7, 11].includes(i) ? 0.42 : 0.73,
      bumpMap: map,
    })
    if (i === 19) {
      mat.roughness = 0.28
      mat.metalness = 0.31
      mat.emissiveMap = map
    }
    if (i === 20 || i === 0 || i === 1) {
      mat.color.set(0xd2baa1)
      mat.roughness = 0.48
    }
    if (i === 5 || i === 6) {
      mat.emissiveMap = map
      mat.emissive.setScalar(i === 6 ? 1.5 : 0.55)
    }
    surface(mat, i)
    mat.userData.tile = i
  }
  mats.set(key, mat)
  return mat
}
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  color: 0x170b03,
  opacity: 0.74,
})
function contact() {
  if (!shadow.map) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!,
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, '#fff')
    r.addColorStop(0.46, 'rgba(255,255,255,.68)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    shadow.map = new T.CanvasTexture(c)
  }
  return shadow
}
// Builders only collect local transforms. Shared shapes are allocated once per application.
const mirrorBack = new T.MeshBasicMaterial({ color: 0x62767b })
export class Craft {
  panes: { x: number; y: number; z: number; w: number; h: number; yaw: number }[] = []
  seats: { x: number; z: number; yaw: number; pitch: number }[] = []
  glass(x: number, y: number, z: number, w: number, h: number, yaw = 0) {
    this.panes.push({ x, y, z, w, h, yaw })
  }
  bins = new Map<string, { geometry: T.BufferGeometry; material: T.Material; transforms: T.Matrix4[] }>()
  put(g: T.BufferGeometry, f: Finish, p: XYZ, size: XYZ = [1, 1, 1], rot: XYZ | T.Quaternion = [0, 0, 0]) {
    const material = finish(f),
      key = g.id + ':' + material.id
    if (!this.bins.has(key)) this.bins.set(key, { geometry: g, material, transforms: [] })
    const q = rot instanceof T.Quaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot, 'YXZ'))
    this.bins.get(key)!.transforms.push(new T.Matrix4().compose(new V(...p), q, new V(...size)))
  }
  box(
    f: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
    roll = 0,
  ) {
    this.put(cube, f, [x, y, z], [w, h, d], [tilt, yaw, roll])
  }
  ball(f: Finish, x: number, y: number, z: number, a: number, b = a, c = a) {
    // Finger joints and beads need no more than a few faces.
    this.put(Math.max(a, b, c) < 0.066 ? bead : globe, f, [x, y, z], [a, b, c])
  }
  tube(
    f: Finish,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    ratio = 1,
    n = 20,
    yaw = 0,
    tilt = 0,
    roll = 0,
    depth = 1,
  ) {
    this.put(
      shape('c' + ratio + ':' + n, () => new T.CylinderGeometry(ratio, 1, 1, n)),
      f,
      [x, y, z],
      [r, h, r * depth],
      [tilt, yaw, roll],
    )
  }
  rod(f: Finish, a: XYZ, b: XYZ, r = 0.02, n = 8) {
    const v = new V(...b),
      u = new V(...a),
      d = v.clone().sub(u)
    this.put(
      shape('c1:' + n, () => new T.CylinderGeometry(1, 1, 1, n)),
      f,
      u.lerp(v, 0.5).toArray(),
      [r, d.length(), r],
      new T.Quaternion().setFromUnitVectors(up, d.normalize()),
    )
  }
  ring(f: Finish, x: number, y: number, z: number, r: number, t = 0.025, tilt = 0, yaw = 0) {
    const k = +(t / r).toFixed(3)
    this.put(
      shape('o' + k, () => new T.TorusGeometry(1, k, 6, 32)),
      f,
      [x, y, z],
      [r, r, r],
      [tilt, yaw, 0],
    )
  }
  shade(x: number, z: number, w: number, d = w, y = 0.006) {
    this.put(
      shape('flat', () => new T.PlaneGeometry()),
      contact(),
      [x, y, z],
      [w, d, 1],
      [-half, 0, 0],
    )
  }
  merge(other: Craft, x = 0, y = 0, z = 0, yaw = 0, scale = 1, scaleZ = scale) {
    const tr = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new V(scale, scale, scaleZ))
      .setPosition(x, y, z)
    for (const a of other.panes) {
      const p = new V(a.x, a.y, a.z).applyMatrix4(tr)
      this.glass(p.x, p.y, p.z, a.w * scale, a.h * scale, a.yaw + yaw)
    }
    for (const a of other.seats) {
      const p = new V(a.x, 0, a.z).applyMatrix4(tr)
      this.seats.push({ x: p.x, z: p.z, yaw: a.yaw + yaw, pitch: a.pitch })
    }
    for (const [key, bin] of other.bins) {
      if (!this.bins.has(key)) this.bins.set(key, { ...bin, transforms: [] })
      const dest = this.bins.get(key)!.transforms
      for (const m of bin.transforms) dest.push(new T.Matrix4().multiplyMatrices(tr, m))
    }
  }
  // A single batch spanning the ship survives even a narrow window frustum.
  // Split only the expensive, stationary batches. Door rigs rely on insertion
  // order and moving parts keep their own transforms.
  bakeSections(parent: T.Object3D, decks = false) {
    for (const [key, bin] of [...this.bins]) {
      const { geometry, material, transforms } = bin
      const vertices = geometry.index?.count ?? geometry.attributes.position.count
      if (material.transparent || transforms.length < 24 || vertices * transforms.length < 24000) continue
      this.bins.delete(key)
      // Curtain rings and rivets occur hundreds of times on the weather
      // decks. Preserve every fitting, using finer tessellation for the
      // larger shapes that share the same source material and geometry.
      const small = !decks
        ? undefined
        : geometry === globe || geometry === bead
          ? shape('rivet', () => new T.SphereGeometry(1, 10, 6))
          : geometry instanceof T.TorusGeometry
            ? shape(
                'loop' + geometry.parameters.tube,
                () => new T.TorusGeometry(1, geometry.parameters.tube, 5, 16),
              )
            : undefined
      if (small) small.userData.fitting = true
      for (const tr of transforms) {
        const m = tr.elements
        const tier = decks ? (m[13] < 15.35 ? -1 : m[13] < 18.44 ? 0 : 1) : 0
        const detail = small && tr.getMaxScaleOnAxis() < 0.026 ? small : geometry
        const cell =
          key + '@' + Math.floor(m[12] / 24) + '/' + Math.sign(m[14]) + '/' + tier + '/' + detail.id
        let batch = this.bins.get(cell)
        if (!batch) this.bins.set(cell, (batch = { geometry: detail, material, transforms: [] }))
        batch.transforms.push(tr)
      }
    }
    this.bake(parent)
  }
  bake(parent: T.Object3D) {
    for (const { x, y, z, w, h, yaw } of this.panes) {
      const pane = new T.Mesh(
        shape('pane' + w + ':' + h, () => new T.PlaneGeometry(w, h)),
        mirrorBack,
      )
      pane.position.set(x, y, z)
      pane.rotation.y = yaw
      pane.userData.lookingGlass = [w, h]
      parent.add(pane)
    }
    this.panes.length = 0
    for (const { geometry, material, transforms } of this.bins.values()) {
      const m = new T.InstancedMesh(geometry, material, transforms.length)
      transforms.forEach((tr, i) => m.setMatrixAt(i, tr))
      m.castShadow =
        !geometry.userData.fitting &&
        !material.transparent &&
        material !== light &&
        material !== ports &&
        material !== dayglass &&
        !material.userData.skylight
      m.receiveShadow = !material.transparent
      if (m.castShadow) castSolid(m)
      // A lit porthole is seen from much farther away than its size suggests.
      if (material !== ports && material !== light && material !== lantern) thinnable(m)
      else m.userData.beacon = true
      parent.add(m)
    }
    this.bins.clear()
  }
}
export function release(o: T.Object3D) {
  o.traverse((m) => {
    m.userData.disposeWater?.()
    m.userData.released?.()
    if (m instanceof T.SkinnedMesh) m.skeleton.dispose()
    if (m instanceof T.SpotLight) m.dispose()
    if (m instanceof T.InstancedMesh) m.dispose()
    if (m.userData.privateMap && m instanceof T.Mesh) {
      m.material.map?.dispose()
      m.material.dispose()
    }
    if (m.userData.unique && m instanceof T.Mesh) m.geometry.dispose()
  })
  o.removeFromParent()
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function lit(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  power: number,
  range = 9,
  color = 0xffbd76,
) {
  const l = lamp(new T.PointLight(color, power, range, 2))
  l.position.set(x, y, z)
  parent.add(l)
  return l
}
export type Tick = (seconds: number, dt: number, period?:Period) => void
