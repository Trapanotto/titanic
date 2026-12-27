import * as T from 'three'

// Fittings are drawn as batches that run the length of a corridor or a hall.
// The graphics card used to draw every cup and hinge in them, even those that
// cover less than a pixel at the far end. Here each batch keeps the pieces
// that can be seen from any current viewpoint at its front and draws only
// those. An empty batch is not submitted at all.
//
// Views through doors, windows and mirrors have viewpoints of their own, so a
// piece stays as long as one of them is near enough.
const stroll = 1.6
let slack = stroll
const lifetime = 1500
const nowhere = new T.Sphere(new T.Vector3(), -1e12)

export interface Thinned {
  readonly mesh: T.Object3D
  sort(eyes: T.Vector3[], limit: number, slack: number): void
  open(): void
}

class Batch implements Thinned {
  private reach?: Float32Array
  private order?: Uint32Array
  private sphere?: T.Sphere
  private largest = 0
  private smallest = Infinity
  readonly mesh: T.InstancedMesh
  constructor(mesh: T.InstancedMesh) {
    this.mesh = mesh
    // Anything that is about to move a piece finds the original order again.
    mesh.setMatrixAt = (i, m) => {
      this.retire()
      return mesh.setMatrixAt(i, m)
    }
    // Reading leaves the batch alone. Three reads all pieces for its bounds.
    mesh.getMatrixAt = (i, m) => {
      const at = this.order ? this.order.indexOf(i) : i
      m.fromArray(mesh.instanceMatrix.array, at * 16)
      return m
    }
    mesh.addEventListener('dispose', this.forget)
    thinned.add(this)
    own.set(mesh, this)
  }
  private forget = () => {
    thinned.delete(this)
    own.delete(this.mesh)
    this.mesh.removeEventListener('dispose', this.forget)
  }
  retire() {
    const { mesh, order } = this
    this.forget()
    delete (mesh as Partial<T.InstancedMesh>).setMatrixAt
    delete (mesh as Partial<T.InstancedMesh>).getMatrixAt
    if (!order) return
    const sorted = mesh.instanceMatrix.array.slice()
    order.forEach((from, i) => mesh.instanceMatrix.array.set(sorted.subarray(i * 16, i * 16 + 16), from * 16))
    this.count(order.length)
    mesh.instanceMatrix.needsUpdate = true
  }
  // Every piece, in whatever order they lie.
  open() {
    if (this.order && this.mesh.count !== this.order.length) this.count(this.order.length)
  }
  private count(n: number) {
    const { mesh } = this
    mesh.count = n
    if (!n) mesh.boundingSphere = nowhere
    else if (mesh.boundingSphere === nowhere) mesh.boundingSphere = this.sphere!
  }
  private measure() {
    const { mesh } = this,
      { geometry: g } = mesh,
      n = mesh.count
    if (!g.boundingSphere) g.computeBoundingSphere()
    if (!mesh.boundingSphere) mesh.computeBoundingSphere()
    this.sphere = mesh.boundingSphere!
    this.reach = new Float32Array(n * 4)
    this.order = Uint32Array.from({ length: n }, (_, i) => i)
    const matrix = new T.Matrix4(),
      ball = new T.Sphere()
    for (let i = 0; i < n; i++) {
      ball.copy(g.boundingSphere!).applyMatrix4(matrix.fromArray(mesh.instanceMatrix.array, i * 16))
      this.reach.set([ball.center.x, ball.center.y, ball.center.z, ball.radius], i * 4)
      this.largest = Math.max(this.largest, ball.radius)
      this.smallest = Math.min(this.smallest, ball.radius)
    }
  }
  // `eyes` in world space, `limit` as radius over distance.
  sort(eyes: T.Vector3[], limit: number) {
    const { mesh } = this
    if (mesh.instanceMatrix.usage !== T.StaticDrawUsage || !mesh.frustumCulled || mesh.instanceColor) {
      this.retire()
      return
    }
    if (!this.reach) this.measure()
    const reach = this.reach!,
      order = this.order!,
      n = order.length,
      sphere = this.sphere!
    toBatch.copy(mesh.matrixWorld).invert()
    const scale = toBatch.getMaxScaleOnAxis(),
      spare = slack * scale
    let all = false,
      none = true
    near.length = 0
    for (const eye of eyes) {
      const p = local[near.length].copy(eye).applyMatrix4(toBatch),
        d = p.distanceTo(sphere.center)
      if (this.smallest > limit * (d + sphere.radius - spare)) all = true
      if (this.largest > limit * (d - sphere.radius - spare)) {
        none = false
        near.push(p)
      }
    }
    if (all || none) return this.count(all ? n : 0)
    const wanted = (i: number) => {
      const o = i * 4,
        x = reach[o],
        y = reach[o + 1],
        z = reach[o + 2],
        far = reach[o + 3] / limit + spare
      for (const p of near) if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < far * far) return true
      return false
    }
    // Swap wanted pieces to the front, in place.
    const matrices = mesh.instanceMatrix.array
    let front = 0,
      back = n - 1,
      moved = false
    for (;;) {
      while (front <= back && wanted(front)) front++
      while (front < back && !wanted(back)) back--
      if (front >= back) break
      for (let k = 0; k < 16; k++) {
        const v = matrices[front * 16 + k]
        matrices[front * 16 + k] = matrices[back * 16 + k]
        matrices[back * 16 + k] = v
      }
      for (let k = 0; k < 4; k++) {
        const v = reach[front * 4 + k]
        reach[front * 4 + k] = reach[back * 4 + k]
        reach[back * 4 + k] = v
      }
      const v = order[front]
      order[front] = order[back]
      order[back] = v
      moved = true
      front++
      back--
    }
    this.count(front)
    if (moved) mesh.instanceMatrix.needsUpdate = true
  }
}
// Joined rooms take part as well, see stillLife.ts.
export const thinned = new Set<Thinned>()
const own = new WeakMap<T.InstancedMesh, Batch>()
const toBatch = new T.Matrix4()
const near: T.Vector3[] = []
const local = Array.from({ length: 24 }, () => new T.Vector3())

export function thinnable(mesh: T.InstancedMesh, on = true) {
  if (!on) own.get(mesh)?.retire()
  else if (mesh.count && !own.has(mesh)) new Batch(mesh)
}

// `limit` is read for every picture: half the smallest size worth drawing,
// as a share of the distance. `pace` is how far the viewer may come before the
// batches are sorted again.
export function thinOut(renderer: T.WebGLRenderer, limit: () => number, pace = () => stroll) {
  const draw = renderer.render.bind(renderer)
  let eyes: { at: T.Vector3; seen: number }[] = []
  let sweep = 0
  let points: T.Vector3[] = []
  let epoch = 0,
    sorted = -1,
    used = 0
  const eye = new T.Vector3()
  let pending: Thinned[] = [],
    tries = 0
  const shown = (node: T.Object3D | null, scene: T.Object3D) => {
    for (; node; node = node.parent) {
      if (!node.visible) return false
      if (node === scene) return true
    }
    return false
  }
  renderer.render = (scene, camera) => {
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld()
    if (camera instanceof T.PerspectiveCamera) {
      if (!camera.parent && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld()
      const now = performance.now(),
        size = limit()
      if (slack !== pace()) {
        slack = pace()
        eyes = []
      }
      eye.setFromMatrixPosition(camera.matrixWorld)
      // Half the slack for the viewpoint, the rest for batches that move.
      const known = eyes.find((e) => e.at.distanceToSquared(eye) < (slack / 2) ** 2)
      if (known) known.seen = now
      // When walking stops, old viewpoints must still expire. Sweep them
      // together so stopping does not sort the entire ship once per step.
      if (!known || (eyes.length > 1 && now >= sweep)) {
        const count = eyes.length
        eyes = eyes.filter((e) => now - e.seen < lifetime)
        if (!known) {
          if (eyes.length === local.length) {
            let oldest = 0
            for (let i = 1; i < eyes.length; i++) if (eyes[i].seen < eyes[oldest].seen) oldest = i
            eyes.splice(oldest, 1)
          }
          eyes.push({ at: eye.clone(), seen: now })
        }
        sweep = now + lifetime
        if (!known || count !== eyes.length) epoch++
      }
      if (size !== used) {
        used = size
        epoch++
      }
      if (epoch !== sorted) {
        points = eyes.map((e) => e.at)
        sorted = epoch
        tries = slack > stroll ? 4 : 12
        pending = [...thinned]
      }
      // Rooms take turns within one picture. What is hidden from this view may
      // be shown in the next, so it is asked for a while. Until then it is
      // complete, which is never wrong, only slower.
      if (tries && tries--)
        pending = pending.filter((batch) => {
          if (!thinned.has(batch)) return false
          if (!shown(batch.mesh, scene)) {
            batch.open()
            return tries > 0
          }
          batch.sort(points, size, slack)
          return false
        })
    }
    paint(scene, camera)
  }
  function paint(scene: T.Object3D, camera: T.Camera) {
    // The matrices are fresh. Three need not compute them a second time.
    const automatic = scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate = false
    try {
      draw(scene, camera)
    } finally {
      scene.matrixWorldAutoUpdate = automatic
    }
  }
}
