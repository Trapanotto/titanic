import * as T from 'three'

export const V = T.Vector3,
  pi = Math.PI,
  half = pi / 2
export type XYZ = [number, number, number]
export const sides = [-1, 1]
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
const shapes = new Map<string, T.BufferGeometry>()
function shape(key: string, build: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, build())
  return shapes.get(key)!
}
export const cube = shape('cube', () => new T.BoxGeometry())
const globe = shape('ball', () => new T.SphereGeometry(1, 16, 10))
const up = new V(0, 1, 0)
export const brass = 0xbb8441,
  dark = 0x202327,
  linen = 0xf9ead3,
  coal = 0x11181f,
  cream = 0xf2ead9,
  red = 0x782a34
export type Finish = number | string | T.Material
export const light = new T.MeshBasicMaterial({ color: new T.Color(4, 2.35, 1.04) })
export const ports = new T.MeshStandardMaterial({ color: 0x2b404b, roughness: 0.21, metalness: 0.3 })
export const dayglass = new T.ShaderMaterial({
  uniforms: { night: { value: 0 }, time: { value: 0 }, mist: { value: 0 } },
  vertexShader: `varying vec3 ray;
 void main(){
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   ray=world.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  fragmentShader: `uniform float night,time,mist;
 varying vec3 ray;
 void main(){
  vec3 d=normalize(ray);
  vec3 c=mix(vec3(1.4,1.61,1.76),vec3(.22,.58,1.06),smoothstep(0.,.45,d.y));
  if(d.y<-.002){
    vec2 p=vec2(d.x+d.z,1.)*14./max(.008,-d.y);
    float w=sin(p.y+p.x*.16+time)*cos(p.y*.43-p.x*.36-time);
    c=mix(vec3(.46,.72,1.),vec3(.026,.146,.29),smoothstep(.0,.22,-d.y));
    c+=max(0.,w)*.131;
  }
  c=mix(c,vec3(.73,.89,1.),mist*.376);
  gl_FragColor=vec4(mix(c,c*vec3(.008,.022,.052),night),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
})
const mats = new Map<string, T.Material>()
export const tiles: T.CanvasTexture[] = []
export const panorama = new T.Texture()
export async function materials() {
  const [atelier, yard, sky, tailor] = await Promise.all(
    ['atelier', 'yard', 'atlantic', 'tailor'].map(async (name) => {
      const img = new Image()
      img.src = './' + name + '.png'
      await img.decode()
      return img
    }),
  )
  panorama.image = sky
  panorama.colorSpace = T.SRGBColorSpace
  panorama.wrapS = T.RepeatWrapping
  panorama.needsUpdate = true
  for (const img of [atelier, yard, tailor]) {
    const n = img === atelier ? 4 : 3,
      size = img.width / n
    for (let i = 0; i < n * n; i++) {
      const c = document.createElement('canvas')
      c.width = c.height = Math.floor(size - 4)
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
      const t = new T.CanvasTexture(c)
      t.colorSpace = T.SRGBColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 8
      tiles.push(t)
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
    const map = tiles[i].clone()
    map.repeat.set(u, v)
    map.needsUpdate = true
    mat = new T.MeshStandardMaterial({
      map,
      roughness: [0, 1, 2, 7, 11].includes(i) ? 0.42 : 0.73,
      bumpMap: map,
      bumpScale: i === 10 ? 0.012 : 0.021,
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
  }
  mats.set(key, mat)
  return mat
}
const shadow = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x170b03, opacity: 0.58 })
function contact() {
  if (!shadow.map) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!,
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, '#fff')
    r.addColorStop(0.46, 'rgba(255,255,255,.63)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    shadow.map = new T.CanvasTexture(c)
  }
  return shadow
}
// Builders only collect local transforms. Shared shapes are allocated once per application.
export class Craft {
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
    this.put(globe, f, [x, y, z], [a, b, c])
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
  merge(other: Craft, x = 0, y = 0, z = 0, yaw = 0, scale = 1) {
    const tr = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new V(scale, scale, scale))
      .setPosition(x, y, z)
    for (const [key, bin] of other.bins) {
      if (!this.bins.has(key)) this.bins.set(key, { ...bin, transforms: [] })
      const dest = this.bins.get(key)!.transforms
      for (const m of bin.transforms) dest.push(new T.Matrix4().multiplyMatrices(tr, m))
    }
  }
  bake(parent: T.Object3D) {
    for (const { geometry, material, transforms } of this.bins.values()) {
      const m = new T.InstancedMesh(geometry, material, transforms.length)
      transforms.forEach((tr, i) => m.setMatrixAt(i, tr))
      m.castShadow = !material.transparent && material !== light && material !== ports
      m.receiveShadow = !material.transparent
      parent.add(m)
    }
    this.bins.clear()
  }
}
export function release(o: T.Object3D) {
  o.traverse((m) => {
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
  const l = new T.PointLight(color, power, range, 2)
  l.position.set(x, y, z)
  parent.add(l)
  return l
}
export type Tick = (seconds: number, dt: number) => void
export function clamp(x: number, l = 0, h = 1) {
  return Math.min(h, Math.max(l, x))
}
