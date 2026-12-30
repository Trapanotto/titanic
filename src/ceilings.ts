import * as T from 'three'
import { castSolid } from './stableShadow.ts'
import { aside } from './aside.ts'
import { boarded, panelled, plaster, strapwork } from './relief.ts'

// White plaster overhead. Each room draws its own relief from a height field
// and carries the light its lamps throw upwards as a small light map: dozens of
// soft pools for the price of one texture.
type Relief = ReturnType<typeof plaster>
function textures({ paint, normals }: Relief) {
  const n = Math.sqrt(paint.length / 4)
  return [paint, normals].map((data, i) => {
    const t = new T.DataTexture(data, n, n)
    t.name = 'Plaster relief'
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 8
    if (!i) t.colorSpace = T.SRGBColorSpace
    t.needsUpdate = true
    return t
  })
}
const reliefs = new Map<string, T.DataTexture[]>()
let drawing: Promise<void> | undefined
export function drawAhead() {
  if (reliefs.has('strapwork')) return
  return (drawing ??= aside<Relief>('strapwork').then((result) => {
    // An immediate jump may already have made the same relief synchronously.
    if (result && !reliefs.has('strapwork')) reliefs.set('strapwork', textures(result))
  }))
}

export type Lamps = { at: [x: number, z: number][]; drop?: number; power?: number; base?: number }
// Irradiance on the ceiling. `base` is what tablecloths, walls and floor send
// back, the pools fade with the distance from a bowl hanging `drop` below.
function pools(w: number, d: number, { at, drop = 0.78, power = 2.2, base = 0.72 }: Lamps) {
  const nx = Math.min(160, Math.max(24, Math.round(w * 6))),
    ny = Math.min(160, Math.max(24, Math.round(d * 6)))
  const data = new Uint16Array(nx * ny * 4)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx - 0.5) * w,
        z = ((j + 0.5) / ny - 0.5) * d
      let sum = 0
      for (const [u, v] of at) {
        const r = (x - u) ** 2 + (z - v) ** 2
        sum += (1 + r / drop ** 2) ** -1.5 + 0.13 / (1 + r / 5)
      }
      const o = (j * nx + i) * 4,
        lamp = sum * power
      data[o] = T.DataUtils.toHalfFloat(base + lamp)
      data[o + 1] = T.DataUtils.toHalfFloat(base * 0.93 + lamp * 0.79)
      data[o + 2] = T.DataUtils.toHalfFloat(base * 0.85 + lamp * 0.54)
      data[o + 3] = T.DataUtils.toHalfFloat(1)
    }
  const map = new T.DataTexture(data, nx, ny, T.RGBAFormat, T.HalfFloatType)
  map.name = 'Light on the ceiling'
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Plain white panels between battens, for corridors, cabins and lobbies.
export const panels = (w: number, d: number, cell = 1.25) => plasterCeiling('panels', w, d, cell)

// Raised work on such a ceiling glows with the same light as the field around it.
export const stucco = new T.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.84, emissive: 0x7d7568 })

const made = new Map<string, T.MeshStandardMaterial>()
export function plasterCeiling(
  kind: 'strapwork' | 'panels' | 'boards',
  w: number,
  d: number,
  cell: number | [number, number],
  lamps?: Lamps,
) {
  const [cw, cd] = typeof cell === 'number' ? [cell, cell] : cell
  const key = [kind, w.toFixed(2), d.toFixed(2), cw, cd, JSON.stringify(lamps)].join()
  if (made.has(key)) return made.get(key)!
  const u = Math.max(1, Math.round(w / cw)),
    v = Math.max(1, Math.round(d / cd))
  // Battens keep their width in metres, so similar fields share one drawing.
  const fw = Math.round((w / u) * 4) / 4,
    fd = Math.round((d / v) * 4) / 4
  const drawing = kind === 'panels' ? kind + fw + '/' + fd : kind
  if (!reliefs.has(drawing))
    reliefs.set(
      drawing,
      kind === 'strapwork'
        ? textures(strapwork())
        : kind === 'panels'
          ? textures(plaster(panelled(fw, fd), 512, fw, fd, 0.02))
          : textures(plaster(boarded, 256, 0.16, 0.16, 0.006)),
    )
  const [map, normalMap] = reliefs.get(drawing)!.map((t) => {
    const own = t.clone()
    // A field is centred on the room, so both long walls cut it alike.
    own.repeat.set(
      w / (kind === 'panels' ? w / u : cw),
      kind === 'boards' ? 1 : d / (kind === 'panels' ? d / v : cd),
    )
    if (kind !== 'panels') own.offset.set(0.5 - own.repeat.x / 2, 0.5 - own.repeat.y / 2)
    own.needsUpdate = true
    return own
  })
  const mat = new T.MeshStandardMaterial({ map, normalMap, roughness: 0.86 })
  // Rooms lit by the corridor shader and small cabins need no map of their own.
  if (lamps) mat.lightMap = pools(w, d, lamps)
  mat.name = 'Plaster ceiling · ' + kind
  made.set(key, mat)
  return mat
}

// The underside of a ceiling is all the sun's shadow map sees of it: Three
// draws back faces there. At eleven degrees of elevation one texel covers more
// than ten centimetres of height, so a row of bright teeth appeared wherever
// anything touched the ceiling. A second lid above it moves that error out of sight.
const lid = new T.BoxGeometry()
const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
export function sunLid(root: T.Object3D, x: number, y: number, z: number, w: number, d: number) {
  const mesh = new T.Mesh(lid, unseen)
  mesh.name = 'Lid against the sun'
  mesh.position.set(x, y, z)
  mesh.scale.set(w, 0.1, d)
  mesh.castShadow = true
  castSolid(mesh)
  root.add(mesh)
}

// Light returned by linen, floors and pale walls reaches ceilings, beams and
// the undersides of lamps. The hemisphere's lower half carries it for each room.
const bounce: Record<string, number> = {
  dining: 7,
  reception: 7,
  second: 7,
  restaurant: 4,
  stairs: 2.2,
  purser: 2.4,
  third: 4.5,
  veranda: 2,
  library: 2,
}
// Wide white saloons with rows of windows on both sides. Neither the few lamps
// nor one light probe carries enough of that into the middle of the room.
const daylit: Record<string, readonly [fill: number, exposure: number]> = {
  dining: [2, 1.28],
  second: [1.6, 1.16],
  third: [1.4, 1.12],
  restaurant: [1.4, 1.1],
}
const plainly = [1, 1] as const
export const airy = (id: string) => daylit[id] ?? plainly
export function floorLight(id: string) {
  return bounce[id] ?? 1.5
}
