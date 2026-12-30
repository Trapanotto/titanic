import * as T from 'three'
import { origins, wardrobe } from './cast.ts'
import { castSolid } from './stableShadow.ts'
import { jointed } from './temporal.ts'
import { corners, handOver, numbers, paintOf, sharedPaint, type Paint } from './joining.ts'

// A person is tailored from some thirty separate pieces: a jacket, sleeves,
// hands, shoes, buttons. Here those that share a finish become one mesh. Each
// piece keeps moving as before, but as a bone.
type Part = { mesh: T.Mesh<T.BufferGeometry, T.Material>; paint?: Paint; dyed: boolean }
type Seen = { node: T.Object3D; visible: boolean }

const cut = new Map<string, T.BufferGeometry>()
const m = new T.Matrix4(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  u = new T.Vector3(),
  turn = new T.Matrix3(),
  still = new T.Matrix4()

// With `frames` the pieces stay for good where they are now, and need no bones.
function sew(parts: Part[], tinted: boolean, slots: number[], frames?: T.Matrix4[]) {
  const copies = parts.map(({ mesh }) => (mesh instanceof T.InstancedMesh ? mesh.instanceMatrix.count : 1))
  const vertices = parts.reduce(
    (n, { mesh }, i) => n + mesh.geometry.attributes.position.count * copies[i],
    0,
  )
  const names = new Map<string, number>()
  for (const { mesh } of parts)
    for (const [name, a] of Object.entries(mesh.geometry.attributes))
      if (!['position', 'normal', 'color', 'skinIndex', 'skinWeight'].includes(name))
        names.set(name, a.itemSize)
  const position = new Float32Array(vertices * 3),
    normal = new Int16Array(vertices * 4),
    bone = frames ? undefined : new Uint8Array(vertices * 4),
    weight = frames ? undefined : new Uint8Array(vertices * 4)
  const color = tinted ? new Uint16Array(vertices * 4).fill(65535) : undefined
  const gloss = parts[0].paint ? new Uint16Array(vertices * 2) : undefined
  const extra = [...names].map(([name, size]) => ({ name, size, data: new Float32Array(vertices * size) }))
  // Write the final index directly, including all copies of instanced pieces.
  const indexCount = parts.reduce((n, { mesh }, i) => n + corners(mesh.geometry) * copies[i], 0)
  const index = vertices <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount)
  let o = 0,
    cursor = 0
  parts.forEach(({ mesh, paint, dyed }, part) => {
    const { geometry: g, material } = mesh,
      { position: p, normal: q, color: c, skinIndex, skinWeight } = g.attributes,
      count = p.count,
      at = numbers(p, 3),
      up = numbers(q, 3),
      corner = g.index?.array,
      more = extra.map(({ name, size }) => g.attributes[name] && numbers(g.attributes[name], size))
    const tint = tinted ? (material as T.MeshStandardMaterial).color : undefined
    for (let copy = 0; copy < copies[part]; copy++) {
      if (mesh instanceof T.InstancedMesh) m.fromArray(mesh.instanceMatrix.array, copy * 16)
      else m.identity()
      if (frames) m.premultiply(frames[part])
      turn.getNormalMatrix(m)
      if (corner) for (let i = 0; i < corner.length; i++) index[cursor++] = o + corner[i]
      else for (let i = 0; i < count; i++) index[cursor++] = o + i
      for (let j = 0; j < extra.length; j++) {
        const { name, size, data } = extra[j],
          from = more[j]
        if (!from) continue
        data.set(from, o * size)
        if (name === 'uv' && paint)
          for (let i = o; i < o + count; i++) {
            data[i * 2] *= paint.u
            data[i * 2 + 1] *= paint.v
          }
      }
      const e = m.elements,
        r = turn.elements
      for (let i = 0; i < count; i++, o++) {
        if (frames && mesh instanceof T.SkinnedMesh) {
          v.fromBufferAttribute(p, i)
          mesh.applyBoneTransform(i, v)
          w.copy(v)
          v.applyMatrix4(m).toArray(position, o * 3)
          v.fromBufferAttribute(q, i)
          v.multiplyScalar(0.01).add(u.fromBufferAttribute(p, i))
          mesh.applyBoneTransform(i, v)
          v.sub(w)
          v.applyMatrix3(turn).normalize()
          normal[o * 4] = v.x * 32767
          normal[o * 4 + 1] = v.y * 32767
          normal[o * 4 + 2] = v.z * 32767
        } else {
          // The same written out. This runs for every point of every person.
          const x = at[i * 3],
            y = at[i * 3 + 1],
            z = at[i * 3 + 2]
          position[o * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
          position[o * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
          position[o * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
          const a = up[i * 3],
            b = up[i * 3 + 1],
            c = up[i * 3 + 2]
          const nx = r[0] * a + r[3] * b + r[6] * c,
            ny = r[1] * a + r[4] * b + r[7] * c,
            nz = r[2] * a + r[5] * b + r[8] * c
          const long = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
          normal[o * 4] = nx * long
          normal[o * 4 + 1] = ny * long
          normal[o * 4 + 2] = nz * long
        }
        if (bone && weight) {
          if (skinIndex && mesh instanceof T.SkinnedMesh) {
            let rest = 255
            for (let k = 3; k >= 0; k--) {
              bone[o * 4 + k] = slots[part] + skinIndex.getComponent(i, k)
              weight[o * 4 + k] = k ? Math.round(skinWeight.getComponent(i, k) * 255) : rest
              rest -= weight[o * 4 + k]
            }
          } else {
            bone[o * 4] = slots[part]
            weight[o * 4] = 255
          }
        }
        if (gloss && paint) {
          gloss[o * 2] = paint.roughness * 65535
          gloss[o * 2 + 1] = paint.metalness * 65535
        }
        if (!color || !tint) continue
        // Dyed cloth may be brighter than white. A clear alpha marks it.
        const share = dyed ? 0.5 : 1,
          own = c && (material as T.MeshStandardMaterial).vertexColors
        color[o * 4] = Math.min(1, tint.r * share * (own ? c.getX(i) : 1)) * 65535
        color[o * 4 + 1] = Math.min(1, tint.g * share * (own ? c.getY(i) : 1)) * 65535
        color[o * 4 + 2] = Math.min(1, tint.b * share * (own ? c.getZ(i) : 1)) * 65535
        if (dyed) color[o * 4 + 3] = 0
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  if (bone && weight) {
    g.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
  }
  if (color) g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  if (gloss) g.setAttribute('gloss', new T.BufferAttribute(gloss, 2, true))
  for (const { name, size, data } of extra) g.setAttribute(name, new T.BufferAttribute(data, size))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

// After a lost context the shapes are gone from the graphics chip as well.
export const forgetCuts = () => cut.clear()

type Kind = { material: T.Material; tinted: boolean; list: Part[] }
// Pieces that share a finish. Those that go their own way are handed to `other`.
function assort(root: T.Object3D, enter: (node: T.Object3D) => boolean, other?: (mesh: T.Mesh) => void) {
  const kinds = new Map<string, Kind>()
  const visit = (node: T.Object3D) => {
    if (!enter(node)) return
    const mesh = node as T.Mesh<T.BufferGeometry, T.Material>
    if (
      mesh.isMesh &&
      !Array.isArray(mesh.material) &&
      !mesh.material.transparent &&
      !(mesh.material instanceof T.ShaderMaterial) &&
      !mesh.morphTargetInfluences?.length &&
      mesh.geometry.attributes.normal &&
      !(
        mesh instanceof T.InstancedMesh &&
        (mesh.instanceColor || mesh.instanceMatrix.usage !== T.StaticDrawUsage)
      )
    ) {
      const { material } = mesh
      const cloth = origins.get(material),
        paint = cloth ? undefined : paintOf(material, true)
      const key = cloth?.original.uuid ?? paint?.key ?? material.uuid
      let kind = kinds.get(key)
      if (!kind)
        kinds.set(
          key,
          (kind = {
            material: cloth
              ? wardrobe(cloth.original)
              : paint
                ? sharedPaint(paint.key, material as T.MeshStandardMaterial)
                : material,
            tinted: !!cloth || !!paint || !!(material as T.MeshStandardMaterial).vertexColors,
            list: [],
          }),
        )
      kind.list.push({ mesh, paint, dyed: !!cloth?.tint })
    } else if (mesh.isMesh) other?.(mesh)
    for (const child of node.children) visit(child)
  }
  visit(root)
  return kinds
}

// The skin of a face reads its expression in the shader. A statue has none.
const rested = new WeakMap<T.Material, T.Material>()
function atRest(material: T.Material) {
  if (material instanceof T.ShaderMaterial) return material
  let still = rested.get(material)
  if (still) return still
  rested.set(material, (still = material.clone()))
  still.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer)
    shader.vertexShader =
      // The skin is laid out by the place on the head, not by where the head is.
      'attribute vec3 onHead;\n#ifndef USE_MORPHTARGETS\nconst float morphTargetInfluences[8]=float[8](0.,0.,0.,0.,0.,0.,0.,0.);\n#endif\n' +
      shader.vertexShader.replace('anatomy=transformed*', 'anatomy=onHead*')
  }
  still.customProgramCacheKey = () => material.customProgramCacheKey() + 'still'
  return still
}

// One person in the present pose as a handful of plain shapes, to be drawn
// many times over. Hidden pieces are left out.
export function statue(root: T.Object3D) {
  // Skinned pieces refresh their binding only on this way down.
  root.updateMatrixWorld(true)
  const home = root.matrixWorld.clone().invert()
  const frame = (mesh: T.Object3D) => home.clone().multiply(mesh.matrixWorld)
  const shapes: { geometry: T.BufferGeometry; material: T.Material; cloth?: boolean }[] = []
  const kinds = assort(
    root,
    (node) => node === root || node.visible,
    (mesh) => {
      if (Array.isArray(mesh.material) || mesh instanceof T.InstancedMesh) return
      const geometry = mesh.geometry.clone(),
        { position } = geometry.attributes
      for (let i = 0; i < position.count; i++) {
        mesh.getVertexPosition(i, v)
        position.setXYZ(i, v.x, v.y, v.z)
      }
      geometry.morphAttributes = {}
      geometry.setAttribute('onHead', position.clone())
      shapes.push({ geometry: geometry.applyMatrix4(frame(mesh)), material: atRest(mesh.material) })
    },
  )
  for (const { material, tinted, list } of kinds.values())
    shapes.push({
      // Heads in a crowd have their own material, for the same reason as in likeness.ts.
      material: material.customProgramCacheKey().startsWith('likeness') ? atRest(material) : material,
      cloth: list.some(({ dyed }) => dyed) || !!origins.get(list[0].mesh.material),
      geometry: sew(
        list,
        tinted,
        list.map(() => 0),
        list.map(({ mesh }) => frame(mesh)),
      ),
    })
  return shapes
}

export function figure(root: T.Object3D) {
  let meshes: T.SkinnedMesh[] = [],
    parts: { mesh: T.Mesh; layers: number }[] = [],
    seen: Seen[] = []
  const restless = new Map<T.Object3D, number>()
  let built = false,
    active = false
  function build() {
    built = true
    seen = []
    const kinds = assort(root, (node) => {
      if ((restless.get(node) ?? 0) > 1) return false
      if (node !== root) seen.push({ node, visible: node.visible })
      return node === root || node.visible
    })
    const bones: T.Object3D[] = [],
      inverses: T.Matrix4[] = []
    const plans = [...kinds.values()].map(({ material, tinted, list }) => {
      const slots = list.map(({ mesh }) => {
        const slot = bones.length
        if (mesh instanceof T.SkinnedMesh)
          for (const [i, bone] of mesh.skeleton.bones.entries()) {
            bones.push(bone)
            inverses.push(mesh.skeleton.boneInverses[i].clone().multiply(mesh.bindMatrix))
          }
        else {
          bones.push(mesh)
          inverses.push(still)
        }
        return slot
      })
      return { material, tinted, list, slots }
    })
    if (!bones.length) return
    const skeleton = new T.Skeleton(bones as T.Bone[], inverses)
    for (const { material, tinted, list, slots } of plans) {
      // People of the same cut and cloth share it.
      const key = list
        .map(({ mesh, dyed }, i) =>
          [
            mesh.geometry.uuid,
            slots[i],
            +dyed,
            tinted ? mesh.material.id : '',
            mesh instanceof T.InstancedMesh ? mesh.instanceMatrix.array.join() : '',
          ].join(':'),
        )
        .join('|')
      let g = cut.get(key)
      if (!g) cut.set(key, (g = sew(list, tinted, slots)))
      handOver(g)
      const mesh = new T.SkinnedMesh(g, material)
      mesh.name = 'Person'
      mesh.parent = root
      mesh.receiveShadow = true
      mesh.castShadow = list.some((part) => part.mesh.castShadow)
      if (mesh.castShadow) castSolid(mesh)
      mesh.layers.mask = list[0].mesh.layers.mask
      mesh.bind(skeleton, still)
      // Room for an outstretched arm, a bow or a seat.
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.5)
      meshes.push(mesh)
      for (const part of list) parts.push({ mesh: part.mesh, layers: part.mesh.layers.mask })
    }
    meshes[0].userData.released = () => {
      for (const mesh of meshes) jointed.delete(mesh)
      self.released?.()
    }
  }
  function swap(on: boolean) {
    if (on === active) return
    if (on && !built) build()
    if (on && !meshes.length) return
    active = on
    for (const part of on ? parts : []) part.layers = part.mesh.layers.mask
    for (const mesh of meshes) mesh.layers.mask = parts[0].layers
    if (on) {
      root.children.push(...meshes)
      for (const mesh of meshes) jointed.add(mesh)
    } else {
      for (const mesh of meshes) jointed.delete(mesh)
      const own = new Set<T.Object3D>(meshes)
      root.children = root.children.filter((c) => !own.has(c))
    }
    for (const { mesh, layers } of parts) mesh.layers.mask = on ? 0 : layers
  }
  const self = {
    swap,
    released: undefined as (() => void) | undefined,
    // Something put down or picked up: cut anew. What keeps changing is left out.
    check() {
      if (!built) return
      const changed = seen.filter(({ node, visible }) => node.visible !== visible)
      if (!changed.length) return
      for (const { node } of changed) restless.set(node, (restless.get(node) ?? 0) + 1)
      swap(false)
      if (meshes[0]) meshes[0].skeleton.dispose()
      meshes = []
      parts = []
      built = false
    },
  }
  return self
}
