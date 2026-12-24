import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Craft } from './craft.ts'

// Many small painted things along a deck become a few shapes with the paint in
// their vertices. Each of them would otherwise cost a draw in every pass.
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 })
paint.name = 'Painted fittings'
const cache = new Map<string, T.BufferGeometry[]>()

// Moves everything of plain colour out of `from` into `to`. What has a picture
// on it is handed over as it is. `key` names the result, which is kept.
export function fuse(from: Craft, to: Craft, key: string, reach = 48) {
  const parts = new Map<number, T.BufferGeometry[]>()
  const known = cache.get(key)
  for (const [name, { geometry, material, transforms }] of [...from.bins]) {
    if (!(material instanceof T.MeshStandardMaterial) || material.map || material.transparent) continue
    from.bins.delete(name)
    if (known) continue
    const plain = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    for (const attribute of Object.keys(plain.attributes))
      if (attribute !== 'position' && attribute !== 'normal') plain.deleteAttribute(attribute)
    const { r, g, b } = material.color,
      n = plain.attributes.position.count
    const color = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) color.set([r, g, b], i * 3)
    plain.setAttribute('color', new T.BufferAttribute(color, 3))
    plain.clearGroups()
    for (const m of transforms) {
      const part = Math.floor(m.elements[12] / reach)
      if (!parts.has(part)) parts.set(part, [])
      parts.get(part)!.push(plain.clone().applyMatrix4(m))
    }
  }
  const made = known ?? [...parts.values()].map((list) => mergeGeometries(list)!)
  cache.set(key, made)
  for (const g of made) {
    g.userData.fitting = true
    to.put(g, paint, [0, 0, 0])
  }
  to.merge(from)
}
