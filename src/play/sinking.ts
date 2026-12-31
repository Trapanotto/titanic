/**
 * The end, seen from the water: calm, distant shots of about seventy seconds.
 * The hull is split by dividing the triangle lists of the ship's own meshes; vertices are shared, nothing is copied.
 */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import { DECK, FUNNELS, FUNNEL } from '../core/plan.ts'
import { BOATS, BREAK } from '../world/deck.ts'
import { curve, free, smooth } from './night-stage.ts'
import { Cloud, lifeboat } from './night-fx.ts'

const RAD = Math.PI / 180
/** Seconds: bow down °, to starboard °, metres deeper. */
const TRIM = [[0, 7.5, -3, 4.4], [12, 9.6, -3.4, 6], [22, 13, -3, 7.8], [31, 18.5, -2, 9], [37, 22.5, -1.2, 9.6], [39, 23.2, -1, 9.8]] as const
const T_DARK = 34.5, T_BREAK = 38.2, T_GONE = 64.5
/** Seconds after the break: angle °, height of the pivot (x -78, waterline) in metres, yaw °. */
const STERN = [[0, 23.2, 20.9, 0], [4.6, 7, 3.2, 1], [8, 8.5, 2.2, 3], [13, 30, 1.5, 8], [18, 58, -4, 14], [21, 66, -14, 17], [26.3, 71, -66, 20]] as const
const BOW = [[0, 23.2, 0], [5, 33, 26], [10, 46, 80]] as const

/** time, position, look-at (world), horizontal view ° */
type Shot = readonly [number, readonly [number, number, number], readonly [number, number, number], readonly [number, number, number], readonly [number, number, number], number]
const SHOTS: Shot[] = [
  // from the boat, off the port bow
  [0, [148, 2.1, -118], [143, 2.3, -126], [34, 13, 0], [28, 14, 0], 62],
  // along the side: the water at the first funnel
  [10.5, [66, 6.5, -92], [58, 6.2, -98], [42, 14, 0], [36, 14, 4], 58],
  // under the stern
  [20.5, [-196, 4.2, -88], [-190, 3.6, -100], [-88, 21, 0], [-84, 27, 0], 62],
  // broadside: darkness, the break
  [30, [-16, 3.4, -205], [-26, 3.2, -212], [-22, 21, 0], [-40, 20, 0], 68],
  // among the boats
  [46.5, [-44, 2.3, -186], [-52, 2.5, -190], [-72, 25, 0], [-76, 25, 0], 56],
  // the stars
  [T_GONE + 1.5, [-52, 2.5, -190], [-54, 2.7, -192], [-76, 16, 0], [-84, 52, 0], 64],
]
export const SINKING_LENGTH = 74

export class Sinking {
  t = 0
  done = false
  private ctx: Ctx
  private bow = new T.Group()
  private stern = new T.Group()
  private funnel = new T.Group()
  private torn: T.Mesh[] = []
  private root = new T.Group()
  private boats: { g: T.Group; x: number; z: number; yaw: number; k: number }[] = []
  private clouds: Cloud[] = []
  private m = new T.Matrix4()
  private e = new T.Euler()
  private look = new T.Vector3()
  private fired = new Set<string>()

  constructor(ctx: Ctx) { this.ctx = ctx; this.root.name = 'sinking' }

  /** Divide the ship. Yields between meshes. */
  *build(): Generator<void> {
    const { ctx, root } = this, { world } = ctx
    for (const g of [this.bow, this.stern, this.funnel]) { g.matrixAutoUpdate = false; root.add(g) }
    this.funnel.matrixAutoUpdate = true
    const base = FUNNELS[0], foot = 22.4
    this.funnel.position.set(base, foot, 0)
    this.bow.add(this.funnel)
    const inverse = new T.Matrix4().copy(world.ship.matrixWorld).invert(), rel = new T.Matrix4(), box = new T.Box3(), off = new T.Matrix4().makeTranslation(-base, -foot, 0)
    const inFunnel = (x: number, y: number, z: number) => {
      // Height along the raked axis, just above the casing collar, so the cut follows one ring.
      if ((y - DECK.boat - 2.9) * Math.cos(FUNNEL.rake) - (x - base) * Math.sin(FUNNEL.rake) < 0.8) return false
      const cx = base - FUNNEL.rake * (y - 19)
      return ((x - cx) / (FUNNEL.rx + 1.1)) ** 2 + (z / (FUNNEL.rz + 1.1)) ** 2 < 1
    }
    // Its stays go with it: long thin triangles that reach high up beside the funnel.
    const w = new T.Vector3()
    let P: T.BufferAttribute
    const stay = (...k: number[]) => {
      if (v.x < 37 || v.x > 68) return false
      let top = -99, all = true
      for (const i of k) { w.fromBufferAttribute(P, i).applyMatrix4(rel); top = Math.max(top, w.y); all &&= w.x > 30 && w.x < 72 && w.y < 46 }
      return all && top > 27
    }
    const put = (src: T.Mesh, to: T.Group, index: T.BufferAttribute | null) => {
      const o = src.clone(false) as T.Mesh
      if (index) {
        const g = new T.BufferGeometry()
        for (const [k, a] of Object.entries(src.geometry.attributes)) g.setAttribute(k, a)
        g.setIndex(index)
        g.boundingSphere = src.geometry.boundingSphere; g.boundingBox = src.geometry.boundingBox
        o.geometry = g; o.userData = { borrowed: true }
      } else o.userData = { shared: true }
      o.matrixAutoUpdate = false
      o.matrix.copy(rel)
      if (to === this.funnel) o.matrix.premultiply(off)
      to.add(o)
      return o
    }
    const v = new T.Vector3(), gone = BOATS.filter(b => !b.name)
    const deck = world.zones.get('deck')!, parts = deck.builder.parts
    const under = (o: T.Object3D, p?: T.Object3D) => { for (let q: T.Object3D | null = o; q; q = q.parent) if (p && q === p) return true; return false }
    for (const id of ['deck', 'bridge'] as const) {
      const zone = world.zones.get(id)
      // The deck brings its own outside view of the bridge.
      if (!zone || (id === 'bridge' && parts.bridgeShell)) continue
      const list: T.Mesh[] = []
      zone.group.updateMatrixWorld(true)
      zone.group.traverse(o => { const m = o as T.Mesh; if (m.isMesh && !/^(davits|falls|smoke)$/.test(m.name)) list.push(m) })
      for (const o of list) {
        rel.multiplyMatrices(inverse, o.matrixWorld)
        if (under(o, parts.breakF) || under(o, parts.breakS)) { const m = put(o, under(o, parts.breakF) ? this.bow : this.stern, null); m.visible = false; this.torn.push(m); continue }
        // By now every boat has left.
        if (BOATS.some(b => b.name && under(o, parts[b.name])) || under(o, parts.davits) || under(o, parts.boatD)) continue
        const g = o.geometry, I = g.index
        P = g.attributes.position as T.BufferAttribute
        if (!g.boundingBox) g.computeBoundingBox()
        box.copy(g.boundingBox!).applyMatrix4(rel)
        const stack = box.max.y > foot + 3 && box.max.x > base - 8 && box.min.x < base + 5
        const row = box.max.y > DECK.boat + 1 && gone.some(b => box.max.x > b.x - 5 && box.min.x < b.x + 5)
        const near = !parts.stern && box.min.x < BREAK && box.max.x > BREAK
        const half = parts.stern ? under(o, parts.stern) : (box.min.x + box.max.x) / 2 < BREAK
        if ((!near && !stack && !row) || !I || (o as unknown as T.InstancedMesh).isInstancedMesh) { put(o, half ? this.stern : this.bow, null); continue }
        const A = P.count > 65535 ? Uint32Array : Uint16Array, out = [new A(I.count), new A(I.count), new A(I.count)], n = [0, 0, 0]
        for (let i = 0; i < I.count; i += 3) {
          const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2)
          v.set((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getY(a) + P.getY(b) + P.getY(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3).applyMatrix4(rel)
          const z = Math.abs(v.z)
          if (row && v.y > DECK.boat + 0.12 && v.y < DECK.boat + 3.4 && z > 10.8 && z < 13.75 && gone.some(b => Math.abs(b.x - v.x) < 4.9 && b.z * v.z > 0)) continue
          const s = near && v.x < BREAK ? 1 : stack && (inFunnel(v.x, v.y, v.z) || stay(a, b, c)) ? 2 : half && !near ? 1 : 0
          out[s][n[s]++] = a; out[s][n[s]++] = b; out[s][n[s]++] = c
          if (i % 45000 === 44997) yield
        }
        ;[this.bow, this.stern, this.funnel].forEach((to, s) => { if (n[s]) put(o, to, n[s] === I.count ? null : new T.BufferAttribute(out[s].slice(0, n[s]), 1)) })
        yield
      }
    }
    yield
    // Boats scattered to port; a few in the foreground of the last shots.
    const spots: [number, number, number][] = [[-58, -152, 0.5], [-88, -140, 2.6], [-26, -168, -0.4], [108, -84, 2.3], [60, -160, 1.2], [-150, -122, 0.2], [132, -150, 2.9]]
    const n = [4, 5, 7, 7][ctx.q.tier]
    for (let i = 0; i < n; i++) {
      const { g } = lifeboat(ctx, 12 + ((i * 5) % 7), i + 4)
      root.add(g); this.boats.push({ g, x: spots[i][0], z: spots[i][1], yaw: spots[i][2], k: i })
      yield
    }
    const c = (o: ConstructorParameters<typeof Cloud>[2]) => { const a = new Cloud(ctx, root, o); this.clouds.push(a); return a }
    c({ n: 150, spread: [11, 7, 8], rise: 2.4, size: 6, life: 9, fall: 0.25, alpha: 0.34 })
    c({ n: 220, spread: [13, 12, 15], rise: 1.6, size: 8, life: 12, fall: 0.12, alpha: 0.3, seed: 9 })
    c({ n: 200, spread: [46, 2.5, 18], rise: 0.6, size: 7, life: 12, fall: 0.07, alpha: 0.3, seed: 21 })
    void ctx.renderer.compileAsync(root, ctx.camera, ctx.scene).catch(() => {})
  }

  start(from = 0) {
    this.t = from; this.done = false
    this.ctx.world.only = []
    this.ctx.scene.add(this.root)
    this.ctx.player.camera = cam => this.camera(cam)
    this.update(0)
  }
  private once(name: string, t: number, fn: () => void) { if (this.t >= t && !this.fired.has(name)) { this.fired.add(name); fn() } }
  private place(g: T.Group, trim: number, heel: number, yaw: number, y: number, pivot = 0, x = pivot) {
    this.m.makeRotationFromEuler(this.e.set(heel * RAD, yaw * RAD, -trim * RAD, 'YZX'))
    g.matrix.makeTranslation(-pivot, 0, 0).premultiply(this.m).premultiply(this.m.makeTranslation(x, y, 0))
    g.matrixWorldNeedsUpdate = true
  }

  /** Returns the shot index change for a soft cut. */
  update(dt: number) {
    const { ctx } = this
    this.t += dt
    const t = this.t
    const [trim, heel, sink] = curve(TRIM, Math.min(t, T_BREAK), false)
    // Keep the ship's own attitude for whatever still refers to it (sea, reflections).
    ctx.world.pose.trim = trim * RAD; ctx.world.pose.heel = heel * RAD; ctx.world.pose.sink = sink
    const b = t - T_BREAK
    // The sea's painted reflection knows only the whole ship; mirrored devices see the halves themselves.
    if (b > 0) ctx.world.pose.sink = 400
    if (b < 0) { this.place(this.bow, trim, heel, 0, -sink); this.place(this.stern, trim, heel, 0, -sink) }
    else {
      for (const g of this.torn) g.visible = true
      const [a, d] = curve(BOW, b, false); this.place(this.bow, a, heel, 0, -sink - d)
      const [s, y, w] = curve(STERN, b, b > 4.6), first = b < 4.6 ? smooth(b / 4.6) : 1
      if (b < 4.6) { const k = first * first; this.place(this.stern, T.MathUtils.lerp(23.2, 7, k), -1 + 3 * k, k, T.MathUtils.lerp(20.9, 3.2, k), -78, -78 * Math.cos(23.2 * RAD) + k * 3) }
      else this.place(this.stern, s, 2 + Math.max(0, b - 8) * 0.7, w, y, -78, -78 * Math.cos(23.2 * RAD) + 3)
      this.bow.visible = b < 10; this.stern.visible = t < T_GONE + 1.5
    }
    // The first funnel leans over to starboard and is gone.
    const f = Math.max(0, t - 13.2), lean = Math.min(1.75, 0.012 * f + 0.075 * f * f)
    this.funnel.rotation.set(lean, 0, -lean * 0.22)
    this.funnel.position.y = 22.4 - Math.max(0, f - 3.6) ** 2 * 3
    this.funnel.visible = f < 7
    // The dynamo crew kept the lamps burning until minutes before the end.
    const waver = 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3)
    let p = 1 - 0.28 * smooth((t - 14) / 14)
    if (t > 29) p *= 1 - 0.45 * smooth((t - 29) / 4) * waver
    if (t > T_DARK) { const k = t - T_DARK; p = k < 0.35 ? 0.12 : k < 0.75 ? 0.5 : k < 0.95 ? 0.05 : Math.max(0, 0.16 * (1 - (k - 0.95) / 1.5)) }
    shared.uPower.value = p
    const [c1, c2, c3] = this.clouds, s = ctx.sound
    this.once('creak', 11.5, () => s.play('creak', { volume: 0.7 }))
    this.once('snap', 13.2, () => s.play('snap', { volume: 0.6 }))
    this.once('funnel', 17.4, () => { s.play('splash', { volume: 0.8 }); c1.start(47, 0, 22) })
    this.once('groan', 25, () => s.play('creak', { volume: 0.8 }))
    this.once('creak2', 34, () => s.play('creak', { volume: 1 }))
    this.once('break', T_BREAK - 0.15, () => { s.play('impact', { volume: 0.8 }); s.play('snap', { volume: 0.8 }); c2.start(-20, 0, 0) })
    this.once('fall', T_BREAK + 3.9, () => { s.play('splash', { volume: 0.9 }); c3.start(-70, 0, 0) })
    this.once('rise', T_BREAK + 12, () => s.play('creak', { volume: 0.5 }))
    this.once('last', T_GONE - 3, () => c1.start(-74, 0, 0))
    this.once('elegy', T_GONE - 8, () => s.music('elegy'))
    for (const c of this.clouds) c.update(dt)
    for (const o of this.boats) {
      const w = ctx.time * 0.5 + o.k * 2.1, d = t * 0.07
      o.g.position.set(o.x - Math.cos(o.yaw) * d, 0.06 * Math.sin(w) + (ctx.sea.height(o.x, o.z) || 0), o.z - d * 0.6)
      o.g.rotation.set(0.02 * Math.sin(w * 1.3), o.yaw + 0.03 * Math.sin(w * 0.4), 0.012 * Math.sin(w * 0.9))
    }
    if (t >= SINKING_LENGTH) this.done = true
  }

  /** Index of the running shot. */
  get shot() { let k = 0; while (k < SHOTS.length - 1 && this.t >= SHOTS[k + 1][0]) k++; return k }
  /** Darkness of the soft cut between shots, 0..1. */
  get veil() {
    let v = 0
    for (let i = 1; i < SHOTS.length - 1; i++) v = Math.max(v, 1 - Math.abs(this.t - SHOTS[i][0]) / 0.38)
    return Math.max(0, v)
  }
  private camera(cam: T.PerspectiveCamera) {
    const k = this.shot, s = SHOTS[k], end = SHOTS[k + 1]?.[0] ?? SINKING_LENGTH + 6
    const u = smooth((this.t - s[0]) / (end - s[0]) * 0.94 + 0.03), tall = Math.max(1, 1.25 / cam.aspect)
    cam.position.set(...s[1]).lerp(this.look.set(...s[2]), u)
    this.look.set(...s[3]).lerp(new T.Vector3(...s[4]), u)
    // Upright screens see less to the sides: step back a little and open the lens.
    if (tall > 1) { const y = cam.position.y; cam.position.sub(this.look).multiplyScalar(Math.min(1.45, 1 + (tall - 1) * 0.42)).add(this.look); cam.position.y = y }
    cam.position.y += 0.05 * Math.sin(this.ctx.time * 0.6)
    const fov = Math.min(74, (2 * Math.atan(Math.tan((s[5] * RAD) / 2) / cam.aspect)) / RAD)
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix() }
    cam.up.set(0, 1, 0)
    cam.lookAt(this.look)
  }
  dispose() {
    this.ctx.player.camera = null
    // Meshes that still use the ship's geometry are only detached.
    for (const g of [this.bow, this.stern, this.funnel]) for (const o of [...g.children]) if (o.userData.shared) o.removeFromParent()
    free(this.root); this.root.removeFromParent()
    dispatchEvent(new Event('resize'))
  }
}
