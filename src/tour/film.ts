/** The film: the last voyage in eighty seconds, twelve quiet shots. Can be paused and wound. */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import { Sinking } from '../play/sinking.ts'
import { createBerg } from '../world/berg.ts'
import { el } from '../ui/ui.ts'

type V = readonly [number, number, number]
/** start, camera from → to, look from → to (world), horizontal view °, sky */
const OPEN: readonly (readonly [number, V, V, V, V, number, 'dusk' | 'night'])[] = [
  [0, [262, 6, 84], [214, 7, 72], [40, 18, 0], [24, 20, 0], 46, 'dusk'],
  [6, [118, 17.5, -3], [104, 18.5, -2.2], [180, 15, 10], [170, 16, 18], 62, 'dusk'],
  [10, [-196, 9, 72], [-168, 7, 62], [-40, 16, 0], [-20, 20, 0], 50, 'night'],
  [14.5, [86.4, 29.6, 0.3], [87, 29.5, 0.3], [180, 6, 8], [180, 8, 12], 56, 'night'],
  [18, [150, 5, -58], [118, 6, -70], [84, 12, 14], [70, 12, 14], 58, 'night'],
]
const INTRO = 23, FROM = 15, LENGTH = INTRO + 74 - FROM + 1
const ease = (a: number) => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a) }

export class Film {
  t = 0
  private ctx: Ctx
  private done: () => void
  private play = true
  private over = false
  private sinking: Sinking | null = null
  private berg: T.Object3D | null = null
  private bar: HTMLElement
  private range: HTMLInputElement
  private ui = { hit: false, sky: '' }
  private q = new T.Vector3()

  constructor(ctx: Ctx, done: () => void) {
    this.ctx = ctx; this.done = done
    const hud = document.getElementById('hud')!, toggle = el('button.b', { 'aria-label': 'Pause', onclick: () => { this.play = !this.play; toggle.textContent = this.play ? 'Pause' : 'Weiter' } }, 'Pause')
    this.range = el('input', { type: 'range', min: '0', max: String(LENGTH), step: '0.1', value: '0', 'aria-label': 'Stelle im Film' })
    this.range.oninput = () => this.seek(+this.range.value)
    this.bar = el('div.photo.film', {}, toggle, this.range, el('button.b', { onclick: () => this.end() }, 'Beenden'))
    hud.append(this.bar); hud.classList.add('shooting')
    ctx.world.only = null; ctx.sea.speed = 1
    const s = (this.sinking = new Sinking(ctx)), work = s.build()
    // The divided ship is prepared during the first shots.
    const step = () => { if (this.over) return; const t = performance.now(); while (performance.now() - t < 6) if (work.next().done) { this.ready = true; return } setTimeout(step, 20) }
    step()
    this.seek(0)
  }
  private ready = false
  private seek(t: number) {
    this.t = t; this.ui.hit = t > 19.5
    if (t < INTRO) { this.ctx.world.pose.trim = this.ctx.world.pose.heel = this.ctx.world.pose.sink = 0; shared.uPower.value = 1; this.ctx.world.only = ['deck', 'bridge']; this.ctx.player.camera = c => this.camera(c); this.ctx.scene.getObjectByName('sinking')?.removeFromParent(); this.berg && (this.berg.visible = false) }
    else if (this.ready) this.sinking!.start(t - INTRO + FROM)
  }
  end() {
    if (this.over) return
    this.over = true; this.bar.remove(); document.getElementById('hud')!.classList.remove('shooting')
    void this.ctx.ui.fade(true, 0.3).then(() => { this.sinking?.dispose(); this.berg?.removeFromParent(); this.ctx.player.camera = null; shared.uPower.value = 1; this.done() })
  }
  update(dt: number) {
    if (this.over) return
    const { ctx } = this, was = this.t
    if (this.play && (this.t < INTRO - 0.1 || this.ready)) this.t += dt
    if (document.activeElement !== this.range || this.play) this.range.value = String(this.t)
    if (this.t >= LENGTH) return this.end()
    if (this.t >= INTRO) {
      if (this.berg) this.berg.visible = false
      if (was < INTRO) { ctx.sky.set('night'); ctx.sea.speed = 0; if (this.berg) this.berg.visible = false; this.sinking!.start(FROM + this.t - INTRO) }
      else this.sinking!.update(this.play ? dt : 0)
      return
    }
    const sky = this.shot[6]
    if (this.ui.sky !== sky) { this.ui.sky = sky; ctx.sky.set(sky) }
    ctx.sea.speed = this.t > 20 ? 0.6 : 1
    // The iceberg comes up ahead and slides along the starboard side.
    if (this.t > 14 && !this.berg) { const b = (this.berg = createBerg(ctx.q)); ctx.scene.add(b) }
    if (this.berg) { this.berg.visible = this.t > 14; this.berg.position.set(330 - (this.t - 14) * 42, 0, 33) }
    if (this.t > 19.6 && !this.ui.hit) { this.ui.hit = true; ctx.sound.play('impact', { volume: 0.7 }) }
    const since = this.t - 19.6
    ctx.world.pose.heel = since > 0 && since < 4 ? -0.02 * Math.exp(-since) * Math.sin(since * 3) : 0
  }
  private get shot() { let i = OPEN.length - 1; while (i && this.t < OPEN[i][0]) i--; return OPEN[i] }
  private camera(c: T.PerspectiveCamera) {
    const s = this.shot, end = OPEN[OPEN.indexOf(s) + 1]?.[0] ?? INTRO, u = ease((this.t - s[0]) / (end - s[0]) * 0.9 + 0.05)
    c.position.set(...s[1]).lerp(this.q.set(...s[2]), u); c.up.set(0, 1, 0)
    c.lookAt(this.q.set(...s[3]).lerp(new T.Vector3(...s[4]), u))
    const fov = Math.min(74, (2 * Math.atan(Math.tan((s[5] * Math.PI) / 360) / c.aspect) * 180) / Math.PI)
    if (Math.abs(c.fov - fov) > 0.05) { c.fov = fov; c.updateProjectionMatrix() }
  }
}
