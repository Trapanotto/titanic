/** What one carries: glasses, signal lamp, hand lamp, an eye for the stars, a view from behind; and aids for eyes and ears. */
import * as T from 'three'
import type { Night } from '../night.ts'
import { LampSignal } from './morse.ts'
import type { Stars } from './stars.ts'
import { CAPTIONS, Voice } from './voice.ts'
import { store } from './log.ts'
import { side } from './side.ts'
import type { Cue } from '../sound.ts'

export interface Aids { stimme: boolean; klicks: boolean; worte: boolean; tippen: boolean }
type Mode = 'none' | 'glasses' | 'stars' | 'lamp'
/** The unknown steamer: bearing (radians, 0 = bow) and distance. */
const SHIP = { az: -0.72, far: 1500 }
export class Tools {
  mode: Mode = 'none'
  zoom = 1
  aids: Aids = { stimme: false, klicks: false, worte: false, tippen: false, ...(store.get('hilfen') as Aids | null) }
  voice: Voice
  stars: Stars | null = null
  private n: Night
  private base = 66
  private sense = 1
  private veil: HTMLElement | null = null
  private drop: (() => void) | null = null
  private ship: T.Group
  private seen = 0
  private signal: LampSignal | null = null
  private beam: T.Sprite | null = null
  private lamp: T.PointLight | null = null
  private behind = false
  private figure: import('../../world/people.ts').Person | null = null
  private look = new T.Vector3()
  private v = new T.Vector3()
  private off: (() => void)[] = []
  private played: Night['ctx']['sound']['play']
  private breath: { c: import('../night-fx.ts').Cloud; t: number } | null = null

  constructor(n: Night) {
    this.n = n
    const { ctx } = n, { sound } = ctx
    this.voice = new Voice(ctx); this.voice.speak = this.aids.stimme; this.voice.clicks = this.aids.klicks
    this.ship = this.steamer(); ctx.scene.add(this.ship)
    // Sounds in words, only when asked for.
    const played = this.played = sound.play
    sound.play = (c: Cue, o) => { played.call(sound, c, o); if (this.aids.worte && CAPTIONS[c] && !(c === 'morse' && this.mode === 'lamp')) ctx.ui.place(CAPTIONS[c]) }
    const fit = () => { if (this.zoom === 1) return; this.base = ctx.camera.fov; this.lens() }
    addEventListener('resize', fit); this.off.push(() => removeEventListener('resize', fit))
    this.tap()
    side(n, this.off)
    if (!ctx.player.calm && ctx.q.tier > 0) void import('../night-fx.ts').then(({ Cloud }) => { if (n.kit === this) this.breath = { c: new Cloud(ctx, ctx.scene, { n: 14, spread: [0.1, 0.12, 0.1], rise: 0.1, size: 0.34, life: 2, alpha: 0.11, seed: 9 }), t: 3 } })
  }
  /** Sky and sea can be seen from here. */
  get outside() { const { world, player } = this.n.ctx; return world.current === 'deck' || (!!player.camera && !this.behind && !world.only) || this.n.morning }
  get busy() { return this.mode !== 'none' }

  // ---- glasses --------------------------------------------------------------------
  private lens() {
    const { camera, player } = this.n.ctx
    camera.fov = (Math.atan(Math.tan((this.base * Math.PI) / 360) / this.zoom) * 360) / Math.PI; camera.updateProjectionMatrix()
    player.sense = this.sense / this.zoom
  }
  private magnify(z: number) {
    const { camera, player } = this.n.ctx
    if (this.zoom === 1 && z !== 1) { this.base = camera.fov; this.sense = player.sense }
    if (this.zoom === 1 && z === 1) return
    this.zoom = z; this.lens()
  }
  /** Three times, six times, away. Raised level with the horizon, and towards the light if it is near. */
  glasses() {
    const { player } = this.n.ctx, s = this.n.stage
    if (this.mode === 'glasses' && this.zoom === 3) return this.magnify(6)
    if (this.mode === 'glasses') return this.rest()
    if (!s || !this.outside) return this.no('Das Fernglas hilft nur im Freien.')
    this.rest(); this.mode = 'glasses'; this.magnify(3)
    this.veil = document.createElement('div')
    this.veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent min(44vw,44vh),rgba(2,4,8,.97) min(46vw,46vh))'
    document.getElementById('view')!.after(this.veil)
    const a = SHIP.az - player.yaw, d = a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI
    if (this.ship.visible && Math.abs(d) < 0.7) player.yaw += d * 0.9
    player.pitch = player.camera ? 0.01 : 0
    this.drop = s.anywhere(() => (this.zoom === 3 ? 'Näher' : 'Absetzen'), () => this.glasses())
  }
  private no(text: string) { void this.n.ctx.ui.say('', text, 2.6) }

  // ---- stars ----------------------------------------------------------------------
  async sky() {
    const s = this.n.stage, { ctx } = this.n
    if (!s) return
    if (this.mode === 'stars' && this.stars) return this.stars.done ? this.next() : this.rest()
    if (!this.outside || this.n.morning) return this.no('Von hier sieht man die Sterne nicht.')
    const m = await import('./stars.ts')
    if (this.n.kit !== this || this.n.stage !== s) return
    this.rest(); this.mode = 'stars'; this.stars = new m.Stars(ctx.scene)
    const first = m.KEYS.findIndex(k => !this.n.log.has(k)); this.stars.set(first < 0 ? 0 : first)
    this.turn()
    this.drop = s.anywhere(() => (this.stars!.done ? 'Nächstes Sternbild' : 'Genug gesehen'), () => void this.sky())
    void ctx.ui.say('', 'Sieh von Stern zu Stern. Der Ring zeigt den nächsten.', 4)
  }
  private next() { const s = this.stars!; if (s.index === 2) return this.rest(); s.set(s.index + 1); this.turn() }
  private turn() { const d = this.stars!.centre, p = this.n.ctx.player; p.yaw = Math.atan2(d[2], d[0]); p.pitch = Math.asin(d[1]) * 0.9 }

  // ---- signal lamp ------------------------------------------------------------------
  lampSignal() {
    const { ctx } = this.n, s = this.n.stage
    if (this.mode === 'lamp') return this.rest()
    if (!s || !this.outside || this.n.morning) return this.no('Die Lampe sieht nur, wer draußen steht.')
    this.rest(); this.mode = 'lamp'
    const sig = this.signal = new LampSignal(), line = () => [...'...---...'].map((m, i) => (i % 3 === 0 && i ? '  ' : '') + (i < sig.code.length ? (m === '.' ? '●' : '▬') : m === '.' ? '○' : '▭')).join(' ')
    const { player } = ctx
    player.yaw = SHIP.az; player.pitch = 0.02
    const label = () => (sig.ready ? '…' : '...---...'[sig.code.length] === '.' ? 'Kurz tippen' : 'Lang halten')
    const end = s.anywhere(label, () => {}), b = document.getElementById('use')!, kind = s.text, where = s.target
    const show = () => ctx.ui.goal('SOS mit der Lampe', line())
    const down = (id: number | 'keyboard', e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); if (sig.press(id, performance.now())) this.glow(1) }
    const up = (id: number | 'keyboard') => { const m = sig.markAt(performance.now()); sig.release(id, performance.now()); if (m) ctx.sound.play('valve', { volume: 0.15 }); if (!sig.ready) this.glow(0); show() }
    const pd = (e: PointerEvent) => down(e.pointerId, e), pu = (e: PointerEvent) => up(e.pointerId)
    const kd = (e: KeyboardEvent) => {
      if (this.n.still || document.querySelector('dialog[open]')) return
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { if (e.repeat) { e.preventDefault(); e.stopImmediatePropagation() } else down('keyboard', e) }
      if (e.code === 'Digit1' || e.code === 'Digit2') { sig.enter(e.code === 'Digit1' ? '.' : '-'); show() }
    }
    const ku = (e: KeyboardEvent) => { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') up('keyboard') }
    b.addEventListener('pointerdown', pd); addEventListener('pointerup', pu); addEventListener('keydown', kd, true); addEventListener('keyup', ku)
    show()
    this.drop = () => { end(); b.removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku); this.glow(0); this.signal = null; if (this.n.stage === s && s.text === kind) s.goal(kind, where) }
  }
  private glow(v: number) {
    const { ctx } = this.n
    if (!this.beam) {
      const c = document.createElement('canvas'); c.width = c.height = 128
      const a = c.getContext('2d')!, g = a.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.12, '#ffe9b8'); g.addColorStop(0.4, '#ffb54a44'); g.addColorStop(1, '#ffb54a00'); a.fillStyle = g; a.fillRect(0, 0, 128, 128)
      this.beam = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, fog: false })); this.beam.scale.setScalar(0.5); this.beam.renderOrder = 20
      ctx.scene.add(this.beam)
    }
    this.beam.visible = v > 0; this.beam.material.opacity = this.n.ctx.player.calm ? v * 0.5 : v
  }

  // ---- hand lamp, view from behind, tap to walk ----------------------------------------
  async light() {
    const { ctx } = this.n
    if (this.lamp) { this.lamp.intensity = this.lamp.intensity ? 0 : 7; return }
    // One light more means new shaders: done behind a short darkness, once.
    await ctx.ui.fade(true, 0.15)
    if (this.n.kit !== this) { void ctx.ui.fade(false, 0.2); return }
    this.lamp = new T.PointLight(0xffc27a, 7, 11, 1.7); ctx.scene.add(this.lamp)
    await ctx.renderer.compileAsync(ctx.scene, ctx.camera).catch(() => {})
    await ctx.ui.fade(false, 0.25)
  }
  get lit() { return !!this.lamp?.intensity }
  third() {
    const { ctx } = this.n
    if (this.behind) return this.first()
    if (ctx.player.camera) return
    this.behind = true
    const p = ctx.player
    this.figure = ctx.people.add({ kind: this.n.log.path === 'boot' ? 'gentleman' : 'steward', x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, seed: 7, vest: this.n.log.has('jacket') } as never)
    this.n.stage!.view = true
    const eye = new T.Vector3(), back = new T.Vector3()
    p.camera = (cam, dt) => {
      // As far back as the walls allow.
      back.copy(p.pos); ctx.physics.move(back, -Math.cos(p.yaw) * 2.3, -Math.sin(p.yaw) * 2.3)
      const d = Math.hypot(back.x - p.pos.x, back.z - p.pos.z), h = 1.75 + 0.25 * Math.min(1, d) - Math.sin(p.pitch) * d
      eye.set(p.pos.x - Math.cos(p.yaw) * d, p.pos.y + h, p.pos.z - Math.sin(p.yaw) * d); ctx.world.toWorld(eye)
      if (this.v.distanceTo(eye) > 6) this.v.copy(eye); else this.v.lerp(eye, 1 - Math.exp(-dt * 9))
      cam.position.copy(this.v); cam.up.set(0, 1, 0)
      eye.set(p.pos.x + Math.cos(p.yaw) * 3, p.pos.y + 1.6 + Math.sin(p.pitch) * 3, p.pos.z + Math.sin(p.yaw) * 3); cam.lookAt(ctx.world.toWorld(eye))
    }
  }
  first() { if (!this.behind) return; this.behind = false; this.figure?.remove(); this.figure = null; this.n.ctx.player.camera = null; if (this.n.stage) this.n.stage.view = false }
  get following() { return this.behind }
  private tap() {
    const c = document.getElementById('view')!
    let t0 = 0, x = 0, y = 0
    const down = (e: PointerEvent) => { t0 = performance.now(); x = e.clientX; y = e.clientY }
    const up = (e: PointerEvent) => {
      if (!this.aids.tippen || this.busy || this.n.still || !this.n.stage || performance.now() - t0 > 260 || Math.hypot(e.clientX - x, e.clientY - y) > 9) return
      const { ctx } = this.n
      if (ctx.player.frozen || (ctx.player.camera && !this.behind)) return
      const r = new T.Raycaster(), locked = !!document.pointerLockElement
      r.setFromCamera(new T.Vector2(locked ? 0 : (e.clientX / innerWidth) * 2 - 1, locked ? 0 : 1 - (e.clientY / innerHeight) * 2), ctx.camera)
      const inv = ctx.world.ship.matrixWorld.clone().invert(), o = r.ray.origin.applyMatrix4(inv), d = r.ray.direction.transformDirection(inv)
      if (d.y > -0.05) return
      const k = (ctx.player.pos.y - o.y) / d.y
      if (k < 40) this.n.stage.stroll({ x: o.x + d.x * k, y: ctx.player.pos.y, z: o.z + d.z * k })
    }
    c.addEventListener('pointerdown', down); addEventListener('pointerup', up)
    this.off.push(() => { c.removeEventListener('pointerdown', down); removeEventListener('pointerup', up) })
  }
  setAid(k: keyof Aids, v: boolean) { this.aids[k] = v; store.set('hilfen', this.aids); this.voice.speak = this.aids.stimme; this.voice.clicks = this.aids.klicks; if (!v && k === 'stimme') this.voice.stop() }

  /** Put everything down. */
  rest() {
    this.magnify(1); this.veil?.remove(); this.veil = null
    const d = this.drop; this.drop = null; d?.()
    this.stars?.dispose(); this.stars = null; this.mode = 'none'
  }

  private steamer() {
    const g = new T.Group(), pos = [[-22, 24, 0], [30, 27, 0], [4, 9, 3]], p = new T.BufferGeometry()
    p.setAttribute('position', new T.Float32BufferAttribute([...pos.flat(), ...Array.from({ length: 9 }, (_, i) => [-26 + i * 6.5, 7, 3]).flat()], 3))
    p.setAttribute('color', new T.Float32BufferAttribute([1, 0.96, 0.85, 1, 0.96, 0.85, 1, 0.25, 0.16, ...Array.from({ length: 27 }, (_, i) => [0.5, 0.36, 0.18][i % 3])], 3))
    const c = document.createElement('canvas'); c.width = c.height = 32
    const a = c.getContext('2d')!, r = a.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#fffa'); r.addColorStop(1, '#fff0'); a.fillStyle = r; a.fillRect(0, 0, 32, 32)
    const lights = new T.Points(p, new T.PointsMaterial({ size: 7 * Math.min(2, devicePixelRatio), map: new T.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }))
    const shape = new T.Shape([[-52, 0], [48, 0], [56, 9], [20, 9], [20, 14], [8, 14], [7, 24], [0, 24], [0, 14], [-20, 14], [-20, 9], [-54, 10]].map(([x, y]) => new T.Vector2(x, y)))
    const hull = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color: 0x0b1424, fog: false, side: T.DoubleSide })); hull.position.z = -1
    for (const m of [hull, lights]) { m.frustumCulled = false; g.add(m) }
    // After the sky, which is drawn last of all solid things.
    lights.renderOrder = 12
    g.position.set(Math.cos(SHIP.az) * SHIP.far, 0, Math.sin(SHIP.az) * SHIP.far); g.rotation.y = -SHIP.az - Math.PI / 2
    return g
  }

  update(dt: number) {
    const n = this.n, { ctx } = n, cam = ctx.camera, m = n.minutes, s = n.stage!
    // The light was seen from about half past midnight until two.
    this.ship.visible = m > 60 && m < 178 && !n.morning && (this.outside || this.behind)
    if (this.busy && !this.outside) this.rest()
    if (this.behind) { if (!ctx.player.camera) { this.behind = false; s.view = false; this.figure?.remove(); this.figure = null } else if (this.figure) { const f = this.figure, p = ctx.player; f.pos.copy(p.pos); if (p.speed > 0.2 || !f.yaw) f.yaw = p.yaw; f.pose = p.speed > 0.3 ? 'walk' : 'stand' } }
    if (this.mode === 'glasses' || this.stars) cam.getWorldDirection(this.look)
    if (this.mode === 'glasses' && this.ship.visible && !n.log.has('steamer')) {
      this.v.copy(this.ship.position).setY(14).sub(cam.position).normalize()
      this.seen = this.look.angleTo(this.v) < 0.06 ? this.seen + dt : 0
      if (this.seen > 1) { n.note('steamer'); void ctx.ui.say('', 'Zwei Lichter an den Masten, ein rotes darunter. Ein Dampfer. Er kommt nicht näher.', 5) }
    }
    if (this.stars?.update(dt, cam, this.look)) { n.note((['kite', 'sail', 'whale'] as const)[this.stars.index]); ctx.sound.play('chime', { volume: 0.15 }); void ctx.ui.say('', this.stars.title, 3.4) }
    if (this.signal?.ready) {
      const a = this.signal.advance(dt); this.glow(a.lit ? 1 : 0)
      if (a.done) { const fresh = !n.log.has('lamp'); n.note('lamp'); this.rest(); void ctx.ui.say('', fresh ? 'Das Licht am Horizont antwortet nicht.' : 'Keine Antwort.', 4) }
    }
    if (this.beam?.visible) { cam.getWorldDirection(this.look); this.beam.position.copy(cam.position).addScaledVector(this.look, 1.1); this.beam.position.y -= 0.34 }
    if (this.lamp) { const d = ctx.player.dir, p = ctx.player.pos; if (ctx.player.camera && !this.behind) this.lamp.position.copy(cam.position).add(this.v.set(0, -0.3, 0)); else { this.lamp.position.set(p.x + d.x * 0.5 - d.z * 0.3, p.y + 1.15, p.z + d.z * 0.5 + d.x * 0.3); ctx.world.toWorld(this.lamp.position) } }
    if (this.breath && !n.still) {
      const b = this.breath; b.c.update(dt); b.t -= dt
      if (b.t < 0) { b.t = 4.2; if (this.outside && this.mode === 'none' && !this.behind) { cam.getWorldDirection(this.look); b.c.start(cam.position.x + this.look.x * 0.75, cam.position.y - 0.34, cam.position.z + this.look.z * 0.75) } }
    }
    this.voice.update(dt, s)
  }
  dispose() {
    this.rest(); this.first(); this.voice.stop()
    this.n.ctx.sound.play = this.played
    for (const f of this.off) f()
    for (const o of [this.ship, this.beam, this.lamp, this.breath?.c.p]) { o?.removeFromParent(); o?.traverse(m => { const k = m as T.Mesh; if (!(m as T.Sprite).isSprite) k.geometry?.dispose(); const t = k.material as T.MeshBasicMaterial | undefined; t?.map?.dispose(); t?.dispose?.() }) }
    this.lamp?.dispose()
  }
}
