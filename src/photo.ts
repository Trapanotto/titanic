import type { PerspectiveCamera } from 'three'
import type { Floor } from './walk.ts'

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
// On a plate 24 mm high.
export const fieldOf = (focal: number) => (360 / Math.PI) * Math.atan(12 / focal)
export const focalOf = (fov: number) => 12 / Math.tan((fov * Math.PI) / 360)
export const focals = [14, 200] as const

// The moment stands still while the camera leaves the visitor's head.
export class PhotoCamera {
  lift = 0
  yaw = 0
  pitch = 0
  roll = 0
  exposure = 0
  focal = 24
  x = 0
  y = 0
  z = 0
  private readonly home: { x: number; y: number; z: number }
  // How far it may go, and how fast.
  readonly reach: number
  readonly pace: number
  private velocity = [0, 0, 0]
  private snapshot: number[] = []
  private settling = 0
  private drawn = 0
  invalidate() {
    this.snapshot = []
  }
  // Leave time for reflections and temporal sampling. Refresh occasionally
  // for late assets, but keep polling the controls at the normal frame rate.
  needsFrame(now: number, high: boolean, level: number) {
    const view = [
      this.x,
      this.y,
      this.z,
      this.yaw,
      this.pitch,
      this.roll,
      this.focal,
      this.exposure,
      +high,
      level,
    ]
    if (view.some((value, i) => value !== this.snapshot[i])) {
      this.snapshot = view
      this.settling = high ? 16 : 4
    }
    if (this.settling > 0) this.settling--
    else if (now - this.drawn < 500) return false
    this.drawn = now
    return true
  }
  private readonly floor: Floor | undefined
  private readonly walls: boolean
  private readonly sea: number
  // `floor` keeps it within a room, `sea` above the water.
  constructor(
    camera: PerspectiveCamera,
    floor: Floor | undefined,
    // In the passages every wall counts, in a room only the outer ones.
    walls: boolean,
    sea: number,
    reach: number,
  ) {
    this.floor = floor
    this.walls = walls
    this.sea = sea
    this.reach = reach
    this.pace = clamp(reach / 5, 1.3, 18)
    const { x, y, z } = camera.position
    this.home = { x, y, z }
    Object.assign(this, this.home)
    const e = camera.rotation.clone()
    if (e.order !== 'YXZ') e.reorder('YXZ')
    this.yaw = e.y
    this.pitch = e.x
    this.focal = clamp(focalOf(camera.fov), ...focals)
  }
  look(dx: number, dy: number) {
    // A long lens needs a steady hand.
    const scale = Math.min(1, fieldOf(this.focal) / 60)
    this.yaw -= dx * scale
    this.pitch = clamp(this.pitch - dy * scale, -1.5, 1.5)
  }
  zoom(factor: number) {
    this.focal = clamp(this.focal * factor, ...focals)
  }
  private allowed(x: number, y: number, z: number) {
    const { home, floor } = this
    if (Math.hypot(x - home.x, y - home.y, z - home.z) > this.reach) return false
    if (!floor) return y > this.sea + 0.9
    const [l, r, a, b] = floor.region
    const m = 0.2
    if (x < l + m || x > r - m || z < a + m || z > b - m) return false
    if (y < floor.height(x, z) + 0.12 || y > home.y + 0.72) return false
    return !this.walls || floor.clear(x, z)
  }
  fly(dt: number, side: number, ahead: number, up: number, fast: boolean) {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw),
      flat = Math.cos(this.pitch)
    const v = this.pace * (fast ? 2.8 : 1)
    const goal = [
      (side * c - ahead * s * flat) * v,
      (up + ahead * Math.sin(this.pitch)) * v,
      (-side * s - ahead * c * flat) * v,
    ]
    // It glides to a halt.
    const ease = 1 - Math.exp(-dt * 7)
    for (let i = 0; i < 3; i++) {
      this.velocity[i] += (goal[i] - this.velocity[i]) * ease
      if (!goal[i] && Math.abs(this.velocity[i]) < 0.00001) this.velocity[i] = 0
    }
    const [dx, dy, dz] = this.velocity.map((n) => n * dt)
    if (this.allowed(this.x + dx, this.y, this.z)) this.x += dx
    if (this.allowed(this.x, this.y + dy, this.z)) this.y += dy
    if (this.allowed(this.x, this.y, this.z + dz)) this.z += dz
  }
  apply(camera: PerspectiveCamera) {
    camera.position.set(this.x, this.y, this.z)
    camera.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ')
    camera.fov = fieldOf(this.focal)
    camera.updateProjectionMatrix()
  }
}
