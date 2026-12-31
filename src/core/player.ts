import * as T from 'three'
import type { Physics } from './physics.ts'
import type { World } from './world.ts'
import type { Spot } from './kit.ts'
import { isTouch } from './quality.ts'

const EYE = 1.66

/** First person: WASD and mouse, or left thumb walks and right thumb looks. */
export class Player {
  /** Ship-local feet position. */
  pos = new T.Vector3(0, 18.4, 10)
  yaw = 0
  pitch = 0
  speed = 0
  /** Set to take over the camera; called every frame after the pose is applied. */
  camera: ((cam: T.PerspectiveCamera, dt: number) => void) | null = null
  frozen = true
  /** Drift applied by the story (m/s, ship-local), e.g. sliding on a steep deck. */
  drift = { x: 0, z: 0 }
  onStep: (surface: string) => void = () => {}
  /** Action key or button. */
  onUse: () => void = () => {}
  onMenu: () => void = () => {}
  private keys = new Set<string>()
  private stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 }
  private look = { id: -1, x: 0, y: 0 }
  private vel = { x: 0, z: 0 }
  private bob = 0
  private eyeY = 18.4
  private knob: HTMLElement
  private pad: HTMLElement
  private el: HTMLElement
  private physics: Physics
  private world: World

  constructor(el: HTMLElement, physics: Physics, world: World) {
    this.el = el; this.physics = physics; this.world = world
    this.pad = document.getElementById('stick')!
    this.knob = this.pad.firstElementChild as HTMLElement
    addEventListener('keydown', e => {
      // Esc held down must not close the sheet it has just opened.
      if (e.repeat && e.code === 'Escape') e.preventDefault()
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      // An open dialog keeps the keyboard; the browser closes it with Esc.
      const d = document.querySelector<HTMLDialogElement>('dialog[open]')
      if (d) { if (e.code === 'KeyM' && d.id === 'sheet') { e.preventDefault(); d.close() } return }
      if (e.code === 'Escape' || e.code === 'KeyM') { e.preventDefault(); this.onMenu(); return }
      if (this.frozen) return
      // Focused buttons keep their own keyboard behaviour.
      const onButton = (e.target as HTMLElement)?.tagName === 'BUTTON'
      if (e.code === 'KeyE' || e.code === 'KeyF' || ((e.code === 'Enter' || e.code === 'Space') && !onButton)) { e.preventDefault(); this.onUse(); return }
      if (/^Arrow/.test(e.code)) e.preventDefault()
      this.keys.add(e.code)
    })
    addEventListener('keyup', e => this.keys.delete(e.code))
    // Browsers keep the Esc that releases the mouse to themselves.
    let held = false
    document.addEventListener('pointerlockchange', () => {
      const was = held
      held = document.pointerLockElement === el
      if (was && !held && !this.frozen && !document.hidden && document.hasFocus()) this.onMenu()
    })
    addEventListener('blur', () => this.release())
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release() })
    el.addEventListener('pointerdown', e => this.down(e))
    addEventListener('pointermove', e => this.moveTo(e))
    addEventListener('pointerup', e => this.up(e))
    addEventListener('pointercancel', e => this.up(e))
    el.addEventListener('contextmenu', e => e.preventDefault())
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement !== el || this.frozen) return
      // Some browsers report a single huge jump right after locking.
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return
      this.turn(e.movementX * 0.0022, e.movementY * 0.0022)
    })
  }
  release() {
    this.keys.clear(); this.stick.id = this.look.id = -1; this.stick.x = this.stick.y = 0
    this.pad.classList.remove('on')
  }
  freeze(v: boolean) { this.frozen = v; if (v) { this.release(); if (document.pointerLockElement) document.exitPointerLock() } }
  lock() { if (!isTouch() && !this.frozen) try { void Promise.resolve(this.el.requestPointerLock()).catch(() => {}) } catch { /* drag still works */ } }
  private turn(dx: number, dy: number) {
    this.yaw += dx
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - dy))
  }
  private down(e: PointerEvent) {
    if (this.frozen) return
    if (e.pointerType === 'mouse') { this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (document.pointerLockElement !== this.el) this.lock(); return }
    e.preventDefault()
    if (e.clientX < innerWidth * 0.45 && this.stick.id < 0) {
      this.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }
      this.pad.style.transform = `translate(${e.clientX}px,${e.clientY}px)`
      this.knob.style.transform = ''
      this.pad.classList.add('on')
    } else if (this.look.id < 0) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  private moveTo(e: PointerEvent) {
    if (this.frozen) return
    if (e.pointerId === this.stick.id && e.pointerType !== 'mouse') {
      const s = this.stick, dx = e.clientX - s.x0, dy = e.clientY - s.y0, l = Math.hypot(dx, dy), k = Math.min(1, l / 52) / (l || 1)
      s.x = dx * k; s.y = dy * k
      this.knob.style.transform = `translate(${s.x * 40}px,${s.y * 40}px)`
    } else if (e.pointerId === this.look.id && document.pointerLockElement !== this.el) {
      const k = e.pointerType === 'mouse' ? 0.004 : 0.0062
      this.turn((e.clientX - this.look.x) * k, (e.clientY - this.look.y) * k)
      this.look.x = e.clientX; this.look.y = e.clientY
    }
  }
  private up(e: PointerEvent) {
    if (e.pointerId === this.stick.id) { this.stick.id = -1; this.stick.x = this.stick.y = 0; this.pad.classList.remove('on') }
    if (e.pointerId === this.look.id) this.look.id = -1
  }
  place(s: Spot) {
    this.pos.set(s.x, s.y, s.z); this.yaw = s.yaw; this.pitch = 0
    const g = this.physics.ground(s.x, s.z, s.y + 0.3)
    if (g) this.pos.y = g.y
    this.eyeY = this.pos.y; this.vel.x = this.vel.z = 0
  }
  /** Direction of view on the deck plane. */
  get dir() { return { x: Math.cos(this.yaw), z: Math.sin(this.yaw) } }

  /** Own walking speed without drift. */
  get walking() { return Math.hypot(this.vel.x, this.vel.z) }

  update(dt: number) {
    let f = 0, s = 0
    if (!this.frozen) {
      const k = this.keys
      if (k.has('KeyW') || k.has('ArrowUp')) f += 1
      if (k.has('KeyS') || k.has('ArrowDown')) f -= 1
      if (k.has('KeyD') || k.has('ArrowRight')) s += 1
      if (k.has('KeyA') || k.has('ArrowLeft')) s -= 1
      f -= this.stick.y; s += this.stick.x
      const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l }
    }
    const fast = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.97
    const v = fast ? 4.4 : 2.7, c = Math.cos(this.yaw), n = Math.sin(this.yaw), a = 1 - Math.exp(-dt * 11)
    this.vel.x += ((c * f - n * s) * v - this.vel.x) * a
    this.vel.z += ((n * f + c * s) * v - this.vel.z) * a
    const ox = this.pos.x, oz = this.pos.z
    const mx = (this.vel.x + this.drift.x) * dt, mz = (this.vel.z + this.drift.z) * dt
    if (!this.frozen && Math.hypot(mx, mz) > 1e-5) this.physics.move(this.pos, mx, mz)
    this.speed = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-3)
    const before = Math.floor(this.bob)
    this.bob += this.speed * dt * 0.68
    if (Math.floor(this.bob) !== before && this.speed > 0.5) this.onStep(this.physics.ground(this.pos.x, this.pos.z, this.pos.y)?.floor.sound ?? 'wood')
    this.eyeY += (this.pos.y - this.eyeY) * (1 - Math.exp(-dt * 14))
  }

  private up3 = new T.Vector3()
  private eye = new T.Vector3()
  private fwd = new T.Vector3()
  apply(cam: T.PerspectiveCamera, dt: number) {
    if (this.camera) { this.camera(cam, dt); return }
    const swing = Math.min(1, this.speed / 2.7)
    this.eye.set(this.pos.x, this.eyeY, this.pos.z)
    this.world.toWorld(this.eye)
    // The body stands upright in the world while the deck tilts beneath it.
    this.eye.y += EYE + Math.sin(this.bob * Math.PI * 2) * 0.022 * swing
    const c = Math.cos(this.pitch)
    this.fwd.set(Math.cos(this.yaw) * c, Math.sin(this.pitch), Math.sin(this.yaw) * c)
    this.up3.set(this.fwd.x, 0, this.fwd.z).transformDirection(this.world.ship.matrixWorld)
    const slope = Math.asin(Math.max(-1, Math.min(1, this.up3.y)))
    const yaw = Math.atan2(this.up3.z, this.up3.x), p = this.pitch + slope * 0.45, cp = Math.cos(p)
    this.fwd.set(Math.cos(yaw) * cp, Math.sin(p), Math.sin(yaw) * cp)
    cam.position.copy(this.eye)
    cam.up.set(0, 1, 0)
    cam.lookAt(this.eye.add(this.fwd))
    cam.rotateZ(-this.world.pose.heel * 0.35 * Math.cos(this.yaw))
  }
}
