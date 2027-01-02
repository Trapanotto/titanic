/** Three invented constellations to trace with the eyes, and the sheet that keeps them. */
import * as T from 'three'
import { skies } from './chart.ts'
import { drawFigure } from './figures.ts'

/** Azimuth of each (0 = bow, negative = port) and height; ahead to port, astern to port, to starboard. */
const WHERE = [[-1.15, 0.62], [-2.15, 0.6], [1.3, 0.62]] as const
const FAR = 900
export const KEYS = ['kite', 'sail', 'whale'] as const
/** Unit direction of a point of a constellation; x and y on its tangent plane. Pure. */
export function aim(i: number, [x, y]: readonly number[]): [number, number, number] {
  const [az, el] = WHERE[i], ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az)
  // Right and up seen from inside the sphere.
  const r = [-sa, 0, ca], u = [-se * ca, ce, -se * sa], f = [ce * ca, se, ce * sa], k = 1.35
  const d = f.map((v, j) => v + r[j] * x * k + u[j] * y * k), l = Math.hypot(...d)
  return d.map(v => v / l) as [number, number, number]
}
export class Stars {
  group = new T.Group()
  index = 0
  found = 0
  plain = false
  private dwell = 0
  private line: T.Line<T.BufferGeometry, T.LineBasicMaterial>
  private dots: T.Points<T.BufferGeometry, T.PointsMaterial>
  private ring: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  private plate: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  private dirs: T.Vector3[] = []
  constructor(scene: T.Scene) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const a = c.getContext('2d')!, g = a.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff'); g.addColorStop(0.15, '#fff7d9'); g.addColorStop(0.35, '#ffc05c55'); g.addColorStop(1, '#ffbc4400')
    a.fillStyle = g; a.fillRect(0, 0, 64, 64)
    const map = new T.CanvasTexture(c), o = { transparent: true, depthWrite: false, fog: false }
    this.dots = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map, size: 22 * Math.min(2, devicePixelRatio), sizeAttenuation: false, blending: T.AdditiveBlending, ...o }))
    this.line = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ opacity: 0.75, ...o }))
    this.ring = new T.Mesh(new T.RingGeometry(15, 17, 40), new T.MeshBasicMaterial({ color: 0xffc456, side: T.DoubleSide, ...o }))
    this.plate = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ opacity: 0.8, side: T.DoubleSide, ...o }))
    for (const m of [this.dots, this.line, this.ring, this.plate]) { m.frustumCulled = false; m.renderOrder = 12; this.group.add(m) }
    scene.add(this.group); this.set(0)
  }
  get count() { return skies[this.index].coordinates.length }
  get done() { return this.found >= this.count }
  get title() { return skies[this.index].title }
  get centre() { return aim(this.index, [0, 0]) }
  set(i: number) {
    this.index = i; this.found = 0; this.dwell = 0
    const s = skies[i], P = (c: readonly number[]) => new T.Vector3(...aim(i, c)).multiplyScalar(FAR)
    this.dirs = s.coordinates.map(c => new T.Vector3(...aim(i, c)))
    this.dots.geometry.dispose(); this.dots.geometry = new T.BufferGeometry().setFromPoints(s.coordinates.map(P))
    this.line.geometry.dispose(); this.line.geometry = new T.BufferGeometry().setFromPoints([...s.coordinates, ...s.close.map(k => s.coordinates[k])].map(P))
    this.line.material.color.set(s.color); this.plate.visible = false; this.draw()
  }
  private draw() {
    this.line.geometry.setDrawRange(0, this.done ? this.count + skies[this.index].close.length : this.found)
    this.ring.visible = !this.done
    if (!this.done) { this.ring.position.copy(this.dirs[this.found]).multiplyScalar(FAR); this.ring.lookAt(0, 0, 0) } else if (!this.plate.visible) {
      const c = document.createElement('canvas'); c.width = c.height = 512
      const a = c.getContext('2d')!; a.translate(256, 256); a.scale(512 / 300, 512 / 300); drawFigure(a, this.index, '#' + skies[this.index].color.toString(16))
      const m = this.plate.material; m.map?.dispose(); m.map = new T.CanvasTexture(c); m.map.colorSpace = T.SRGBColorSpace; m.needsUpdate = true
      const s = FAR * 0.3 * 1.35, e = (p: readonly number[]) => new T.Vector3(...aim(this.index, p)), mid = e([0, 0]), right = e([0.05, 0]).sub(e([-0.05, 0])).normalize()
      this.plate.scale.set(s, s, 1); this.plate.position.copy(mid).multiplyScalar(FAR)
      const z = mid.clone().negate(), y = z.clone().cross(right).normalize()
      this.plate.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, y, z)); this.plate.visible = true
    }
  }
  /** Direction of view traces star after star. True at the moment the figure is complete. */
  update(dt: number, cam: T.PerspectiveCamera, look: T.Vector3) {
    this.group.position.copy(cam.position); this.plate.visible = this.done && !this.plain
    if (this.done) return false
    this.dwell = look.angleTo(this.dirs[this.found]) < 0.045 ? this.dwell + dt : 0
    if (this.dwell < 0.3) return false
    this.found++; this.dwell = 0; this.draw()
    return this.done
  }
  dispose() {
    this.group.removeFromParent()
    for (const m of [this.dots, this.line, this.ring, this.plate]) { m.geometry.dispose(); (m.material as T.MeshBasicMaterial).map?.dispose(); m.material.dispose() }
  }
}
