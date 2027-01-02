/** Small things aboard: dog, spinning top, whistle, bells, menu card, a leap overboard, photographs, map in the corner. */
import * as T from 'three'
import { Builder, type Interact } from '../core/kit.ts'
import { DECK, halfBeam } from '../core/plan.ts'
import { Physics } from '../core/physics.ts'
import { code, footprint, layouts } from '../data/manifest.ts'
import { travel } from '../play/travel.ts'
import { el } from '../ui/ui.ts'
import { keepsake } from './keepsakes.ts'
import { download, load } from './store.ts'
import type { Tour } from './tour.ts'

const A = DECK.a, B = DECK.boat, DOG = { x: 28.6, z: -11.9 }, TOP = { x: 25.6, z: 11.7 }
export class Extras {
  items: Interact[]
  /** The player has left the ship or the camera the head. */
  away = false
  private t: Tour
  private group: T.Group | null = null
  private parts: Record<string, T.Group> = {}
  private joy = 0
  private spin = 0
  private tilt = 0
  private swim: { v: number; y: number; wet: boolean; side: number; x: number; z: number; yaw: number; t: number } | null = null
  private photo: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; fov: number; ex: number; bar: HTMLElement } | null = null
  private map: HTMLCanvasElement | null = null
  private mapAge = 0
  private desk: Interact
  private seat: Interact
  private sitting = false
  private room = ''

  constructor(t: Tour) {
    this.t = t
    const { ctx } = t, { sound } = ctx, i = (id: string, x: number, y: number, z: number, r: number, label: string, on: () => void): Interact => ({ id, x, y, z, r, label, on })
    this.desk = { ...i('keepsake', 0, 0, 0, 1.5, 'Schreibtisch ansehen', () => this.letter()), off: true }
    this.seat = { ...i('sit', 0, 0, 0, 1.5, '', () => this.sit()), label: () => (this.sitting ? 'Aufstehen' : 'Hinsetzen'), off: true }
    this.items = [
      i('dog', DOG.x, A + 0.6, DOG.z, 1.8, 'Hund streicheln', () => { this.joy = 3; sound.play('dog', { x: DOG.x, y: A, z: DOG.z }) }),
      i('top', TOP.x, A + 0.4, TOP.z, 1.9, 'Kreisel drehen', () => { this.spin = 34; sound.play('top', { x: TOP.x, y: A, z: TOP.z }) }),
      i('whistle', 65.9, B + 1.6, 4.4, 1.5, 'Dampfpfeife ziehen', () => sound.play('whistle', { x: 49, y: 38, z: 0 })),
      i('nestbell', 86.6, 29.4, 0, 1.6, 'Glocke läuten', () => sound.play('bell', { x: 86, y: 29, z: 0 })),
      i('forebell', 104.9, 14.5, 0, 1.5, 'Glocke läuten', () => sound.play('bell', { x: 104.9, y: 14, z: 0 })),
      i('ladderUp', 86, 13.6, 0, 2, 'Leiter zum Krähennest', () => void travel(ctx, 'nest')),
      i('ladderDown', 85.9, 28.2, 0.9, 1.1, 'Hinunter', () => void travel(ctx, 'nest', undefined, { x: 88, y: 12.9, z: 0, yaw: 0 })),
      i('menu', 12.6, DECK.d + 1.1, 5.2, 1.9, 'Speisekarte lesen', () => t.menuCard()),
      ...[1, -1].map(s => i('overboard', 30, B + 1.1, s * 13.9, 1.7, 'Über Bord springen', () => this.jump(s))),
      this.desk, this.seat,
    ]
  }
  /** Benches of the boat deck and the reading desk of the library. */
  private seats() {
    const { world } = this.t.ctx, spot = world.annex?.id === 'library' ? world.zones.get('library')!.builder.spots['library/Lesepult'] : null
    if (spot) return [{ x: spot.x + Math.cos(spot.yaw) * 0.35, y: spot.y, z: spot.z + Math.sin(spot.yaw) * 0.35, yaw: spot.yaw, pitch: -0.45 }]
    if (world.annex || world.current !== 'deck') return []
    return [[18.6, 9.85], [15.8, 9.85], [12.4, 9.85], [9.6, 9.85], [5.8, 9.85], [1, 5.6], [-2.6, 5.6], [-37, 6.9], [-40.4, 6.9], [-43.4, 6.9], [27.7, 7.75], [53.4, 7.75]].flatMap(([x, z]) => [1, -1].map(s => ({ x, y: B, z: s * (z + 0.3), yaw: s * Math.PI / 2, pitch: 0 })))
  }
  private sit() {
    const { player: p } = this.t.ctx, s = this.seats().find(s => Math.hypot(s.x - this.seat.x, s.z - this.seat.z) < 0.01)
    if (this.sitting) { this.sitting = false; p.camera = null; return }
    if (!s) return
    this.sitting = true; p.yaw = s.yaw; p.pitch = s.pitch
    const eye = new T.Vector3(s.x, s.y + 1.17, s.z), from = p.pos.clone()
    from.y += 1.62; let k = 0
    p.camera = (cam, dt) => {
      const a = p.axes()
      if (!p.frozen && (a.f || a.s) || this.away) { this.sitting = false; p.camera = null; return }
      k = Math.min(1, k + dt * 2)
      cam.position.copy(from).lerp(eye, k * k * (3 - 2 * k)); cam.up.set(0, 1, 0)
      const c = Math.cos(p.pitch); cam.lookAt(cam.position.x + Math.cos(p.yaw) * c, cam.position.y + Math.sin(p.pitch), cam.position.z + Math.sin(p.yaw) * c)
    }
    if (this.t.ctx.world.annex) void this.t.ctx.ui.say('', 'Die Lampe wirft einen stillen Kreis auf die Seite.')
  }
  /** Dog and top are built once. */
  build() {
    const { ctx } = this.t
    for (const o of this.items) if (o !== this.desk && o !== this.seat) o.off = false
    if (this.group) { this.group.visible = true; return }
    const g = (this.group = new T.Group()), b = new Builder('deck', ctx.q, ctx.mats, new Physics(), true)
    const dog = b.part('dog', DOG.x, A, DOG.z, () => {
      b.use('paint', 0x8a5a30).ball(-0.05, 0.47, 0, 0.17, 12, 1).ball(0.16, 0.48, 0, 0.16, 12, 1).tube([[-0.24, 0.48, 0], [0, 0.49, 0], [0.24, 0.5, 0]], f => 0.15 + 0.02 * Math.sin(f * 3), 12)
      b.use('paint', 0x1f1a17).tube([[-0.26, 0.55, 0], [-0.02, 0.57, 0], [0.2, 0.57, 0]], 0.13, 12)
      b.use('paint', 0x8f5f34); for (const [x, z] of [[-0.24, 0.09], [-0.24, -0.09], [0.22, 0.09], [0.22, -0.09]]) b.tube([[x, 0.44, z], [x - 0.02, 0.22, z], [x, 0.03, z]], f => 0.055 - 0.018 * f, 8).ball(x + 0.02, 0.03, z, 0.042, 8, 0.7)
      b.tube([[0.24, 0.55, 0], [0.34, 0.68, 0]], 0.085, 9)
    })
    dog.add(b.part('dogHead', DOG.x + 0.37, A + 0.74, DOG.z, () => {
      b.use('paint', 0x93633a).ball(0, 0, 0, 0.1, 12).tube([[0.03, -0.015, 0], [0.24, -0.04, 0]], f => 0.075 - 0.018 * f, 10).ball(0.2, -0.085, 0, 0.055, 8)
      b.use('paint', 0x140f0d).ball(0.255, -0.02, 0, 0.022, 7); for (const s of [1, -1]) b.ball(0.075, 0.04, s * 0.056, 0.014, 6)
      b.use('paint', 0x6a4322); for (const s of [1, -1]) b.sheet([[[-0.02, 0.09, s * 0.05], [0.05, 0.08, s * 0.08]], [[0.01, -0.01, s * 0.115], [0.07, -0.0, s * 0.11]]], s < 0)
    }), b.part('dogTail', DOG.x - 0.29, A + 0.56, DOG.z, () => b.use('paint', 0x2a211c).tube([[0, 0, 0], [-0.04, 0.12, 0], [-0.01, 0.2, 0]], f => 0.032 - 0.014 * f, 7)))
    b.parts.dogHead.position.set(0.37, 0.74, 0); b.parts.dogTail.position.set(-0.29, 0.56, 0)
    const spin = b.part('top', TOP.x, A, TOP.z, () => {})
    spin.add(b.part('topBody', 0, 0, 0, () => { b.use('paint', 0xa93824).lathe([[0, 0], [0.01, 0.018], [0.045, 0.045], [0.062, 0.07]], 20); b.use('paint', 0xe2c069).lathe([[0.062, 0.07], [0.062, 0.084], [0.046, 0.094]], 20); b.use('paint', 0xa93824).lathe([[0.046, 0.094], [0.01, 0.1], [0.008, 0.145], [0, 0.147]], 12); b.use('paint', 0xf4efe2).box(0.02, 0.055, 0.0945, 0.0965, -0.006, 0.006) }))
    for (const _ of b.flush(g)) void _
    this.parts = b.parts
    ctx.world.ship.add(g); g.updateMatrixWorld(true)
  }
  stop() { if (this.group) this.group.visible = false; this.leavePhoto(); if (this.sitting) { this.sitting = false; this.t.ctx.player.camera = null } this.swim = null; this.away = false; this.map?.remove(); this.map = null }

  // ---- overboard ------------------------------------------------------------------
  private jump(side: number) {
    const { player: p } = this.t.ctx
    this.swim = { v: 3.2, y: p.pos.y + 1.6, wet: false, side, x: p.pos.x, z: side * (halfBeam(p.pos.x, 8) + 1), yaw: p.yaw, t: 0 }
    this.away = true
    for (const o of this.items) o.off = true
    p.camera = cam => this.look(cam)
  }
  private look(cam: T.PerspectiveCamera) {
    const s = this.swim!, p = this.t.ctx.player, c = Math.cos(p.pitch)
    cam.position.set(s.x, s.y, s.z); cam.up.set(0, 1, 0)
    cam.lookAt(s.x + Math.cos(p.yaw) * c, s.y + Math.sin(p.pitch), s.z + Math.sin(p.yaw) * c)
    if (s.wet) cam.rotateZ(Math.sin(s.t * 0.9) * 0.03)
  }
  private swimming(dt: number) {
    const s = this.swim!, { player: p, sound, sea, ui } = this.t.ctx, h = (sea.height(s.x, s.z) || 0) + 0.34
    s.t += dt
    const { f, s: q, fast } = p.frozen ? { f: 0, s: 0, fast: false } : p.axes(), v = s.wet ? (fast ? 1.5 : 0.95) : 0.6, c = Math.cos(p.yaw), n = Math.sin(p.yaw)
    let x = s.x + (c * f - n * q) * v * dt, z = s.z + (n * f + c * q) * v * dt
    if (!s.wet) {
      z += s.side * 3.4 * dt; s.v -= 9.81 * dt; s.y += s.v * dt; p.pitch += (-0.5 - p.pitch) * dt * 1.5
      if (s.y < h) { s.wet = true; s.t = 0; sound.play('dive'); p.pitch = 0.12; this.t.note('', 'swim'); void ui.say('', 'Zwei Grad unter null. Zurück geht es mit der Aktionstaste.', 5) }
    } else {
      s.y = h + 0.05 * Math.sin(s.t * 2.1) - 0.5 * Math.exp(-s.t * 2.2)
      if (Math.hypot(f, q) > 0.2 && Math.floor(s.t * 0.9) !== Math.floor((s.t - dt) * 0.9)) sound.play('swim', { volume: 0.5 })
    }
    if (Math.abs(z) > halfBeam(x, 0.5) + 0.8 || Math.abs(x) > 136) { s.x = Math.max(-240, Math.min(240, x)); s.z = Math.max(-190, Math.min(190, z)) }
    if (s.wet) ui.use('An Bord ziehen lassen')
  }
  /** The action key while away. */
  use() {
    if (!this.swim?.wet) return
    const { ctx } = this.t
    void travel(ctx, 'boat', () => { this.swim = null; this.away = false; ctx.player.camera = null; for (const o of this.items) if (o !== this.desk && o !== this.seat) o.off = false }, { x: 30, y: B, z: this.swim.side * 10, yaw: this.swim.side * Math.PI / 2 }).then(() => ctx.player.lock())
  }

  // ---- photographs -----------------------------------------------------------------
  startPhoto() {
    const { ctx } = this.t, { camera: c, player: p, ui } = ctx
    if (this.photo || this.swim) return
    const slide = (label: string, min: number, max: number, step: number, v: number, on: (v: number) => void) => el('label', {}, label, el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(v), oninput: (e: Event) => on(+(e.target as HTMLInputElement).value) }))
    const f = { x: c.position.x, y: c.position.y, z: c.position.z, yaw: p.yaw, pitch: p.pitch, roll: 0, fov: c.fov, ex: 1, bar: el('div.photo') }
    f.bar.append(slide('Zoom', 12, 90, 1, 102 - c.fov, v => { f.fov = 102 - v }), slide('Licht', 0.4, 2, 0.05, 1, v => { f.ex = v }), slide('Neigung', -30, 30, 1, 0, v => { f.roll = (v * Math.PI) / 180 }),
      el('button.b.main', { onclick: () => this.shoot() }, 'Auslösen'), el('button.b', { onclick: () => this.leavePhoto() }, 'Fertig'))
    document.getElementById('hud')!.append(f.bar)
    document.getElementById('hud')!.classList.add('shooting')
    this.photo = f; this.away = true; ui.use(null); p.loose = true; if (document.pointerLockElement) document.exitPointerLock()
    const home = new T.Vector3(f.x, f.y, f.z), exposure = ctx.renderer.toneMappingExposure, base = c.fov
    p.camera = (cam, dt) => {
      const { f: a, s, fast } = p.frozen ? { f: 0, s: 0, fast: false } : p.axes(), v = (ctx.world.annex?.enclosed ? 1.6 : 6) * (fast ? 2.5 : 1) * dt, cp = Math.cos(p.pitch)
      const q = new T.Vector3(f.x + (Math.cos(p.yaw) * cp * a - Math.sin(p.yaw) * s) * v, f.y + Math.sin(p.pitch) * a * v, f.z + (Math.sin(p.yaw) * cp * a + Math.cos(p.yaw) * s) * v), zone = ctx.world.annex?.bounds[0]
      const ok = zone ? q.x > zone[0] + 0.2 && q.x < zone[1] - 0.2 && q.y > zone[2] + 0.7 && q.y < zone[3] - 0.15 && q.z > zone[4] + 0.2 && q.z < zone[5] - 0.2 : q.distanceTo(home) < (ctx.world.current === 'deck' ? 120 : 2.5) && q.y > 1
      if (ok) { f.x = q.x; f.y = q.y; f.z = q.z }
      cam.position.set(f.x, f.y, f.z); cam.up.set(0, 1, 0)
      cam.lookAt(f.x + Math.cos(p.yaw) * cp, f.y + Math.sin(p.pitch), f.z + Math.sin(p.yaw) * cp); cam.rotateZ(f.roll)
      if (cam.fov !== f.fov) { cam.fov = f.fov; cam.updateProjectionMatrix() }
      ctx.renderer.toneMappingExposure = exposure * f.ex
    }
    this.restore = () => { ctx.renderer.toneMappingExposure = exposure; c.fov = base; c.updateProjectionMatrix() }
  }
  private restore = () => {}
  private shoot() {
    const { ctx } = this.t, v = ctx.renderer.domElement
    ctx.pipeline.render(ctx.scene, ctx.camera)
    v.toBlob(b => { if (b) { download(`Titanic-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`, b); ctx.sound.play('click'); this.t.note('', 'photo') } }, 'image/png')
  }
  /** True when there was a photograph in the making. */
  leavePhoto(): boolean {
    if (!this.photo) return false
    this.photo.bar.remove(); this.photo = null; this.away = false; document.getElementById('hud')!.classList.remove('shooting')
    this.restore(); this.t.ctx.player.camera = null; this.t.ctx.player.loose = false; this.t.ctx.player.lock()
    return true
  }

  // ---- rooms of the passages -----------------------------------------------------------
  private letter() {
    const c = this.cell()
    if (!c) return
    const k = keepsake(c)
    void this.t.ctx.ui.panel(k.name, root => root.append(el('p.dim', {}, `Kabine ${code(c)} · erfundene Erinnerung`), el('p', {}, k.front), el('details', {}, el('summary', {}, k.turn), el('p', {}, k.back)), el('div.paper', {}, `Meine Liebe,\n${k.line}\nBis bald, ${k.author}`)))
  }
  private cell() {
    const { world, player: { pos: p } } = this.t.ctx, a = world.annex
    if (!a?.id.startsWith('hall')) return undefined
    return layouts[+a.id[4]].find(c => { if (!c.kind || c.kind === 'casing' || c.kind === 'gate') return false; const f = footprint(c); return p.x > f.left && p.x < f.right && p.z > f.low + 0.3 && p.z < f.high - 0.1 })
  }

  update(dt: number) {
    const { ctx } = this.t, p = ctx.player.pos
    if (this.swim) { this.swimming(dt); return }
    if (this.photo) return
    const out = !ctx.world.annex && ctx.world.current === 'deck'
    if (this.group) this.group.visible = out
    if (out && this.group!.visible && Math.abs(p.y - A) < 2) {
      const { dogHead: h, dogTail: l, topBody: o } = this.parts, near = Math.hypot(p.x - DOG.x, p.z - DOG.z) < 4
      this.joy = Math.max(0, this.joy - dt)
      h.rotation.y += ((near ? Math.max(-0.9, Math.min(0.9, -Math.atan2(p.z - DOG.z, p.x - DOG.x))) : 0) - h.rotation.y) * Math.min(1, dt * 4)
      h.rotation.x = this.joy ? 0.25 : 0; l.rotation.x = Math.sin(ctx.time * (this.joy ? 22 : 7)) * (near ? 0.5 : 0.12)
      if (this.spin > 0) { this.spin -= dt; o.rotation.y += dt * Math.min(40, this.spin * 4) } else this.spin = 0
      const want = this.spin > 7 ? 0.03 : this.spin > 0 ? 0.03 + (7 - this.spin) * 0.07 : 1.2
      this.tilt += (want - this.tilt) * Math.min(1, dt * 3)
      const w = ctx.time * 5; this.parts.top.rotation.set(Math.sin(this.spin ? w : 1) * this.tilt, 0, Math.cos(this.spin ? w : 1) * this.tilt)
      this.parts.top.position.y = A + (this.spin ? 0 : 0.03)
    }
    if ((this.mapAge += dt) > 0.2) {
      this.mapAge = 0
      if (this.sitting && Math.hypot(p.x - this.seat.x, p.z - this.seat.z) > 3) { this.sitting = false; ctx.player.camera = null }
      if (!this.sitting) {
        const s = this.seats().reduce<{ x: number; y: number; z: number } | null>((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < (a ? Math.hypot(a.x - p.x, a.z - p.z) : 1.6) ? b : a), null)
        this.seat.off = !s || Math.abs(s.y - p.y) > 1
        if (s) { this.seat.x = s.x; this.seat.y = s.y + 1; this.seat.z = s.z }
      }
      const c = this.cell()
      this.desk.off = !(c?.kind === 'class1' && c.number)
      if (c && !this.desk.off) Object.assign(this.desk, { x: c.x - c.dir * (c.w / 2 - 0.4), y: p.y + 1, z: c.z + c.dir * 1.5 })
      if (c && c.key !== this.room) ctx.ui.place(c.number ? `${code(c)} · ${c.title}` : c.title)
      this.room = c?.key ?? ''
      this.minimap()
    }
  }
  /** Passages around the player; off unless wanted. */
  private minimap() {
    const { world, player } = this.t.ctx, hall = world.annex?.id.startsWith('hall') ? +world.annex.id[4] : -1
    if (hall < 0 || !load('map', false)) { this.map?.remove(); this.map = null; return }
    if (!this.map) { this.map = el('canvas.map', { width: 320, height: 200, 'aria-hidden': 'true' }); document.getElementById('hud')!.append(this.map) }
    const g = this.map.getContext('2d')!, k = 6.6, p = player.pos
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 320, 200); g.translate(160, 100)
    for (const c of layouts[hall]) { if (!c.kind || c.kind === 'casing' || Math.abs(c.x - p.x) > 30) continue; const f = footprint(c); g.fillStyle = c.kind === 'gate' ? '#e0b66a' : 'rgba(246,240,228,.34)'; g.fillRect((f.left - p.x) * k + 1, f.low * k + 1, (f.right - f.left) * k - 2, (f.high - f.low) * k - 2) }
    g.translate(0, p.z * k); g.rotate(player.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 7); g.lineTo(-7, -7); g.fill()
  }
}
