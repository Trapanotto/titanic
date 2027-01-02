/** Late in the night: cabin, passage and staircase before boat D. And the three single scenes. */
import type { Night } from '../night.ts'
import { SEVEN } from '../night.ts'
import type { Person } from '../../world/people.ts'
import { BOATS } from '../../world/deck.ts'
import { DECK } from '../../core/plan.ts'
import { arrive, people } from '../travel.ts'
import { openRoom } from '../../annex/hall.ts'
import { made } from '../night-fx.ts'
import { free } from '../night-stage.ts'
import { guestBook, sheet } from './side.ts'
import { showBook, showLetter } from './papers.ts'
import { oars, sit } from './seven.ts'

const HP = Math.PI / 2
/** Passage of A deck, starboard: the cabin, the bell, Nora's door, the staircase. */
const A = 15.35, CABIN = { key: '1-113', x: 51.1, z: 7.2 }, BELL = { x: 45.3, y: A, z: 4.95 }, NORA = { x: 41.2, y: A, z: 6.6 }, GATE = { x: 36.5, y: A, z: 5.5 }
const POST = { x: 33.5, y: DECK.boat, z: -9.2 }
/** Below deck at this hour nobody strolls. False when the passage cannot be loaded. */
async function below(n: Night) {
  const s = n.stage!, { ctx } = n
  n.ctx.sea.speed = 0; n.dropIce(true)
  await s.follow(arrive(ctx, 'room/' + CABIN.key))
  people(ctx, null)
  return !!ctx.world.annex
}
/** The passage did not load: everything is at hand on deck. */
const shortcut = (n: Night) => { for (const k of ['jacket', 'letter', 'bell', 'nora'] as const) n.log.add(k); n.log.letter = 'carried'; return 'aufgang' }

export async function kabine(n: Night): Promise<string | void> {
  const s = n.stage!, { ctx } = n, { ui, player, sound } = ctx
  await n.dark(true, 0.1)
  if (!await below(n)) return shortcut(n)
  openRoom(ctx, CABIN.key)
  const bed = { x: CABIN.x - 1.15, y: A + 0.62, z: CABIN.z + 2.1 }, table = { x: CABIN.x + 1.46, y: A + 0.76, z: CABIN.z + 1.35 }
  const vest = made(ctx, b => { b.lamp(bed.x + 0.6, bed.y + 1, bed.z, 1, 0xffd9a0, 3); b.at(bed.x, bed.y, bed.z, () => { b.use('matte', 0xe6dcc2); for (let i = 0; i < 3; i++) for (const k of [-1, 1]) b.box(-0.3 + i * 0.2, -0.13 + i * 0.2, 0, 0.09, k > 0 ? 0.03 : -0.27, k > 0 ? 0.27 : -0.03); b.use('matte', 0x9a7a52).box(-0.34, 0.34, 0.03, 0.05, -0.03, 0.03) }, 0.4) }, false).g
  const note = made(ctx, b => sheet(b, table, 0.3), false).g
  for (const g of [vest, note]) { ctx.world.ship.add(g); s.later(() => { free(g); g.removeFromParent() }) }
  note.visible = n.log.letter === 'off'
  player.place({ x: CABIN.x + 0.1, y: A, z: CABIN.z + 1.9, yaw: -HP - 0.5 }); player.freeze(false)
  await s.wait(0.4); n.note('late')
  await n.dark(false, 1.2)
  s.flicker = 0.5; sound.play('creak', { volume: 0.5 })
  void ui.say('', 'Zehn vor zwei. Der Boden ist schief, und auf dem Gang ist es still.', 4)
  s.goal('Leg die Schwimmweste an', bed)
  await s.act('Weste anlegen', bed, 2.3)
  vest.visible = false; n.note('jacket'); sound.play('paper')
  if (n.log.letter === 'off') {
    s.goal('Nimm den Brief vom Tisch mit', table)
    while ((n.log.letter as string) === 'off') { await s.act('Brief lesen', table, 2); await showLetter(n); await s.wait(0.1) }
    note.visible = false
  }
  s.goal('Hinaus auf den Gang', { x: CABIN.x, y: A, z: 6 })
  await s.reach({ x: CABIN.x, y: A, z: 6 }, 1.3)
}

export async function gang(n: Night, skipped: boolean): Promise<string | void> {
  const s = n.stage!, { ctx } = n, { sound, ui } = ctx
  if (skipped) { await n.dark(true, 0.2); if (!await below(n)) return shortcut(n); ctx.player.place({ x: CABIN.x, y: A, z: 6, yaw: Math.PI }); ctx.player.freeze(false); await n.dark(false, 0.6) }
  const bell = made(ctx, b => { b.lamp(BELL.x, A + 1.9, BELL.z + 0.5, 1, 0xffd9a0, 3); b.at(BELL.x, A + 1.62, BELL.z, () => { b.use('furn/oak', 0x8a5638).box(-0.09, 0.09, 0.05, 0.3, -0.14, -0.1); b.use('brass').rod([0, 0.2, -0.12], [0, 0.2, 0.05], 0.014, 6); b.at(0, 0.02, 0.05, () => b.lathe([[0.1, 0], [0.085, 0.03], [0.06, 0.1], [0.045, 0.15], [0.001, 0.17]], 14)); b.use('matte', 0xb02a22).rod([0, 0.02, 0.05], [0, -0.24, 0.05], 0.009, 5) }) }, false).g
  ctx.world.ship.add(bell); s.later(() => { free(bell); bell.removeFromParent() })
  let nora: Person | null = null
  if (!n.log.has('bell')) {
    s.goal('Warne die Nachbarn mit der Glocke', BELL, [['', 'Neben den Türen hängt eine kleine Glocke.']])
    await s.act('Glocke läuten', BELL, 1.9)
    s.goal(null); n.note('bell')
    for (let i = 0; i < 5; i++) { sound.play('bell', { x: BELL.x, y: A + 1.6, z: BELL.z, volume: 0.6 }); await s.wait(0.4) }
    n.person('gentleman', { x: 48.6, y: A, z: 6.5 }, Math.PI, 'stand', 132); n.person('lady', { x: 49.4, y: A, z: 6 }, Math.PI, 'stand', 133)
    void ui.say('Ein Herr', 'Wir kommen! Gehen Sie vor.', 2.4)
  }
  nora = n.person('girl', NORA, 0, 'stand', 19); nora.attentive = true
  s.goal('Vor Kabine A 20 wartet ein Mädchen', NORA)
  await s.reach(NORA, 2.2)
  await s.say('Nora', 'Mein Bruder ist Matrose. Er rudert in Boot D und trägt einen roten Schal. Bringst du mich hin?', 4.4)
  await s.act('Nora begleiten', NORA, 2.6)
  n.clara = nora; nora.follow(true); n.note('nora')
  s.goal('Zur großen Treppe', GATE, [['Nora', 'Da vorn ist die Treppe.']])
  s.flicker = 0.8; sound.play('creak', { volume: 0.7 })
  await s.act('Hinauf zum Bootsdeck', GATE, 1.9)
}

export async function aufgang(n: Night, skipped: boolean): Promise<void> {
  const s = n.stage!, { ctx } = n, { sound, ui } = ctx
  await n.dark(true, skipped ? 0.1 : 0.4)
  if (!skipped) { s.dismiss(n.clara); n.clara = null }
  ctx.sea.speed = 0; n.dropIce(true); ctx.world.switch(null, ctx); people(ctx, null)
  n.crowdDeck(2); n.band()
  n.put({ ...s.spot('stair') }); n.withClara()
  await s.wait(0.3); await n.dark(false, 0.7)
  sound.music('hymn')
  void ui.say('Steward', 'Nur noch diese Treppe ist frei. Alle hinauf, Backbord!', 3)
  const carried = n.log.letter === 'carried'
  s.goal(carried ? 'Gib den Brief dem Steward an Deck' : 'Hinauf zum Bootsdeck', POST, [['Nora', 'Hörst du die Musik?'], ['Steward', 'Die Treppe hinauf und durch die Tür!']])
  if (!carried) { await s.reach(POST, 3); return }
  await s.act('Brief übergeben', POST, 2.1)
  n.log.letter = 'delivered'; n.note('delivery'); sound.play('paper')
  void ui.say('Steward', 'Er kommt in die Posttasche im Boot. Mehr kann ich nicht versprechen.', 3.4)
}

// ---- single scenes ------------------------------------------------------------------
async function close(n: Night, line: string) {
  const s = n.stage!, { ui, player } = n.ctx
  s.goal(null); await s.wait(1.6); player.freeze(true)
  ui.end([line], [{ label: 'Weitere Szenen', main: true, on: () => n.desk() }, { label: 'Menü', on: () => n.leave() }])
  await s.until(() => false)
}
export async function salon(n: Night): Promise<void> {
  const s = n.stage!, { ctx } = n, at = { x: 12.05, y: 15.2 + 0.69, z: -4.4 }
  s.setTime(55); ctx.sea.speed = 0
  const g = made(ctx, b => guestBook(b, at, Math.PI), false).g
  ctx.world.ship.add(g); s.later(() => { free(g); g.removeFromParent() })
  n.put({ x: 17.6, y: 15.2, z: -2.4, yaw: Math.PI + 0.3 }); await s.wait(0.3)
  void ctx.ui.say('', 'Fünf vor zwölf. Die meisten haben von dem Stoß nichts gemerkt.', 4)
  s.goal('Ordne im Gästebuch die drei Lesezeichen zu', at)
  while (!n.log.has('readers')) { await s.act('Gästebuch lesen', at, 2); await showBook(n); await s.wait(0.1) }
  await close(n, 'Drei Lesezeichen, drei Kinder.')
}
export async function lichter(n: Night): Promise<void> {
  const s = n.stage!, { ctx } = n
  s.setTime(98); ctx.sea.speed = 0; n.dropIce(true); n.crowdDeck(1)
  n.put({ x: 42, y: DECK.boat, z: -10, yaw: -1.1 })
  await s.until(() => !!n.kit)
  const k = n.kit!
  void ctx.ui.say('Offizier Boxhall', 'Dort drüben ist ein Licht. Sehen Sie es?', 3.4)
  s.goal('Suche mit dem Fernglas nach einem Dampfer', null)
  const drop = s.offer('Fernglas heben', ctx.player.pos, 99, () => k.glasses(), () => !k.busy)
  s.later(() => { drop(); k.rest() })
  await s.until(() => n.log.has('steamer')); await s.wait(5)
  k.rest(); drop(); s.goal('Gib ihm ein Zeichen mit der Lampe', null)
  const lamp = s.offer('Lampe nehmen', ctx.player.pos, 99, () => k.lampSignal(), () => !k.busy)
  s.later(lamp)
  await s.until(() => n.log.has('lamp')); lamp(); await s.wait(3.5)
  await close(n, 'Welches Schiff es war, ist bis heute umstritten.')
}
export async function ruder(n: Night): Promise<void> {
  const s = n.stage!, { ctx } = n
  await n.dark(true, 0.1)
  s.setTime(106); ctx.sea.speed = 0; n.dropIce(true); n.crowdDeck(1); n.put(SEVEN)
  const boat = n.makeBoat('7'), away = { v: 12 }
  if (ctx.q.tier > 0) n.person('sailor', { x: BOATS[6].x + 3, y: DECK.boat, z: 10.6 }, HP, 'stand', 78)
  sit(n, boat, away)
  let turn = 0, beat = 0
  s.frame(dt => { turn += dt / 2.7; away.v += dt * Math.min(2.2, 0.5 + away.v * 0.05) * (0.75 + 0.4 * Math.sin(turn * 6.283)); oars(boat, turn); const b = Math.floor(turn); if (b !== beat) { beat = b; ctx.sound.play('splash', { volume: 0.16 }) } })
  await s.wait(0.3); await n.dark(false, 1)
  void ctx.ui.say('Matrose', 'Mit mir zusammen. Zieh, wenn die Riemen eintauchen.', 3.4)
  s.goal('Rudere im Takt vom Schiff weg', null)
  n.oar(() => turn)
  await s.until(() => n.log.has('rowed') && away.v > 30)
  await close(n, 'Boot 7 legte mit weniger als der Hälfte seiner Plätze ab.')
}
