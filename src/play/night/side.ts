/** Small things beside the way of the guided story: letter, steward, sketches, guest book, Paul's trunk. */
import type { Night } from '../night.ts'
import { made } from '../night-fx.ts'
import { free } from '../night-stage.ts'
import type { Builder } from '../../core/kit.ts'
import * as T from 'three'
import type { Sketch } from './texts.ts'

type XYZ = { x: number; y: number; z: number }
const papers = () => import('./papers.ts')
/** A sheet lying flat (or hanging, `up`), a little light on it so that it is found. */
export function sheet(b: Builder, o: XYZ, turn: number, up = false, s = 1) {
  b.lamp(o.x, o.y + (up ? 0.2 : 0.5), o.z + (up ? -0.5 : 0), 0.9, 0xffe0b0, 2.2)
  b.use('paper' in b.mats ? 'paper' : 'matte', 0xf0e4c8)
  b.at(o.x, o.y, o.z, () => {
    b.box(-0.11 * s, 0.11 * s, 0, 0.004, -0.15 * s, 0.15 * s)
    b.use('matte', 0x5a6f86); for (let i = 0; i < 4; i++) b.box(-0.075 * s, (0.04 + 0.02 * (i % 2)) * s, 0.0045, 0.0055, (-0.09 + i * 0.05) * s, (-0.082 + i * 0.05) * s)
  }, turn, up ? -Math.PI / 2 : 0)
}
export function trunk(b: Builder, o: XYZ, turn = 0) {
  b.lamp(o.x, o.y + 1.3, o.z - 0.7, 0.9, 0xffd9a0, 3)
  b.at(o.x, o.y, o.z, () => {
    b.use('matte', 0x6a4630).box(-0.45, 0.45, 0.02, 0.5, -0.26, 0.26)
    b.use('matte', 0xb08a58); for (const x of [-0.3, 0.3]) b.box(x - 0.03, x + 0.03, 0.01, 0.515, -0.27, 0.27)
    b.box(-0.46, 0.46, 0.34, 0.37, -0.27, 0.27)
    b.use('brass').box(-0.08, 0.08, 0.3, 0.42, -0.29, -0.262); for (const x of [-0.045, 0, 0.045]) b.cyl(x, 0.35, -0.292, 0.016, 0.016, 0.02, 8)
  }, turn)
}
export function guestBook(b: Builder, o: XYZ, turn = 0) {
  b.lamp(o.x, o.y + 0.5, o.z, 0.9, 0xffe0b0, 2.4)
  b.at(o.x, o.y, o.z, () => {
    b.use('matte', 0x5a2a24).box(-0.26, 0.26, 0, 0.02, -0.18, 0.18)
    b.use('matte', 0xf0e4c8); for (const s of [-1, 1]) b.at(s * 0.125, 0.024, 0, () => b.box(-0.12, 0.12, 0, 0.018, -0.165, 0.165), 0, 0, s * 0.07)
    b.use('matte', 0xb02a22).box(-0.05, -0.035, 0.04, 0.046, -0.2, 0.1); b.use('matte', 0x35506a).box(0.06, 0.1, 0.04, 0.046, -0.19, 0); b.use('matte', 0xd8c28a).box(0.15, 0.2, 0.045, 0.051, -0.19, -0.04)
  }, turn)
}
/** Place the things; returns nothing, cleaning up is added to `off`. */
export function side(n: Night, off: (() => void)[]) {
  const { log, ctx } = n, s = n.stage!
  if (log.path !== 'nacht') return
  const add = (at: XYZ, model: (b: Builder) => void, label: string | (() => string), r: number, on: () => void, when: () => boolean, stays = false) => {
    const g: T.Group = made(ctx, model).g, keep = { on: true }
    ctx.world.ship.add(g)
    // Far away or taken along it is not drawn.
    const look = () => { g.visible = keep.on && !ctx.world.annex && (stays || when()) && Math.hypot(at.x - ctx.player.pos.x, at.z - ctx.player.pos.z) < 30 && Math.abs(at.y - ctx.player.pos.y) < 4 }
    const t = window.setInterval(look, 400), drop = s.offer(label, at, r, on, when)
    look()
    off.push(() => { clearInterval(t); drop(); free(g); g.removeFromParent() })
  }
  const A = 15.2, quiet = () => log.beat !== 'eisberg' && log.beat !== 'untergang' && !ctx.player.camera
  const letter = { x: 17.45, y: A + 0.712, z: 0.12 }
  add(letter, b => sheet(b, letter, 0.5), 'Brief lesen', 1.7, () => void papers().then(m => m.showLetter(n)), () => quiet() && log.letter === 'off')
  // The steward by the staircase entrance takes the post.
  const post = { x: 33.5, y: 18.4, z: -9.2 }
  off.push(s.offer('Brief dem Steward geben', post, 2, () => { log.letter = 'delivered'; n.note('delivery'); ctx.sound.play('paper'); void ctx.ui.say('Steward', 'Ich gebe ihn in die Posttasche von Boot 11. Mehr kann ich nicht versprechen.', 3.6) }, () => quiet() && log.letter === 'carried' && n.minutes > 73))
  const sketch = (key: Sketch, at: XYZ, turn: number, up = false) => add(at, b => sheet(b, at, turn, up), 'Zeichnung ansehen', 1.7, () => { n.note(key); void papers().then(m => m.showSketch(n, key)) }, () => quiet() && !log.has(key))
  sketch('harbour', { x: 5.28, y: A + 0.692, z: 2.4 }, 1.9)
  sketch('passage', { x: 37.3, y: A + 0.664, z: -6.55 }, 0.7)
  sketch('horizon', { x: 34.05, y: 18.4 + 1.35, z: -7.37 }, 0, true)
  const chest = { x: 29.5, y: 18.4, z: -7.75 }
  add(chest, b => trunk(b, chest), () => (log.has('trunk') ? 'Hafenbild ansehen' : 'Reisekiste ansehen'), 1.9, () => void papers().then(m => m.showTrunk(n)), () => quiet() && n.minutes > 73, false)
  const book = { x: 12.05, y: A + 0.69, z: -4.4 }
  add(book, b => guestBook(b, book, Math.PI), 'Gästebuch lesen', 1.9, () => void papers().then(m => m.showBook(n)), quiet, true)
}
