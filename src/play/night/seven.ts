/** Boat 7, starboard, 0:45: the first boat, half empty. Help with loading and lowering, or leave with it and watch from the water. */
import * as T from 'three'
import type { Night } from '../night.ts'
import { SEVEN } from '../night.ts'
import type { Person } from '../../world/people.ts'
import { DECK } from '../../core/plan.ts'

const S = Math.PI / 2
type Boat = NonNullable<Night['boat']>

export async function seven(n: Night, skipped: boolean): Promise<string | void> {
  const s = n.stage!, { ui, sound, player } = n.ctx
  if (skipped) { s.setTime(88); n.ctx.sea.speed = 0; n.dropIce(true); n.crowdDeck(1); n.put({ ...s.spot('radio') }); await s.wait(0.2) }
  await n.hour(99, 'Die Boote werden klargemacht. Sieh dich um', () => s.spot('radio'))
  player.freeze(true)
  const go = await s.follow(ui.choose('Der Erste Offizier Murdoch lässt an Steuerbord das erste Boot fieren.', ['Dort helfen', 'Nach Backbord gehen']))
  player.freeze(false); player.lock()
  if (go !== 0) return
  const boat = n.makeBoat('7')
  s.dismiss(n.mates.murdoch)
  const m = n.mates.murdoch = n.person('officer', { x: SEVEN.x + 2.4, y: DECK.boat, z: 9.9 }, Math.PI, 'stand', 11); m.attentive = true
  n.person('sailor', { x: SEVEN.x - 3.4, y: DECK.boat, z: 10.6 }, S, 'work', 77)
  const groups: { p: Person[]; at: [number, number]; who: string; ask: string; seats: [number, number][] }[] = [
    { p: [], at: [21.6, 9.6], who: 'Ein Herr', ask: 'Hier oben ist es wärmer als in so einer Nussschale. … Nun gut. Komm, meine Liebe.', seats: [[-1.1, 0.5], [-1.1, -0.5]] },
    { p: [], at: [23.4, 8.9], who: 'Eine Dame', ask: 'Ist es wirklich ernst? Dann steige ich ein. Mein Mann kommt nach.', seats: [[1.6, 0.35]] },
    { p: [], at: [30.4, 9.2], who: 'Ein junges Paar', ask: 'Nur zusammen. Dürfen wir? … Danke.', seats: [[1.6, -0.4], [2.5, 0.05]] },
  ]
  groups.forEach((g, i) => g.seats.forEach((_, k) => { const p = n.person(k === 0 && i !== 0 ? 'lady' : k ? (i ? 'gentleman' : 'lady') : 'gentleman', { x: g.at[0] + k * 0.8, y: DECK.boat, z: g.at[1] + k * 0.2 }, S, 'stand', 120 + i * 3 + k); p.attentive = true; g.p.push(p) }))
  s.goal('Geh zu Boot 7, Steuerbord', SEVEN, [['Offizier', 'Nach Steuerbord, auf die andere Seite!']])
  s.want = Math.max(s.now, 101)
  await s.reach(SEVEN, 3.4)
  s.goal(null)
  await s.say('Erster Offizier Murdoch', 'Das Boot ist klar, aber niemand will einsteigen. Reden Sie mit den Leuten.', 3.8)
  // Everybody can be asked; the boat can go at any moment.
  let busy = false, off = false, asked = 0
  const drops = groups.map(g => {
    const drop = s.offer('Platz im Boot anbieten', { x: g.at[0] + 0.3, y: DECK.boat, z: g.at[1] }, 2.1, () => {
      busy = true; drop(); asked++
      void s.say(g.who, g.ask, 4).then(async () => {
        await n.dark(true, 0.25)
        g.p.forEach((p, k) => { p.attentive = false; p.pose = 'sit'; boat.crew.push({ p, seat: new T.Vector3(g.seats[k][0], 0.02, g.seats[k][1]), yaw: Math.PI }) })
        await n.dark(false, 0.35); busy = false; tell()
      }).catch(() => {})
    }, () => !busy && !off)
    return drop
  })
  const fall = { x: SEVEN.x + 0.6, y: DECK.boat, z: 10.5 }
  drops.push(s.offer('Boot fieren lassen', fall, 1.9, () => { off = true }, () => !busy && !off))
  s.later(() => { for (const d of drops) d() })
  const tell = () => { if (off) return; asked < 3 ? s.goal('Sprich die Leute an oder gib das Boot frei', null) : s.goal('Gib das Boot frei', fall) }
  tell(); s.want = Math.max(s.now, 104)
  await s.until(() => off && !busy)
  s.goal(null); n.note('loading')
  await s.say('Erster Offizier Murdoch', 'Es hat Platz für fünfundsechzig. Nicht einmal die Hälfte ist besetzt.', 3.6)
  player.freeze(true)
  const pick = await s.follow(ui.choose('Am Riemen fehlt noch jemand.', ['Einsteigen', 'An Bord bleiben und fieren']))
  player.freeze(false)
  if (pick === 0) { n.log.boat = 'seven'; n.note('seven'); n.keep(); await n.ride(); return 'wache' }
  player.lock()
  // Two falls, one pair of hands each: the boat has to stay level.
  let level = DECK.boat - 0.05, tilt = 0, away = 0, lean = 1, idle = s.t, warned = false
  const end = s.anywhere(() => (tilt > 0 ? 'Vorn nachgeben' : 'Achtern nachgeben'), () => { idle = s.t; tilt -= Math.sign(tilt) * 0.055; lean = -lean; sound.play('creak', { volume: 0.2, x: SEVEN.x, y: DECK.boat, z: 12 }) })
  s.goal('Halte das Boot waagerecht', null)
  const g = boat.g, from = new T.Vector3(), to = new T.Vector3()
  // Leaning over the rail: the boat below is what counts now.
  await n.dark(true, 0.25)
  player.camera = cam => {
    from.set(SEVEN.x - 1.4, DECK.boat + 1.9, 14.5).applyMatrix4(n.ctx.world.ship.matrixWorld)
    g.getWorldPosition(to); to.y += 0.4
    cam.position.copy(from); cam.up.set(0, 1, 0); cam.lookAt(to)
  }
  s.later(() => { player.camera = null })
  await n.dark(false, 0.35)
  const lower = s.frame(dt => {
    if (g.position.y > 0.3) {
      tilt += dt * 0.02 * lean * (1 + 0.5 * Math.sin(s.t))
      // Others help when the hand stays still.
      if (s.t - idle > 6) { tilt *= 1 - dt * 1.5; if (Math.abs(tilt) < 0.01) { lean = -lean; idle = s.t - 3 } }
      if (Math.abs(tilt) > 0.13) { tilt = Math.sign(tilt) * 0.13; if (!warned) { warned = true; void ui.say('Erster Offizier Murdoch', 'Halt! Gleichmäßig!', 2) } } else level -= dt * 1.15
    }
    g.userData.list = tilt; g.userData.set(level, away)
  })
  await s.until(() => g.position.y < 0.32)
  lower(); end(); s.goal(null); sound.play('splash', { volume: 0.4, x: SEVEN.x, y: 0, z: 16 })
  s.want = Math.max(s.now, 105)
  // It rows off by itself while the story goes on at the other side.
  let t = s.t
  n.boat = null; s.outside.add(g)
  const stop = s.keep(() => {
    away += (s.t - t) * Math.min(1.9, 0.3 + away * 0.1); t = s.t; g.userData.list = 0; g.userData.set(level, away)
    if (!g.parent || away > 120) { stop(); boat.drop(); s.dismiss(...boat.crew.map(c => c.p)); g.removeFromParent() }
  })
  await s.wait(3)
  await n.dark(true, 0.25); player.camera = null; player.lock(); await n.dark(false, 0.35)
  await s.say('Erster Offizier Murdoch', 'Gut gemacht. Drüben an Backbord können sie Sie brauchen.', 3.4)
}

/** Seat in the boat: view and place of the player. */
export function sit(n: Night, boat: Boat, away: { v: number }) {
  const s = n.stage!, { player } = n.ctx, hold = player.pos.clone(), eye = new T.Vector3(), f = new T.Vector3()
  player.yaw = -boat.side * S; player.pitch = 0.04
  player.camera = cam => {
    eye.copy(boat.eye).applyMatrix4(boat.g.matrixWorld)
    const c = Math.cos(player.pitch)
    f.set(Math.cos(player.yaw) * c, Math.sin(player.pitch), Math.sin(player.yaw) * c)
    cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(eye.add(f)); cam.rotateZ(-boat.g.rotation.x * 0.6)
  }
  s.later(() => { player.camera = null })
  s.frame(() => { player.pos.copy(hold); player.speed = 0; boat.g.userData.set(DECK.boat, away.v) })
  // Afloat from the first moment: the falls are far behind.
  boat.g.userData.set(DECK.boat, away.v)
}
/** Oars out, `turn` in strokes. */
export function oars(boat: Boat, turn: number) {
  for (const [k, o] of Object.entries(boat.g.userData.oars as Record<string, T.Group>)) {
    const side = k.endsWith('-1') ? -1 : 1, a = turn * 6.283
    if (o.userData.z) { o.position.z = o.userData.z; o.position.y += 0.3; o.userData.z = 0 }
    o.rotation.set(side * (0.16 + 0.15 * Math.cos(a)), side * 0.5 * Math.sin(a), 0)
  }
}

/** On the water from 0:50 on: the lights go down slowly. */
export async function watch(n: Night, skipped: boolean): Promise<void> {
  if (n.log.boat !== 'seven') return
  const s = n.stage!, { ui } = n.ctx
  if (skipped) { await n.dark(true, 0.2); n.ctx.sea.speed = 0; n.crowdDeck(1); s.setTime(110) }
  s.boats(2)
  const boat = n.boat ?? n.makeBoat('7'), away = { v: 62 }
  const start = s.now
  sit(n, boat, away); oars(boat, 0.1)
  s.frame(dt => { away.v = Math.min(150, away.v + dt * 0.25); oars(boat, 0.1 + 0.02 * Math.sin(s.t * 0.7)) })
  await s.wait(0.3); await n.dark(false, 1)
  const hold = n.ctx.player.pos.clone(), lines: [number, string, string][] = [[start, 'Matrose', 'Weiter weg, sonst zieht sie uns mit. Dann warten wir.'], [135, 'Eine Dame', 'Seht, die Fenster stehen schräg.'], [160, '', 'Noch immer spielt dort drüben Musik.'], [185, 'Matrose', 'Jetzt lassen sie das letzte Boot hinunter.']]
  n.ctx.sound.music('hymn')
  if (s.steady) {
    for (const [at, who, text] of lines) void s.until(() => s.now >= at).then(() => ui.say(who, text, 4), () => {})
    await n.hour(194, 'Warte auf dem Wasser', () => hold, false)
  } else for (const [i, [at, who, text]] of lines.entries()) {
    if (i) { await n.dark(true, 0.8); s.setTime(at); away.v += 12; await s.wait(0.5); await n.dark(false, 1) }
    s.goal(i ? 'Warte auf dem Wasser' : 'Sieh dich um')
    await s.say(who, text, 4); await s.wait(i ? 4.5 : 6)
  }
  await n.dark(true, 1)
}
