/** The morning after: first light, ice all around, the Carpathia, and what remains to be told. */
import * as T from 'three'
import type { Night } from '../night.ts'
import { el, row } from '../../ui/ui.ts'
import { createBerg } from '../../world/berg.ts'
import { lifeboat, made } from '../night-fx.ts'
import { free, smooth } from '../night-stage.ts'
import { bridgeReply } from './mirror.ts'
import { postscripts } from './texts.ts'
import type { Ctx } from '../../core/world.ts'

/** R.M.S. Carpathia, 170 m: one tall funnel in red and black, four masts. Bow towards +x, waterline at y = 0. */
function carpathia(ctx: Ctx) {
  return made(ctx, b => {
    const L = 85, seg = b.q.tier > 1 ? 26 : 14
    const w = (u: number) => 9.8 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.6), top = (u: number) => 9.2 + 2.6 * u * u
    for (const s of [1, -1]) {
      const line = (y: (u: number) => number, k: number) => Array.from({ length: seg + 1 }, (_, i) => { const u = -1 + (2 * i) / seg; return [u * L, y(u), s * w(u) * k] as const })
      b.use('matte', 0x7a2a20).sheet([line(() => -0.5, 0.95), line(() => 0.7, 0.97)], s < 0)
      b.use('matte', 0x16181c).sheet([line(() => 0.7, 0.97), line(top, 1)], s < 0)
      b.use('matte', 0xe8e4d8).sheet([line(top, 1), line(u => top(u) + 1.1, 1)], s < 0)
      b.use('lit', 0xffc980); for (let i = 0; i < 44; i++) { const u = -0.86 + i * 0.04; if (i % 3) b.box(u * L - 0.25, u * L + 0.25, 6, 6.5, s * w(u) - (s > 0 ? 0.02 : 0.12), s * w(u) + (s > 0 ? 0.12 : 0.02)) }
    }
    b.use('matte', 0xa98a62).sheet([Array.from({ length: seg + 1 }, (_, i) => { const u = -1 + (2 * i) / seg; return [u * L, top(u) + 0.1, w(u)] as const }), Array.from({ length: seg + 1 }, (_, i) => { const u = -1 + (2 * i) / seg; return [u * L, top(u) + 0.1, -w(u)] as const })], false)
    b.use('matte', 0xeeeadf).box(-34, 30, 9.5, 13.2, -7.4, 7.4).box(-26, 27, 13.2, 16.2, -6.2, 6.2).box(18, 26, 16.2, 19, -7.6, 7.6).box(-62, -46, 10, 13, -6, 6).box(44, 56, 10.4, 12.6, -4, 4)
    b.use('lit', 0xffd9a0); for (const s of [1, -1]) for (let i = 0; i < 18; i++) b.box(-31 + i * 3.3, -29.8 + i * 3.3, 11.2, 12.2, s * 7.4 - 0.05, s * 7.4 + 0.05); b.box(25.95, 26.1, 17.2, 18.2, -6, 6)
    b.at(-2, 16, 0, () => { b.use('matte', 0xb23a24).cyl(0, 0, 0, 2.5, 2.5, 15, 18); b.use('matte', 0x14161a).cyl(0, 15, 0, 2.5, 2.5, 3.6, 18); for (const y of [5, 9.5]) b.cyl(0, y, 0, 2.54, 2.54, 0.25, 18) }, 0, 0, 0.05)
    b.use('matte', 0xb08a58); for (const x of [-60, -36, 36, 58]) b.rod([x, 9, 0], [x - 2, 46, 0], 0.32, 7)
    b.use('matte', 0x2a2420); for (const [p, q] of [[58, 84], [36, 20], [-36, -20], [-60, -84]]) b.rod([p - 2, 45, 0], [q, 11, 0], 0.07, 4)
    b.use('matte', 0xe8e0cc); for (const s of [1, -1]) for (let i = 0; i < 6; i++) b.at(-24 + i * 9, 17.2, s * 6.6, () => b.lathe([[0.01, -0.6], [0.7, -0.3], [1, 0.3], [1, 0.4]], 8, 3.4, 1))
  }).g
}

export async function morning(n: Night) {
  const s = n.stage!, { ctx } = n, { ui, sound, player, world, sky, sea, scene } = ctx
  s.cut(); s.release(); n.kit?.rest()
  document.getElementById('end')!.hidden = true
  n.morning = true; world.only = []; s.freePose = true; world.pose.trim = world.pose.heel = world.pose.sink = 0; sea.speed = 0
  const all = new T.Group(); scene.add(all)
  const boat = lifeboat(ctx, 11, 7).g; all.add(boat)
  const others = [[-46, 30, 0.6], [-70, -28, -0.9], [38, 74, 2.2]].slice(0, ctx.q.tier ? 3 : 1).map(([x, z, r], i) => { const g = lifeboat(ctx, 9, 20 + i).g; g.position.set(x, 0, z); g.rotation.y = r; all.add(g); return g })
  const bergs = [[240, -330, 1, 0.4], [-420, -250, 1.3, 2], [150, 520, 0.8, 4], [-180, 380, 0.5, 1]].slice(0, ctx.q.tier ? 4 : 2).map(([x, z, k, r]) => { const g = createBerg(ctx.q); g.position.set(x, 0, z); g.scale.setScalar(k); g.rotation.y = r; all.add(g); return g })
  const ship = carpathia(ctx); all.add(ship)
  const c = document.createElement('canvas'); c.width = c.height = 64
  const a = c.getContext('2d')!, gr = a.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.2, '#ffe9b8'); gr.addColorStop(1, '#ffc97000'); a.fillStyle = gr; a.fillRect(0, 0, 64, 64)
  const glint = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); glint.scale.setScalar(16); glint.renderOrder = 12; glint.visible = false; all.add(glint)
  s.later(() => { all.remove(...bergs); for (const g of bergs) free(g); free(all); all.removeFromParent(); glint.material.map?.dispose(); glint.material.dispose(); world.only = null; player.camera = null; s.freePose = false; n.morning = false })

  const eye = new T.Vector3(), f = new T.Vector3()
  player.freeze(false); player.yaw = -0.9; player.pitch = 0.03
  player.camera = cam => {
    eye.set(-2.7, 1.5, 0.1).applyMatrix4(boat.matrixWorld)
    const k = Math.cos(player.pitch); f.set(Math.cos(player.yaw) * k, Math.sin(player.pitch), Math.sin(player.yaw) * k)
    cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(eye.add(f)); cam.rotateZ(-boat.rotation.x * 0.6)
  }
  const from = new T.Vector3(900, 0, -1050), to = new T.Vector3(92, 0, -104)
  let near = 0, want = 0.35, reply = -1
  s.frame(dt => {
    boat.position.y = 0.04 * Math.sin(s.t * 0.8); boat.rotation.set(0.018 * Math.sin(s.t), 0, 0.014 * Math.sin(s.t * 0.7)); boat.updateMatrixWorld()
    others.forEach((o, i) => { o.position.y = 0.05 * Math.sin(s.t * 0.7 + i); o.rotation.x = 0.03 * Math.sin(s.t * 0.9 + i * 2) })
    if (!player.calm) bergs.forEach((o, i) => { o.position.y = 0.25 * Math.sin(s.t * 0.25 + i) })
    near = Math.min(want, near + dt * 0.03)
    ship.position.lerpVectors(from, to, smooth(near)); ship.rotation.y = Math.PI - 0.72 + 0.5 * smooth(near)
    if (reply >= 0) { reply += dt; const r = bridgeReply(reply, player.calm); glint.visible = r.light > 0.02; glint.material.opacity = r.light; glint.position.set(24, 18, 7.5).applyMatrix4(ship.matrixWorld) }
  })
  const time = async (t: 'night' | 'dusk' | 'day') => { await n.dark(true, 1); sky.set(t); await s.wait(0.3); await n.dark(false, 1.4) }
  sky.set('night'); s.setTime(300); s.freePose = true
  await s.wait(0.3); await n.dark(false, 1.6)
  s.goal('Warte auf den Morgen')
  await s.say('', 'Vier Uhr. Es ist bitterkalt, und niemand spricht.', 3.6)
  if (!ctx.sound.muted) sound.play('rocket', { volume: 0.15, x: 400, y: 0, z: -480 })
  await s.say('Matrose', 'Raketen! Dort! Da kommt jemand.', 3)
  s.setTime(322); await time('dusk')
  s.goal('Grüße den Dampfer mit dem Spiegel')
  void ui.say('', 'Als es hell wird, stehen ringsum Eisberge. Zwischen ihnen kommt ein Dampfer näher.', 4.4)
  // The mirror answers only when one looks towards the ship.
  let sent = false
  const look = new T.Vector3(), v = new T.Vector3(), facing = () => ctx.camera.getWorldDirection(look).setY(0).normalize().angleTo(v.copy(ship.position).setY(0).normalize()) < 0.3
  const drop = s.anywhere(() => (facing() ? 'Mit dem Spiegel blinken' : 'Zum Dampfer drehen'), () => { if (facing()) sent = true; else player.yaw = Math.atan2(ship.position.z, ship.position.x) })
  const limit = s.t + 40
  await s.until(() => sent || s.t > limit); drop()
  if (sent) { reply = 0; n.note('mirror'); sound.play('whistle', { volume: 0.12 }); void ui.say('', 'Auf der Brücke blinkt es zweimal. Man hat euch gesehen.', 4) }
  s.goal('Die Carpathia kommt'); want = 1
  await s.until(() => near > 0.94)
  s.setTime(430); await time('day'); n.note('morning')
  await s.say('', 'Die Carpathia nimmt rund 700 Menschen auf. Vier Stunden sucht sie zwischen dem Eis, dann fährt sie nach New York.', 6)
  s.goal(null)
  const stay = async () => { player.freeze(false); const again = s.anywhere('Weiter', () => { again(); last() }) }
  const last = () => {
    player.freeze(true)
    ui.end(['15. April 1912, morgens', 'An Bord der Carpathia'], [
      { label: 'Was bleibt', main: true, on: () => { n.idle = last; void remains(n) } }, { label: 'Noch einmal umsehen', on: () => { document.getElementById('end')!.hidden = true; void stay() } },
      { label: 'Noch einmal spielen', on: () => void n.again() }, { label: 'Menü', on: () => n.leave() },
    ])
  }
  last()
  void s.until(() => false).catch(() => {})
}
/** Letter, drawing, telegram, sketchbook, sky, pictures: everything quiet in one list. */
function remains(n: Night) {
  const back = () => void remains(n), { log } = n
  return n.open('Was bleibt', root => {
    const list = el('div.list')
    list.append(row('Telegramm', 'Ein Wort an die Familie', () => void import('./telegram.ts').then(m => m.showTelegram(n, back))))
    if (log.letter === 'delivered') list.append(row('Der Brief ist angekommen', 'Drei Wochen später', () => void n.open('Bei Marie', r => { r.append(el('div.paper', {}, postscripts[log.postscript].reply)) }, back)))
    if (log.letter !== 'off') list.append(row('Unser Meer', 'Emilies Zeichnung fertig malen', () => void import('./draw.ts').then(m => m.showDrawing(n, back))))
    if (log.sketches) list.append(row('Skizzenbuch', `${log.sketches} von 3 Blättern`, () => void import('./papers.ts').then(m => m.showSketchbook(n, back))))
    if (log.has('kite') || log.has('sail') || log.has('whale')) list.append(row('Sternkarte', 'Die drei Sternbilder auf einem Blatt', () => void sky(n, back)))
    list.append(row('Logbuch', '', () => void import('./logbook.ts').then(m => m.showLogbook(n, back))), row('Fotoalbum', '', () => void import('./album.ts').then(m => m.showAlbum(n, back))))
    root.append(list, el('p.dim', {}, 'Die Personen dieser Nacht außer der Besatzung sind erfunden. Zeiten und Zahlen folgen den Untersuchungen von 1912.'))
  })
}
async function sky(n: Night, back: () => void) {
  const [{ skyPrint }, { keepButton, png }, { file }] = await Promise.all([import('./chart.ts'), import('./album.ts'), import('./logbook.ts')])
  return n.open('Sternkarte', root => { const c = skyPrint(); c.style.cssText = 'width:100%;border-radius:8px'; root.append(c, keepButton(n, c, 'Sternkarte'), el('button.b', { onclick: async () => file('Titanic-Sternkarte.png', await png(c)) }, 'Als Bild sichern')) }, back)
}
