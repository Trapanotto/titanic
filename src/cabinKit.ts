import * as T from 'three'
import { Craft, brass, finish } from './craft.ts'

// Build furniture in its local frame once per style. Preserve the grain on
// mapped pieces, batch plain dyed/painted parts into vertex colours and keep
// polished metal on a separate roughness pass.
const colours = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 })
const cache = new Map<string, Craft>()
type Part = { geometry: T.BufferGeometry; transform: T.Matrix4; colour: T.Color }
function pack(parts: Part[], dyed: boolean) {
  let count = 0,
    elements = 0
  for (const { geometry: g } of parts) {
    count += g.attributes.position.count
    elements += g.index?.count ?? g.attributes.position.count
  }
  const position = new Float32Array(count * 3),
    normals = new Float32Array(count * 3),
    coords = new Float32Array(count * (dyed ? 3 : 2)),
    indices = count < 65536 ? new Uint16Array(elements) : new Uint32Array(elements)
  let offset = 0,
    index = 0
  const v = new T.Vector3(),
    normal = new T.Matrix3()
  for (const { geometry: g, transform: m, colour: c } of parts) {
    normal.getNormalMatrix(m)
    const { position: p, normal: n, uv } = g.attributes
    for (let j = 0; j < p.count; j++) {
      const i = offset + j
      v.fromBufferAttribute(p, j)
        .applyMatrix4(m)
        .toArray(position, i * 3)
      v.fromBufferAttribute(n, j)
        .applyNormalMatrix(normal)
        .toArray(normals, i * 3)
      if (dyed) c.toArray(coords, i * 3)
      else if (uv) {
        coords[i * 2] = uv.getX(j)
        coords[i * 2 + 1] = uv.getY(j)
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) indices[index++] = offset + g.index.getX(i)
    else for (let i = 0; i < p.count; i++) indices[index++] = offset + i
    offset += p.count
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.BufferAttribute(position, 3))
  mesh.setAttribute('normal', new T.BufferAttribute(normals, 3))
  mesh.setAttribute(dyed ? 'color' : 'uv', new T.BufferAttribute(coords, dyed ? 3 : 2))
  mesh.setIndex(new T.BufferAttribute(indices, 1))
  return mesh
}

export function cabinKit(name: string, build: (k: Craft) => void) {
  const existing = cache.get(name)
  if (existing) return existing
  const parts = new Craft(),
    result = new Craft()
  build(parts)
  const groups = new Map<T.Material, Part[]>()
  for (const { material, geometry, transforms } of parts.bins.values()) {
    const mat = material as T.MeshStandardMaterial
    const key =
      mat === finish(brass) || mat.map || mat.transparent || !mat.isMeshStandardMaterial ? mat : colours
    if (!groups.has(key)) groups.set(key, [])
    for (const transform of transforms) groups.get(key)!.push({ geometry, transform, colour: mat.color })
  }
  for (const [key, group] of groups) {
    const geometry = pack(group, key === colours)
    geometry.name = 'Cabin / ' + name
    result.put(geometry, key, [0, 0, 0])
  }
  result.panes.push(...parts.panes)
  cache.set(name, result)
  return result
}

export function turn(profile: number[][], steps = 16) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    steps,
  )
}
