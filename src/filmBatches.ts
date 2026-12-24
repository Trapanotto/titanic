import * as T from 'three'
import { castSolid } from './stableShadow.ts'
import { onPhone } from './assets.ts'
import { lighter } from './lighter.ts'
import { corners, join, paintOf, sharedPaint, type Piece } from './joining.ts'

// On foot the ship is best kept in many small batches: decks are hidden, small
// pieces thinned out and everything behind the visitor skipped. The film shows
// the whole vessel at once, three times per picture: in the water, in the
// moonlight's shadow map and on screen. There, a thousand separate batches keep
// the processor busy while the graphics card waits.
//
// For the film, everything that stands still within its parent is therefore
// joined into one mesh per material. Plain paints differ only in their colour
// and share a single mesh.
const heavy = 30000
// Most shots are taken from 50 m away or more, the closest look down on a deck
// at dusk. Rivets with a smaller radius than this are lost in all of them.
const finest = () => (onPhone() ? 0.08 : 0.025)

type Batch = T.InstancedMesh<T.BufferGeometry, T.Material>
type Joint = {
  material: T.Material
  tinted: boolean
  repeated: boolean
  layers: number
  cast: boolean
  receive: boolean
  parts: Batch[]
}

// The lifeboats are all built to one drawing and share their joined meshes.
const drawings = new Map<string, T.BufferGeometry>()
function drawing(parts: Batch[], tinted: boolean) {
  let hash = 2166136261
  const sizes: string[] = []
  for (const { geometry, material, count, instanceMatrix } of parts) {
    sizes.push(geometry.id + ':' + count + (tinted ? ':' + material.id : ''))
    const { array } = instanceMatrix
    const bits = new Uint32Array(array.buffer, array.byteOffset, count * 16)
    for (const b of bits) {
      hash = Math.imul(hash ^ b, 16777619)
      // The product alone never carries the sign of a number down to other bits, and
      // two mirrored fittings came out as one and the same drawing.
      hash ^= hash >>> 15
    }
  }
  const key = sizes.join() + '#' + hash
  let g = drawings.get(key)
  if (!g) drawings.set(key, (g = join(wanted(parts, tinted), tinted)))
  return g
}

// Everything large enough to be seen.
function wanted(all: Batch[], tinted: boolean) {
  const m = new T.Matrix4(),
    limit = finest(),
    pieces: Piece[] = []
  for (const { geometry: full, material, instanceMatrix, count } of all) {
    const geometry = onPhone() ? lighter(full) : full
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const size = geometry.boundingSphere!.radius,
      matrices = instanceMatrix.array,
      paint = tinted ? paintOf(material) : undefined
    for (let i = 0; i < count; i++)
      if (size * m.fromArray(matrices, i * 16).getMaxScaleOnAxis() > limit)
        pieces.push({ geometry, matrices, at: i * 16, paint })
  }
  return pieces
}

// Swaps the pieces directly below `parent` for joined ones and back again.
export function filmBatches(parent: T.Object3D, layersOf: (mesh: T.Mesh) => number) {
  let joined: T.Mesh[] | undefined, parts: Set<T.Object3D>
  function build() {
    const joints = new Map<string, Joint>()
    parts = new Set()
    for (const node of parent.children) {
      if (!(node instanceof T.InstancedMesh) || Array.isArray(node.material)) continue
      const mesh = node as Batch,
        { geometry: g, material } = mesh
      if (
        mesh.children.length ||
        !mesh.visible ||
        !mesh.frustumCulled ||
        mesh.instanceColor ||
        mesh.instanceMatrix.usage !== T.StaticDrawUsage ||
        !g.attributes.normal ||
        !g.attributes.uv ||
        g.attributes.color ||
        material.transparent ||
        !mesh.matrix.equals(unmoved)
      )
        continue
      // Shaders of our own read the matrix of each piece. Those stay repeated,
      // but one batch per shape is enough.
      const repeated = material instanceof T.ShaderMaterial,
        plain = paintOf(material)?.key
      if (!repeated && (corners(g) / 3) * mesh.instanceMatrix.count > heavy) continue
      // A phone draws no shadows, and fewer draws matter more to it than fewer
      // triangles. The fine fittings of a boat then join its hull.
      const small = onPhone(),
        layers = small && !repeated ? layersOf(mesh) & 3 && 1 : layersOf(mesh)
      if (small && !layers) continue
      const key = [
        plain ?? material.uuid,
        repeated ? g.uuid : '',
        layers,
        !small && mesh.castShadow,
        !small && mesh.receiveShadow,
      ].join('|')
      const joint = joints.get(key)
      if (joint) joint.parts.push(mesh)
      else
        joints.set(key, {
          material:
            plain === undefined
              ? material
              : sharedPaint(plain, material as unknown as T.MeshStandardMaterial),
          tinted: plain !== undefined,
          repeated,
          layers,
          cast: mesh.castShadow,
          receive: mesh.receiveShadow,
          parts: [mesh],
        })
    }
    const list: T.Mesh[] = []
    for (const { material, tinted, repeated, layers, cast, receive, parts: from } of joints.values()) {
      if (from.length < 2) continue
      let mesh: T.Mesh
      // Thinning may have shortened a batch for a viewpoint of the moment.
      const counts = from.map((p) => p.count)
      for (const p of from) p.count = p.instanceMatrix.count
      if (repeated) {
        const all = new T.InstancedMesh(
          from[0].geometry,
          material,
          from.reduce((n, p) => n + p.count, 0),
        )
        let at = 0
        for (const p of from) {
          ;(all.instanceMatrix.array as Float32Array).set(p.instanceMatrix.array, at)
          at += p.instanceMatrix.array.length
        }
        mesh = all
      } else mesh = new T.Mesh(drawing(from, tinted), material)
      from.forEach((p, i) => {
        p.count = counts[i]
        parts.add(p)
      })
      mesh.parent = parent
      mesh.layers.mask = layers
      mesh.castShadow = cast
      mesh.receiveShadow = receive
      mesh.matrixAutoUpdate = false
      if (cast) castSolid(mesh)
      list.push(mesh)
    }
    return list
  }
  let active = false
  return (enabled: boolean) => {
    if (enabled === active) return
    active = enabled
    // Working on the list itself keeps the pieces' own state untouched.
    if (enabled) {
      joined ??= build()
      parent.children = [...parent.children.filter((c) => !parts.has(c)), ...joined]
    } else {
      const own = new Set<T.Object3D>(joined)
      parent.children = [...parent.children.filter((c) => !own.has(c)), ...parts]
    }
  }
}
const unmoved = new T.Matrix4()
