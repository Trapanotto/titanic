import * as T from 'three'
import { corners, handOver, joinSlowly, paintOf, sharedPaint, type Piece } from './joining.ts'
import { thinnable, thinned, type Thinned } from './thinning.ts'
import { figure, forgetCuts } from './figure.ts'
import { lighter } from './lighter.ts'
import { slumber } from './slumber.ts'
import { castSolid } from './stableShadow.ts'

// The processor is the bottleneck, on a phone as well as on a large computer:
// each separate batch costs it as much as thousands of triangles cost the
// graphics chip, once in the picture and again in every shadow map. So whatever
// stands still within its group is joined into one mesh per finish, and every
// person into one mesh whose joints are bones. The simple picture also makes do
// with fewer facets.
//
// The pieces themselves are kept. If a group of them moves or vanishes, its
// part of the joined mesh is folded away and the pieces return.
let coarse = false
const heavy = () => (coarse ? 9000 : 24000)
const cutting = (g: T.BufferGeometry) => (coarse ? lighter(g) : g)
// A corridor runs the length of the ship. It is joined in stretches, so that
// what lies behind the visitor can still be left out.
const long = 60,
  stretch = 28

type Batch = T.InstancedMesh<T.BufferGeometry, T.Material>
type Joint = { mesh: T.Mesh; index: T.BufferAttribute; model?: Batch }
// A group between the root of a section and its pieces.
type Member = {
  node: T.Object3D
  parent: T.Object3D | null
  position: T.Vector3
  quaternion: T.Quaternion
  scale: T.Vector3
  visible: boolean
  above?: Member
  pieces: Batch[]
  // Where its pieces lie in the joined meshes.
  spans: { mesh: Batch; joint: Joint; start: number; count: number; kept?: T.TypedArray }[]
  out: boolean
}
type Look = {
  mesh: Batch
  member: Member
  material: T.Material
  color: number
  visible: boolean
  sum: number
}

// Pieces lie in the index from the largest to the smallest. Drawing fewer of
// them from farther away is a matter of stopping earlier.
class Chunk implements Thinned {
  readonly mesh: T.Mesh
  private radii: Float32Array
  private ends: Uint32Array
  private sphere: T.Sphere
  constructor(mesh: T.Mesh, radii: Float32Array, ends: Uint32Array) {
    this.mesh = mesh
    this.radii = radii
    this.ends = ends
    this.sphere = mesh.geometry.boundingSphere!
  }
  open() {
    this.cut(this.radii.length)
  }
  private cut(n: number) {
    const { geometry } = this.mesh
    geometry.setDrawRange(0, n ? this.ends[n - 1] : 0)
    geometry.boundingSphere = n ? this.sphere : nowhere
  }
  sort(eyes: T.Vector3[], limit: number, slack: number) {
    toMesh.copy(this.mesh.matrixWorld).invert()
    const spare = slack * toMesh.getMaxScaleOnAxis()
    let away = Infinity
    for (const eye of eyes)
      away = Math.min(away, at.copy(eye).applyMatrix4(toMesh).distanceTo(this.sphere.center))
    const least = limit * Math.max(0, away - this.sphere.radius - spare)
    let low = 0,
      high = this.radii.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (this.radii[mid] > least) low = mid + 1
      else high = mid
    }
    this.cut(low)
  }
}
const nowhere = new T.Sphere(new T.Vector3(), -1e12)
const toMesh = new T.Matrix4(),
  at = new T.Vector3(),
  unmoved = new T.Matrix4(),
  m = new T.Matrix4()

const colour = (material: T.Material) => (material as T.MeshStandardMaterial).color?.getHex() ?? 0

function suits(node: T.Object3D, parent: T.Object3D): node is Batch {
  if (!(node instanceof T.InstancedMesh) || Array.isArray(node.material) || restless.has(node)) return false
  const mesh = node as Batch,
    { geometry: g, material } = mesh
  return !(
    mesh.children.length ||
    (!mesh.visible && mesh.userData.look === undefined) ||
    !mesh.frustumCulled ||
    mesh.instanceColor ||
    mesh.morphTexture ||
    (mesh.instanceMatrix.usage !== T.StaticDrawUsage && !parent.userData.resting) ||
    !g.attributes.normal ||
    !g.attributes.uv ||
    g.attributes.color ||
    material.transparent ||
    // Shaders of our own read the matrix of each piece.
    material instanceof T.ShaderMaterial ||
    (corners(cutting(g)) / 3) * mesh.instanceMatrix.count > heavy() ||
    !mesh.matrix.equals(unmoved)
  )
}
// Tells whether pieces were moved. Their order may change at any time.
function total({ instanceMatrix: { array } }: Batch) {
  let sum = 0
  for (let i = 0; i < array.length; i++) sum += array[i]
  return sum
}
// Pieces that do not stand still, and groups that lead a life of their own.
const restless = new WeakSet<T.Object3D>()
const claimed = new Map<T.Object3D, Section>()
const sections = new Set<Section>()

// Everything at rest below one node, apart from people.
class Section {
  readonly root: T.Object3D
  private joints: Joint[] = []
  private members: Member[] = []
  private looks: Look[] = []
  // Large batches stay as they are, with fewer facets.
  private turned: { mesh: Batch; full: T.BufferGeometry; light: T.BufferGeometry }[] = []
  active = false
  // Set until everything is joined. The pieces stay in the scene meanwhile.
  private steps?: Generator<void, void>
  constructor(root: T.Object3D) {
    this.root = root
    sections.add(this)
    this.steps = this.build()
    this.steps.next()
  }
  get done() {
    return !this.steps
  }
  // Joins until `limit` (as performance.now()) and tells whether all is done.
  work(limit: number) {
    while (this.steps) {
      if (this.steps.next().done) this.steps = undefined
      else if (performance.now() > limit) return false
    }
    return true
  }
  private *build(): Generator<void, void> {
    type Item = Piece & { radius: number; member: Member; mesh: Batch }
    type Plan = { paint: boolean; batches: Set<Batch>; cells: Map<number, Item[]> }
    const plans = new Map<string, Plan>()
    const found: (Look & { matrices: Float32Array })[] = []
    const visit = (node: T.Object3D, base: T.Matrix4, above?: Member) => {
      claimed.set(node, this)
      const member: Member = {
        node,
        parent: node.parent,
        position: node.position.clone(),
        quaternion: node.quaternion.clone(),
        scale: node.scale.clone(),
        visible: node.visible,
        above,
        pieces: [],
        spans: [],
        out: false,
      }
      this.members.push(member)
      for (const child of node.children) {
        if (child instanceof T.InstancedMesh && !(child.material instanceof T.ShaderMaterial)) {
          const full = child.geometry,
            light = cutting(full)
          if (light !== full) this.turned.push({ mesh: child as Batch, full, light })
        }
        if (suits(child, node)) {
          const { array, count } = child.instanceMatrix,
            matrices = new Float32Array(count * 16)
          for (let i = 0; i < count; i++)
            m.fromArray(array, i * 16)
              .premultiply(base)
              .toArray(matrices, i * 16)
          const { material, visible } = child
          found.push({
            mesh: child,
            member,
            matrices,
            material,
            color: colour(material),
            visible,
            sum: total(child),
          })
        } else if (
          child.visible &&
          !(child as T.Mesh).isMesh &&
          !(child as T.Light).isLight &&
          !child.userData.role &&
          !child.userData.section &&
          !child.userData.figure &&
          !restless.has(child) &&
          !claimed.has(child)
        ) {
          child.updateMatrix()
          visit(child, base.clone().multiply(child.matrix), member)
        }
      }
    }
    visit(this.root, new T.Matrix4())
    yield
    let least = Infinity,
      most = -Infinity
    for (const { matrices } of found)
      for (let i = 12; i < matrices.length; i += 16) {
        least = Math.min(least, matrices[i])
        most = Math.max(most, matrices[i])
      }
    const split = most - least > long
    for (const { mesh, member, matrices } of found) {
      const { material } = mesh,
        geometry = cutting(mesh.geometry),
        paint = paintOf(material)
      const key = [
        paint?.key ?? material.uuid,
        mesh.layers.mask,
        mesh.userData.look ?? '',
        mesh.userData.beacon ?? '',
        mesh.castShadow,
        mesh.receiveShadow,
      ].join('|')
      let plan = plans.get(key)
      if (!plan) plans.set(key, (plan = { paint: !!paint, batches: new Set(), cells: new Map() }))
      plan.batches.add(mesh)
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      const size = geometry.boundingSphere!.radius
      for (let at = 0; at < matrices.length; at += 16) {
        const cell = split ? Math.floor(matrices[at + 12] / stretch) : 0
        const list = plan.cells.get(cell) ?? []
        plan.cells.set(cell, list)
        const radius = size * m.fromArray(matrices, at).getMaxScaleOnAxis()
        list.push({ geometry, matrices, at, paint, radius, member, mesh })
      }
    }
    const kept = new Set<Batch>()
    for (const { paint, batches, cells } of plans.values()) {
      // A single batch is already one draw.
      if (batches.size < 2) continue
      const [model] = batches
      for (const pieces of cells.values()) {
        pieces.sort((a, b) => b.radius - a.radius)
        const g = yield* joinSlowly(pieces, paint)
        handOver(g)
        const mesh = new T.Mesh(
          g,
          paint
            ? sharedPaint(pieces[0].paint!.key, model.material as unknown as T.MeshStandardMaterial)
            : model.material,
        )
        mesh.name = 'Zusammengefasst'
        mesh.parent = this.root
        mesh.layers.mask = model.layers.mask
        mesh.matrixAutoUpdate = false
        mesh.receiveShadow = model.receiveShadow
        mesh.castShadow = model.castShadow
        if (mesh.castShadow) castSolid(mesh)
        mesh.userData.unique = true
        const joint: Joint = {
          mesh,
          index: g.index!,
          model: model.userData.look === undefined ? undefined : model,
        }
        let end = 0
        const ends = Uint32Array.from(pieces, ({ geometry, member, mesh }) => {
          const count = corners(geometry)
          member.spans.push({ mesh, joint, start: end, count })
          return (end += count)
        })
        if (!model.userData.beacon)
          mesh.userData.chunk = new Chunk(
            mesh,
            Float32Array.from(pieces, (p) => p.radius),
            ends,
          )
        this.joints.push(joint)
      }
      for (const mesh of batches) kept.add(mesh)
    }
    yield
    for (const { matrices: _, ...look } of found) {
      const { mesh, member } = look
      if (!kept.has(mesh)) continue
      member.pieces.push(mesh)
      this.looks.push(look)
      // Moved or removed while the joining was under way.
      if (total(mesh) === look.sum || Math.abs(total(mesh) - look.sum) < 1e-3) {
        if (member.node.children.includes(mesh)) continue
        this.drop(look, true)
      } else this.drop(look)
    }
    // A group stays if it, or any group below it, has something joined.
    const useful = new Set<Member>()
    for (const member of this.members)
      if (member.pieces.length)
        for (let at: Member | undefined = member; at && !useful.has(at); at = at.above) useful.add(at)
    this.members = this.members.filter((member) => {
      if (useful.has(member)) return true
      claimed.delete(member.node)
      return false
    })
    if (this.joints.length) this.joints[0].mesh.userData.released = () => this.close(true)
  }
  // Takes the pieces of a group out of the scene, or puts them back.
  private lift({ node, pieces }: Member, away: boolean) {
    if (away) {
      const gone = new Set<T.Object3D>(pieces)
      node.children = node.children.filter((c) => !gone.has(c))
    } else for (const mesh of pieces) if (!node.children.includes(mesh)) node.children.push(mesh)
    for (const mesh of pieces) {
      if (mesh.instanceMatrix.usage !== T.StaticDrawUsage) continue
      if (away) {
        // Restores the order of the pieces, and tells when one is moved.
        thinnable(mesh, false)
        mesh.setMatrixAt = (i, matrix) => {
          this.drop(this.looks.find((look) => look.mesh === mesh)!)
          return mesh.setMatrixAt(i, matrix)
        }
      } else {
        delete (mesh as Partial<T.InstancedMesh>).setMatrixAt
        if (!mesh.userData.beacon) thinnable(mesh)
      }
    }
  }
  private fold({ spans }: Member, away: boolean, only?: Batch) {
    for (const span of spans) {
      const { start, count } = span,
        { index } = span.joint
      if (only && span.mesh !== only) continue
      if (away) {
        span.kept = index.array.slice(start, start + count)
        index.array.fill(0, start, start + count)
      } else index.array.set(span.kept!, start)
      index.addUpdateRange(start, count)
      index.needsUpdate = true
    }
  }
  // A single piece leaves for good.
  private drop({ mesh, member }: Look, gone = false) {
    restless.add(mesh)
    if (!member.out) {
      this.fold(member, true, mesh)
      if (this.active && !gone) this.lift({ ...member, pieces: [mesh] }, false)
    }
    member.pieces = member.pieces.filter((other) => other !== mesh)
    member.spans = member.spans.filter((span) => span.mesh !== mesh)
    this.looks = this.looks.filter((look) => look.mesh !== mesh)
  }
  private below(member: Member) {
    return this.members.filter((other) => {
      for (let at: Member | undefined = other; at; at = at.above) if (at === member) return true
      return false
    })
  }
  // The group and all below it leave for good. They form a section of their own.
  private evict(member: Member, gone = false) {
    const leaving = this.below(member)
    this.members = this.members.filter((other) => !leaving.includes(other))
    this.looks = this.looks.filter((look) => !leaving.includes(look.member))
    for (const other of leaving) {
      claimed.delete(other.node)
      if (!other.out) {
        this.fold(other, true)
        if (this.active) this.lift(other, false)
      }
      if (gone) for (const mesh of other.pieces) mesh.dispose()
    }
  }
  close(gone = false) {
    if (!sections.delete(this)) return
    this.steps = undefined
    this.show(false)
    for (const { node } of this.members) if (claimed.get(node) === this) claimed.delete(node)
    if (gone) for (const { mesh } of this.looks) mesh.dispose()
    for (const { mesh } of this.joints) mesh.geometry.dispose()
  }
  show(on: boolean) {
    if (on === this.active) return
    this.active = on
    for (const { mesh, full, light } of this.turned) mesh.geometry = on ? light : full
    for (const member of this.members) if (!member.out) this.lift(member, on)
    if (on) this.root.children.push(...this.joints.map((j) => j.mesh))
    else {
      const own = new Set<T.Object3D>(this.joints.map((j) => j.mesh))
      this.root.children = this.root.children.filter((c) => !own.has(c))
    }
    for (const { mesh } of this.joints) {
      const { chunk } = mesh.userData
      if (!chunk) continue
      if (on) thinned.add(chunk)
      else thinned.delete(chunk)
    }
    // Something may have stirred since the pieces were read.
    if (on) {
      this.follow()
      this.check()
    }
  }
  // Before every picture: has anything stirred?
  follow(): void {
    if (!this.active) return
    for (const member of this.members) {
      const { node, above } = member
      const { resting } = node.userData
      if (resting && resting() === member.out) {
        member.out = !member.out
        this.fold(member, member.out)
        this.lift(member, !member.out)
      }
      if (!above) continue
      const gone = node.parent !== member.parent
      if (
        gone ||
        node.visible !== member.visible ||
        !node.position.equals(member.position) ||
        !node.quaternion.equals(member.quaternion) ||
        !node.scale.equals(member.scale)
      ) {
        if (!gone) restless.add(node)
        this.evict(member, gone)
        return this.follow()
      }
    }
    // Decks that are out of sight are hidden piece by piece.
    for (const { mesh, model } of this.joints) if (model) mesh.visible = model.visible
  }
  // Less often: has a piece been hidden or repainted?
  check() {
    for (const look of [...this.looks]) {
      const { mesh, material, color, visible } = look
      if (
        mesh.material === material &&
        colour(material) === color &&
        (mesh.visible === visible || mesh.userData.look !== undefined)
      )
        continue
      this.drop(look)
    }
  }
  get empty() {
    return !this.joints.length && !this.turned.length
  }
}

let barren = new WeakMap<T.Object3D, number>()
const figures = new Map<T.Object3D, ReturnType<typeof figure>>()

// People who never leave their seats are joined at every setting.
export function tailored(node: T.Object3D) {
  let person = figures.get(node)
  if (!person) {
    figures.set(node, (person = figure(node)))
    person.released = () => figures.delete(node)
  }
  return person
}

// Rooms with a scene of their own, seen through a window. They come and go.
const beyond = new Set<T.Object3D>()
let tidy: ((root: T.Object3D) => unknown) | undefined
export function joinBeyond(root: T.Object3D) {
  beyond.add(root)
  tidy?.(root)
}
export function leaveBeyond(root: T.Object3D) {
  beyond.delete(root)
}

export function stillLife() {
  let on = false,
    beat = 0
  // Joins what is shown below `root` and tells whether all of it is done.
  // `patience` in milliseconds.
  function fit(root: T.Object3D, patience = Infinity) {
    if (!on) return true
    const limit = performance.now() + patience
    let complete = true
    const visit = (node: T.Object3D) => {
      if (performance.now() > limit) {
        complete = false
        return
      }
      if (node.userData.figure) {
        const person = tailored(node)
        person.check()
        person.swap(true)
        return
      }
      if (
        !claimed.has(node) &&
        node.children.length &&
        !node.userData.role &&
        !(node as T.Mesh).isMesh &&
        barren.get(node) !== node.children.length
      )
        new Section(node)
      const section = claimed.get(node)
      if (section?.root === node) {
        if (!section.work(limit)) complete = false
        else if (section.empty) {
          // Nothing to gain here until something is added.
          section.close()
          barren.set(node, node.children.length)
        } else section.show(true)
      }
      // A person changes between two levels of detail. Both are needed soon.
      for (const child of [...node.children])
        if (child.visible || (node.userData.role && child.userData.figure)) visit(child)
    }
    visit(root)
    return complete
  }
  tidy = fit
  function release(root?: T.Object3D) {
    const below = (node: T.Object3D | null) => {
      for (; node; node = node.parent) if (node === root) return true
      return false
    }
    for (const section of sections) if (!root || below(section.root)) section.show(false)
    for (const [node, person] of figures) if (!root || below(node)) person.swap(false)
  }
  // Phones take the graphics context away from pages in the background.
  function renew() {
    release()
    for (const section of [...sections]) section.close()
    figures.clear()
    forgetCuts()
  }
  return {
    fit,
    release,
    renew,
    // Before every picture.
    update(roots: T.Object3D[], simple: boolean) {
      if (!on || simple !== coarse) {
        // Every shape is cut anew for the other picture.
        release()
        for (const section of [...sections]) section.close()
        barren = new WeakMap()
        coarse = simple
        on = true
        slumber(true)
      }
      for (const section of sections) section.follow()
      const limit = performance.now() + 2
      for (const section of sections) if (!section.done && !section.work(limit)) break
      if (beat++ % 10) return
      for (const section of [...sections]) if (section.active) section.check()
      for (const root of roots) if (root.visible) fit(root, 2)
      if (roots.length) for (const root of beyond) fit(root, 1)
    },
  }
}
