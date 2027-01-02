/** What is behind the 1,200 ordinary doors: cabins of every class and the working rooms, fitted out from the directory. */
import type { Builder } from '../core/kit.ts'
import type { Ctx } from '../core/world.ts'
import { type Room, roomDepth } from '../data/manifest.ts'
import { partitions } from '../data/parlours.ts'
import { cWalls } from '../data/cSuitePlan.ts'
import { bergere, bouquet, contact, hash, mul, palm, roundTable, sconce, tableLamp } from '../world/furniture.ts'
import { HEAD } from './mats.ts'
import * as P from './props.ts'

const PI = Math.PI, HP = PI / 2, DW = 0.94, DH = 2.06
interface Style { wall: string; tint: number; floor: string; ftint: number; sound: string; lamp: number; k: number }
const S: Record<string, Style> = {
  first: { wall: 'hall/first', tint: 0xffffff, floor: 'hall/carpet', ftint: 0xffffff, sound: 'carpet', lamp: 0xffd49c, k: 1.7 },
  second: { wall: 'hall/second', tint: 0xfff2e0, floor: 'hall/carpet', ftint: 0xb8cdb8, sound: 'carpet', lamp: 0xffd49c, k: 1.7 },
  third: { wall: 'hall/third', tint: 0xffffff, floor: 'hall/boards', ftint: 0xe8d8c0, sound: 'wood', lamp: 0xffcf92, k: 1.5 },
  tile: { wall: 'hall/tile', tint: 0xffffff, floor: 'hall/lino', ftint: 0xdfe6ea, sound: 'wood', lamp: 0xffe2b8, k: 1.7 },
  steel: { wall: 'hall/steel', tint: 0xf2ecdc, floor: 'hall/plate', ftint: 0xffffff, sound: 'iron', lamp: 0xffc07a, k: 1.5 },
}
const FABRIC = [0x7c3438, 0x35506a, 0x4c6348, 0x8a6a3a, 0x6a4666, 0xa05c48]
const DAY = { day: 0xcfe4f4, dusk: 0xf0a878, night: 0x0b1526 }

/** Floor, ceiling, walls. Door in the middle of z = 0. */
function shell(b: Builder, w: number, D: number, s: Style) {
  const h = w / 2
  b.use(s.floor, s.ftint).face([-h, 0.002, D], [w, 0, 0], [0, 0, -D], 1); b.pad(-h, h, -0.3, D, 0, s.sound)
  b.use('hall/ceiling').face([-h, HEAD, 0], [w, 0, 0], [0, 0, D], 1.2)
  b.use(s.wall, s.tint)
  b.face([h, 0, D], [-w, 0, 0], [0, HEAD, 0], 1); b.face([-h, 0, D], [0, 0, -D], [0, HEAD, 0], 1); b.face([h, 0, 0], [0, 0, D], [0, HEAD, 0], 1)
  const e = 0.07
  b.face([-h, 0, e], [h - DW / 2, 0, 0], [0, HEAD, 0], 1); b.face([DW / 2, 0, e], [h - DW / 2, 0, 0], [0, HEAD, 0], 1, false, DW / 2); b.face([-DW / 2, DH, e], [DW, 0, 0], [0, HEAD - DH, 0], 1, false, 0, DH)
  // Reveal of the doorway.
  b.use('furn/oak', 0x8a5638); b.face([-DW / 2, 0, e], [0, 0, -e - 0.02], [0, DH, 0], 2); b.face([DW / 2, 0, -0.02], [0, 0, e + 0.02], [0, DH, 0], 2); b.face([-DW / 2, DH, -0.02], [DW, 0, 0], [0, 0, e + 0.02], 2)
  b.solid(-h - 0.3, -h, 0, HEAD, 0, D); b.solid(h, h + 0.3, 0, HEAD, 0, D); b.solid(-h, h, 0, HEAD, D, D + 0.3); b.solid(-h, -DW / 2, 0, HEAD, -0.02, e); b.solid(DW / 2, h, 0, HEAD, -0.02, e)
}
/** Place a piece with its back against a wall: 'l' -x, 'r' +x, 'b' the far wall, 'f' beside the door. `t` runs along the wall. */
const against = (b: Builder, side: 'l' | 'r' | 'b' | 'f', t: number, w: number, D: number, fn: () => void) => {
  if (side === 'l') b.at(-w / 2 + 0.015, 0, t, fn, HP); else if (side === 'r') b.at(w / 2 - 0.015, 0, t, fn, -HP)
  else if (side === 'b') b.at(t, 0, D - 0.015, fn, PI); else b.at(t, 0, 0.085, fn)
}
const window_ = (b: Builder, c: Room, D: number, ctx: Ctx, x = 0) => {
  const outer = c.dir === c.side && c.deck <= 6 && c.deck !== 0
  if (!outer) return
  b.at(x, 0, D - 0.01, () => P.porthole(b, 1.62, DAY[ctx.sky.time]), PI)
  if (ctx.sky.time !== 'night') b.lamp(x, 1.62, D - 0.5, 0.5, DAY[ctx.sky.time], 3.5)
}

function cabin(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) {
  const fab = FABRIC[Math.floor(hash(seed) * 6)], single = w < 2.7 || hash(seed + 5) < 0.3, brass = hash(seed + 2) > 0.4, rich = c.deck <= 3
  shell(b, w, D, S.first); P.bulb(b, 0, HEAD, D / 2, 1.9)
  window_(b, c, D, ctx)
  against(b, 'l', D - 1.15, w, D, () => { P.bedstead(b, 0.95, brass, mul(fab, 1.25)); P.foldaway(b, ctx, mul(fab, 1.25)) })
  if (!single && w > 2.9) against(b, 'r', D - 1.1, w, D, () => P.sofa(b, 1.75, fab)); else against(b, 'r', D - 0.9, w, D, () => P.wardrobe(b, 0.9, 2, 0xa87a58))
  against(b, 'b', w > 2.9 ? 0.05 : 0.2, w, D, () => P.washstand(b, 0xa87a58, c.dir !== c.side))
  against(b, 'l', 1.05, w, D, () => b.at(0, 0, 0, () => P.wardrobe(b, 0.85, 2, 0xa87a58)))
  against(b, 'r', 1.5, w, D, () => {
    // Dressing table with glass and lamp.
    b.at(0, 0, 0.26, () => P.table(b, 0.9, 0.48, { top: 0xa87a58 }))
    b.use('furn/oak', 0xa87a58).box(-0.3, 0.3, 0.95, 1.6, 0, 0.03, { skip: 'z', cut: 2 }); b.use('hall/mirror').face([-0.25, 1, 0.035], [0.5, 0, 0], [0, 0.55, 0], 3)
    b.at(-0.3, 0, 0.26, () => tableLamp(b, 0.75, 0xffc890, 0.9))
    if (rich) b.at(0.28, 0, 0.26, () => bouquet(b, 0.76, [0xd98a94, 0xf0e2c8, 0xc04a58], 0.8, seed))
  })
  b.lamp(w / 2 - 0.4, 1.1, 1.3, 0.7, 0xffc080, 3)
  P.chair(b, w / 2 - 0.85, 1.55, 0, fab)
  if (hash(seed + 8) > 0.35) P.trunk(b, -w / 2 + 0.34, 0, 0.35 + 1.5, seed, HP)
  P.drape(b, -w / 2 + 0.05, -w / 2 + 0.4, 0.4, 2.2, D - 2.2, fab)
}
function berths(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number, cls: 2 | 3, tiers = 2) {
  const st = cls === 2 ? S.second : S.third, iron = cls === 3, blanket = iron ? [0x8c2f2c, 0x37506b, 0x5c6456][Math.floor(hash(seed) * 3)] : FABRIC[Math.floor(hash(seed) * 6)]
  shell(b, w, D, st); P.bulb(b, 0, HEAD, D / 2, st.k)
  window_(b, c, D, ctx)
  const o = { iron, blanket, curtain: iron ? undefined : mul(FABRIC[Math.floor(hash(seed + 1) * 6)], 1.1) }
  against(b, 'l', D - 1.05, w, D, () => P.bunks(b, 1.95, tiers, o))
  if (w > 2.35) against(b, 'r', D - 1.05, w, D, () => P.bunks(b, 1.95, tiers, o))
  if (iron && D > 4.3) against(b, 'l', 1.25, w, D, () => b.at(0, 0, 0, () => P.bunks(b, 1.6, tiers, o)))
  else if (!iron) against(b, 'l', 0.95, w, D, () => P.sofa(b, 1.35, blanket))
  against(b, 'b', 0, w, D, () => P.washstand(b, iron ? 0xc0a078 : 0x9a6a4c, c.dir !== c.side || c.deck > 6))
  P.trunk(b, w / 2 - 0.36, 0, 1.5, seed + 3, HP)
  b.use('furn/oak', 0xa87850); against(b, 'r', 0.95, w, D, () => { b.use('furn/oak', 0xa87850).box(-0.4, 0.4, 1.6, 1.68, 0, 0.03, { skip: 'z', cut: 2 }); b.use('brass'); for (const x of [-0.3, -0.1, 0.1, 0.3]) b.rod([x, 1.63, 0.02], [x, 1.68, 0.1], 0.008, 4); b.use('matte', [0x3b4048, 0x5a4636][seed % 2]).box(-0.38, -0.05, 0.85, 1.64, 0.03, 0.13, { cut: 1 }) })
}
function wash(b: Builder, c: Room, _: Ctx, w: number, D: number, seed: number) {
  shell(b, w, D, S.tile); P.bulb(b, 0, HEAD, D / 2, 1.9, 0xffe0b4)
  const wc = /oilette/.test(c.title), tub = /ad/.test(c.title) && !/aschraum/.test(c.title)
  if (wc) for (let z = 1.1; z < D - 0.3; z += 1) for (const s of ['l', 'r'] as const) {
    if (s === 'r' && w < 2.6) { against(b, s, z, w, D, () => P.washstand(b, 0xdcd6c8)); continue }
    against(b, s, z, w, D, () => { P.closet(b); b.use('furn/oak', 0xb08a60).box(0.46, 0.49, 0.15, 1.95, 0, 0.85, { skip: 'z', cut: 1.2 }) })
  } else if (tub) { against(b, 'l', D - 1.3, w, D, () => P.bath(b)); if (w > 2.8 || hash(seed) > 0.5) against(b, 'r', D - 1.3, w, D, () => P.closet(b)); against(b, 'r', 1.3, w, D, () => P.washstand(b, 0xdcd6c8)); b.at(0, 0, 0, () => P.bench(b, 0.01)) }
  else for (let z = 0.9; z < D - 0.3; z += 0.75) { against(b, 'l', z, w, D, () => P.washstand(b, 0xdcd6c8)); if (w > 2.4) against(b, 'r', z, w, D, () => P.washstand(b, 0xdcd6c8)) }
  b.use('brass', 0xeab898).tube([[-w / 2 + 0.08, HEAD - 0.12, 0.2], [-w / 2 + 0.08, HEAD - 0.12, D - 0.1]], 0.03, 6)
}
function mess(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) {
  const crew = c.deck > 3 || /Seemann|Heizer/.test(c.title), smoke = /Rauch|Gemein/.test(c.title)
  shell(b, w, D, crew && !smoke ? S.third : S.second); P.bulb(b, 0, HEAD, D * 0.3, 1.3); P.bulb(b, 0, HEAD, D * 0.75, 1.3); window_(b, c, D, ctx)
  b.at(0, 0, D * 0.6, () => P.table(b, Math.min(1, w - 1.7), D * 0.55, { cloth: !crew && !smoke, top: crew ? 0xc9a478 : 0xa06f4c }))
  for (const s of [-1, 1]) if (crew) b.at(s * (Math.min(1, w - 1.7) / 2 + 0.28), 0, D * 0.6, () => P.bench(b, D * 0.52), HP); else for (let i = 0; i < 4; i++) P.chair(b, s * (Math.min(1, w - 1.7) / 2 + 0.3), D * 0.38 + i * 0.58, s > 0 ? PI : 0, FABRIC[seed % 6])
  const s = b.q.tier ? 12 : 7
  for (let i = 0; i < 6; i++) b.use('gloss', 0xf3f0e6).at((i % 2 ? 1 : -1) * 0.26, 0.755, D * 0.42 + (i >> 1) * 0.55, () => b.lathe([[0.06, 0], [0.11, 0.015], [0.1, 0.018], [0.001, 0.008]], s))
  against(b, 'f', -w / 4 - 0.25, w, D, () => P.counter(b, Math.max(0.5, w / 2 - 0.65), { d: 0.4 }))
  if (smoke) against(b, 'b', 0, w, D, () => b.at(0, 0, 0, () => P.sofa(b, Math.min(1.7, w - 0.4), 0x5a3a2c)))
}
function office(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) {
  shell(b, w, D, S.second); P.bulb(b, 0, HEAD, D / 2, 1.9); window_(b, c, D, ctx)
  const barber = c.kind === 'barber'
  if (/Treppenhaus|Eingang|empfang/.test(c.title)) { against(b, 'l', D / 2, w, D, () => P.sofa(b, 1.8, FABRIC[seed % 6])); b.at(w / 2 - 0.5, 0, D - 0.6, () => palm(b, 1.3, seed)); b.at(0, 0, D * 0.62, () => roundTable(b, 0.36, 0.7)); return }
  against(b, 'l', D / 2, w, D, () => P.counter(b, D - 1.6, { body: 0x9a6a4c, top: barber ? 'furn/marble' : 'furn/oak', ttint: barber ? 0xffffff : 0xb07c54 }))
  if (barber) { against(b, 'l', D / 2, w, D, () => { for (const x of [-0.7, 0.7]) { b.use('furn/oak', 0x8a5638).box(x - 0.45, x + 0.45, 1.05, 2.05, 0, 0.03, { skip: 'z', cut: 2 }); b.use('hall/mirror').face([x - 0.4, 1.1, 0.034], [0.8, 0, 0], [0, 0.9, 0], 3) } }); for (const z of [D / 2 - 0.7, D / 2 + 0.7]) { b.at(0.15, 0, z, () => { bergere(b, 0.5, 0x7c3438); b.solid(-0.35, 0.35, 0, 1, -0.35, 0.35) }, PI) } against(b, 'r', D / 2, w, D, () => P.shelves(b, D - 1.2, { d: 0.25, fill: P.FILL.bottles(b, 0x9a7040) })); return }
  against(b, 'r', D / 2, w, D, () => P.shelves(b, D - 1.2, { d: 0.32, rows: 6, fill: P.FILL.books(b) }))
  P.chair(b, -w / 2 + 1, D / 2, PI, 0x3c4a3c)
  b.at(-w / 2 + 0.35, 0, D / 2 + 0.6, () => tableLamp(b, 0.9, 0x9ac890, 1)); b.lamp(-w / 2 + 0.5, 1.3, D / 2 + 0.6, 0.7, 0xffd090, 3)
  b.use('hall/linen', 0xf0e6cc); for (let i = 0; i < 4; i++) b.at(-w / 2 + 0.34, 0.902 + i * 0.002, D / 2 - 0.6 + i * 0.3, () => b.face([-0.1, 0, 0.15], [0.2, 0, 0], [0, 0, -0.3], 1), hash(i + seed) - 0.5)
}
function pantry(b: Builder, c: Room, _: Ctx, w: number, D: number, seed: number) {
  const hot = /üche|Back|Suppe|Spül/.test(c.title) && !/Spül/.test(c.title), wine = /Wein|Bar|Getränk|Büfett/.test(c.title)
  shell(b, w, D, S.tile); P.bulb(b, 0, HEAD, D / 2, 1.9, 0xffe0b4)
  if (hot) against(b, 'l', D * 0.6, w, D, () => P.range(b, D * 0.6)); else against(b, 'l', D / 2, w, D, () => P.counter(b, D - 1, { top: 'furn/marble', ttint: 0xffffff }))
  against(b, 'r', D / 2, w, D, () => P.shelves(b, D - 0.8, { d: 0.36, fill: wine ? P.FILL.bottles(b) : P.FILL.crock(b) }))
  if (hot && w > 2.8) { b.use('steel').rod([-w / 2 + 0.5, 2.05, D * 0.3], [-w / 2 + 0.5, 2.05, D * 0.9], 0.015, 5); for (let i = 0; i < 6; i++) b.use('brass', 0xf0b898).at(-w / 2 + 0.5, 1.72, D * 0.35 + i * 0.4, () => b.lathe([[0.001, 0], [0.1, 0.01], [0.13 - 0.008 * i, 0.14], [0.12 - 0.008 * i, 0.14], [0.09, 0.02]], b.q.tier ? 14 : 7)) }
  void seed
}
function store(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) {
  const k = c.kind, t = c.title, linen = k === 'linen' || k === 'pressing' || k === 'duty-linen'
  shell(b, w, D, linen ? S.third : c.deck >= 7 ? S.steel : S.third); P.bulb(b, 0, HEAD, D / 2, 1.6)
  void ctx
  if (linen) { for (const s of ['l', 'r'] as const) against(b, s, D / 2 + 0.2, w, D, () => P.shelves(b, D - 0.9, { h: 2.2, rows: 6, fill: P.FILL.linen(b) })); if (k === 'pressing' || /ürtel/.test(t)) b.at(0, 0, D - 0.9, () => P.table(b, 0.7, 1.1, { cloth: true })); return }
  if (k === 'deckchairs') { for (let i = 0; i < 9; i++) b.at(-w / 2 + 0.5, 0, 0.9 + i * 0.38, () => { b.use('furn/oak', 0xb58a5c); for (const z of [-0.25, 0.25]) b.box(-0.02, 1.4, 0, 0.05, z - 0.02, z + 0.02, { cut: 2 }); for (let j = 0; j < 8; j++) b.box(0.1 + j * 0.16, 0.2 + j * 0.16, 0.05, 0.065, -0.27, 0.27, { skip: 'y', cut: 2 }) }, 0, 0, 1.1); b.solid(-w / 2, w / 2 - 1, 0, 1.5, 0.8, D); return }
  if (/ost/.test(t) && !/Kost/.test(t)) { for (let i = 0; i < 26; i++) P.sack(b, -w / 2 + 0.35 + (i % 4) * (w - 0.7) / 3.2 * (i % 4 === 3 ? 1 : 1), i > 14 ? 0.5 : 0, D - 0.35 - Math.floor((i % 15) / 4) * 0.5, i + seed, 0xc4b48e); b.solid(-w / 2, w / 2, 0, 1.1, D - 2.1, D); return }
  if (/ehl|artoffel/.test(t)) { for (let i = 0; i < 22; i++) P.sack(b, (i % 2 ? 1 : -1) * (w / 2 - 0.35), i > 13 ? 0.52 : 0, 0.8 + ((i >> 1) % 7) * 0.53, i + seed, /ehl/.test(t) ? 0xe2dac4 : 0xa08458); b.solid(-w / 2, -w / 2 + 0.6, 0, 1, 0.5, D); b.solid(w / 2 - 0.6, w / 2, 0, 1, 0.5, D); return }
  if (/epäck|trunks|ffer/.test(t + k)) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { let y = 0; for (let j = 0; j < 2 + (hash(i + seed) > 0.5 ? 1 : 0); j++) y += P.trunk(b, s * (w / 2 - 0.34), y, 0.95 + i * 1.08, i * 7 + j + seed + s, HP) } return }
  if (/ein|hampagner|ineral|etränk/.test(t) && !/tein|ein-/.test(t) || k === 'champagne' || k === 'soda') { for (const s of ['l', 'r'] as const) against(b, s, D / 2 + 0.2, w, D, () => P.shelves(b, D - 0.9, { h: 2.1, rows: 7, fill: P.FILL.bottles(b, k === 'soda' ? 0x8fb0a8 : 0x2c4a2e) })); for (let i = 0; i < 2; i++) P.barrel(b, 0, 0, D - 0.5 - i * 0.7, 0.9); return }
  if (/abel|auwerk|eschirr/.test(t)) { for (let i = 0; i < 5; i++) { const x = (i % 2 ? 1 : -1) * (w / 2 - 0.6), z = 1 + i * 0.8; b.use('matte', 0xb39a6c); for (let j = 0; j < 5; j++) b.at(x, 0.05 + j * 0.085, z, () => b.tube(Array.from({ length: 16 }, (_, a) => [Math.cos(a * 0.3927) * 0.4, 0, Math.sin(a * 0.3927) * 0.4] as const), 0.045, b.q.tier ? 7 : 4, true)); b.solid(x - 0.42, x + 0.42, 0, 0.5, z - 0.42, z + 0.42) } return }
  against(b, 'l', D / 2 + 0.2, w, D, () => P.shelves(b, D - 0.9, { fill: /rocken|onserven|ebens/.test(t) || k === 'pantry' ? P.FILL.tins(b) : P.FILL.mixed(b) }))
  for (let i = 0; i < 4; i++) { const h = P.crate(b, w / 2 - 0.45, 0, 0.9 + i * 0.95, 0.75, seed + i); if (hash(seed + i * 3) > 0.45) P.crate(b, w / 2 - 0.45, h, 0.9 + i * 0.95, 0.6, seed + i + 20) }
}
function cold(b: Builder, c: Room, _: Ctx, w: number, D: number, seed: number) {
  shell(b, w, D, S.tile); P.bulb(b, 0, HEAD, D / 2, 1.5, 0xe8f0ff)
  const meat = /leisch|ammel|eflügel|Wild/.test(c.title), fish = /isch/.test(c.title) && !meat
  b.use('paint', 0xd8e4ea); for (let i = 0; i < 6; i++) b.rod([-w / 2 + 0.1, HEAD - 0.12, 0.4 + i * 0.75], [w / 2 - 0.1, HEAD - 0.12, 0.4 + i * 0.75], 0.035, 6)
  if (meat) { b.use('steel'); for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) b.rod([x, 2.25, 0.3], [x, 2.25, D - 0.1], 0.02, 5); for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (w / 2 - 0.5); b.use('matte', mul(0xa84a40, 0.85 + 0.3 * hash(i))).at(x, 1, 0.8 + (i >> 1) * 0.6, () => b.lathe([[0.001, 0], [0.13, 0.12], [0.2, 0.5], [0.15, 0.85], [0.06, 1.15], [0.03, 1.25]], b.q.tier ? 11 : 6, 1, 0.65)) } b.solid(-w / 2, -w / 2 + 0.75, 0, 2, 0.5, D); b.solid(w / 2 - 0.75, w / 2, 0, 2, 0.5, D); return }
  const HUE = c.kind === 'florist' ? [0xc04a58, 0xf0e2c8, 0xd98a94, 0xe8c050] : c.kind === 'greens' ? [0x5d8a3c, 0xc86a30, 0x8aa850, 0xb04030] : [0xe8dfb8, 0xe0c060, 0xf0ead8]
  if (c.kind === 'florist') for (let i = 0; i < 10; i++) b.at((i % 2 ? 1 : -1) * (w / 2 - 0.35), 0, 0.8 + (i >> 1) * 0.75, () => { b.use('steel').lathe([[0.12, 0], [0.16, 0.4], [0.14, 0.4]], 10); bouquet(b, 0.35, HUE, 2, i + seed, true) })
  else for (const s of ['l', 'r'] as const) against(b, s, D / 2 + 0.2, w, D, () => P.shelves(b, D - 0.9, { d: 0.5, rows: 4, tint: 0xd8cbb0, fill: (x, y, W, i) => { const m = Math.floor(W / 0.2), q = b.q.tier ? 9 : 5; for (let j = 0; j < m; j++) { const X = x - W / 2 + ((j + 0.5) * W) / m; if (/ilch/.test(c.title) && i % 2) b.use('steel').at(X, y, 0.25, () => b.lathe([[0.07, 0], [0.075, 0.25], [0.04, 0.32], [0.05, 0.38], [0.001, 0.38]], q)); else b.use(fish ? 'gloss' : 'matte', fish ? 0x9fb0b8 : HUE[(i + j) % HUE.length]).at(X, y + 0.08, 0.25, () => b.ball(0, 0, 0, 0.09, q), 0, 0, 0, fish ? [0.7, 0.5, 2] : [1, 0.85, 1.6]) } } }))
}
function works(b: Builder, c: Room, _: Ctx, w: number, D: number, seed: number) {
  shell(b, w, D, S.steel); P.bulb(b, 0, HEAD, D / 2, 1.7)
  const shaft = /Wellen/.test(c.title)
  if (shaft) { b.use('steel').at(-w / 2 + 0.2, 0.75, D * 0.62, () => b.cyl(0, 0, 0, 0.27, 0.27, w - 0.4, b.q.tier ? 22 : 10), 0, 0, -HP); b.use('iron'); for (const x of [-w / 4, w / 4]) b.block(x, 0, D * 0.62, 0.45, 0.95, 0.8, { cut: 1 }); b.solid(-w / 2, w / 2, 0, 1.1, D * 0.62 - 0.4, D * 0.62 + 0.4); return }
  if (c.kind === 'electric') { against(b, 'l', D / 2, w, D, () => { b.use('furn/marble', 0xdadada).box(-D / 2 + 0.6, D / 2 - 0.4, 0.5, 2.1, 0.02, 0.07, { skip: 'z', cut: 1 }); const q = b.q.tier ? 14 : 8; for (let i = 0; i < 8; i++) b.at(-D / 2 + 0.95 + (i % 4) * 0.9, i < 4 ? 1.75 : 1.2, 0.07, () => { b.use('brass').lathe([[0.12, 0], [0.12, 0.04], [0.1, 0.05]], q); b.use('gloss', 0xf4f0e0).disc(0, 0.045, 0, 0.1, q); b.use('iron').rod([0, 0.05, 0], [0.05, 0.05, 0.05], 0.005, 3) }, 0, HP); for (let i = 0; i < 6; i++) { b.use('brass', 0xf0b898).box(-D / 2 + 0.85 + i * 0.6, -D / 2 + 0.9 + i * 0.6, 0.65, 0.95, 0.07, 0.1, { cut: 2 }) } b.solid(-D / 2, D / 2, 0, 2, 0, 0.12) }); if (/kumulator/.test(c.title)) { against(b, 'r', D / 2, w, D, () => P.shelves(b, D - 1, { rows: 4, fill: (x, y, W) => { b.use('glass', 0xbfe0d8); for (let i = 0; i < 3; i++) b.box(x - W / 2 + i * 0.28, x - W / 2 + i * 0.28 + 0.22, y, y + 0.34, 0.06, 0.34, { cut: 1 }) } })); return } b.at(w / 2 - 0.75, 0, D * 0.62, () => P.machine(b, 0.1 + seed), HP); return }
  b.at(w / 2 - 0.7, 0, D * 0.36, () => P.machine(b, seed), HP); b.at(w / 2 - 0.7, 0, D * 0.78, () => P.machine(b, seed + 5), HP)
  against(b, 'l', D / 2 + 0.2, w, D, () => { P.counter(b, D - 1.2, { body: 0x6b6a60, d: 0.5 }); b.use('furn/oak', 0x8a6a48).box(-1.4, 1.4, 1.2, 1.9, 0, 0.02, { skip: 'z', cut: 1 }); b.use('steel'); for (let i = 0; i < 9; i++) { const x = -1.2 + i * 0.3, l = 0.2 + 0.3 * hash(i + seed); b.rod([x, 1.8, 0.04], [x, 1.8 - l, 0.04], 0.014, 5); b.block(x, 1.8 - l - 0.06, 0.045, 0.07, 0.08, 0.03, { cut: 2 }) } })
}
function bunker(b: Builder, _c: Room, _: Ctx, w: number, D: number, seed: number) { shell(b, w, D, S.steel); P.bulb(b, 0, HEAD, 0.9, 1.3); b.at(0, 0, D - 0.02, () => P.coal(b, w - 0.04, D * 0.75, 1.9, seed), PI); b.use('iron', 0x9a9a9a).at(w / 2 - 0.35, 0, 1, () => { b.rod([0, 0.5, 0], [0, 1.5, 0.1], 0.018, 5); b.box(-0.13, 0.13, 0.02, 0.45, -0.03, 0.0, { cut: 2 }) }, 0.5, -0.1) }
function tanks(b: Builder, _c: Room, _: Ctx, w: number, D: number) { shell(b, w, D, S.steel); P.bulb(b, 0, HEAD, 1, 1.7); b.use('hall/steel', 0xd8dcd8).box(-w / 2 + 0.15, w / 2 - 0.15, 0.12, 2.1, 1.7, D - 0.15, { skip: 'y', cut: 1, solid: true }); b.use('brass').at(0, 1.1, 1.69, () => { b.lathe([[0.11, 0], [0.13, 0.02], [0.11, 0.04]], 12); b.rod([0, 0, 0], [0, 0.1, 0], 0.02, 5) }, 0, -HP); b.use('brass', 0xeab898).tube([[-w / 4, 0.3, 1.7], [-w / 4, 0.3, 1.35], [-w / 4, HEAD, 1.35]], 0.05, 8) }
function hospital(b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) {
  shell(b, w, D, { ...S.tile, floor: 'hall/lino' }); P.bulb(b, 0, HEAD, D / 2, 2, 0xffe6c4); window_(b, c, D, ctx)
  if (/potheke|ehandlung/.test(c.title)) { against(b, 'l', D / 2, w, D, () => P.shelves(b, D - 1, { d: 0.28, rows: 6, tint: 0xe8e4d8, fill: P.FILL.bottles(b, 0x7a5230) })); against(b, 'r', D / 2, w, D, () => P.counter(b, D - 1.2, { top: 'furn/marble', ttint: 0xffffff })); return }
  for (const s of ['l', 'r'] as const) against(b, s, D - 1.15, w, D, () => P.bunks(b, 1.95, 1, { iron: true, blanket: 0xdfe6ea }))
  against(b, 'b', 0, w, D, () => P.washstand(b, 0xe8e4d8)); void seed
}
const KIND: Record<string, (b: Builder, c: Room, ctx: Ctx, w: number, D: number, seed: number) => void> = {
  class1: cabin, suite: cabin, officers: cabin, headstaff: cabin, 'duty-club': mess, engineers: mess,
  class2: (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 2), class3: (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 3), crew: (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 3),
  stewardess: (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 2), 'duty-steward': (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 3), 'duty-waiter': (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 3), 'duty-kitchen': (b, c, x, w, D, s) => berths(b, c, x, w, D, s, 3),
  wash, mess, crewmess: pantry, servants: mess, office, barber: office,
  pantry: (b, c, x, w, D, s) => (c.deck >= 7 ? store : pantry)(b, c, x, w, D, s), galley: pantry, 'duty-tea': pantry, 'duty-drinks': pantry, 'duty-still': pantry, 'duty-peeler': pantry,
  linen: store, pressing: store, 'duty-linen': store, cargo: store, 'duty-trunks': store, deckchairs: store, champagne: store, soda: store, 'duty-larder': store, 'duty-tools': store, 'duty-hoist': store,
  cold, mutton: cold, greens: cold, florist: cold, restaurantstores: cold, coal: bunker, 'duty-coalbin': bunker, tank: tanks, brine: tanks, electric: works, work: works, 'duty-fan': works, compressors: works, evaporators: works, hospital,
}
export function interior(b: Builder, c: Room, ctx: Ctx) {
  const seed = (c.deck * 131 + Math.round(c.x * 7) + (c.side + 1) * 17 + (c.dir + 1) * 5) >>> 0, D = c.depth ?? roomDepth
  const kind = /rivatbad|Toilette/.test(c.title) ? 'wash' : c.kind
  ;(KIND[kind] ?? store)(b, c, ctx, c.w - 0.06, D, seed)
}

/** The four parlour suites: every room between real partitions, all open to each other. */
export function suite(b: Builder, c: Room, ctx: Ctx) {
  const s = c.side, B = c.deck === 2, strips = B ? partitions() : cWalls, z0 = B ? 3.86 : 7.2, z1 = 13.97, x0 = 7.76, x1 = 23
  const pal = B ? (s < 0 ? 0xf6ecd8 : 0xffffff) : s < 0 ? 0xf0dcc0 : 0xffffff
  const wall = B || s > 0 ? 'hall/first' : 'hall/second'
  b.use('hall/carpet', s < 0 ? 0xc8d4ff : 0xffffff).face([x0, 0.002, s > 0 ? z1 : -z0], [x1 - x0, 0, 0], [0, 0, z0 - z1], 1)
  b.use('hall/ceiling').face([x0, HEAD, s > 0 ? z0 : -z1], [x1 - x0, 0, 0], [0, 0, z1 - z0], 1.2)
  b.floor(x0, x1, s > 0 ? z0 - 0.35 : -z1, s > 0 ? z1 : -z0 + 0.35, 0, 0, 'x', 'carpet')
  // Both faces of every partition; doors are the gaps between the strips.
  for (const [a, za, e, ze] of strips as readonly (readonly number[])[]) {
    const p = a === e, t = 0.05
    if (p) { const lo = Math.min(s * za, s * ze), hi = Math.max(s * za, s * ze); b.use(wall, pal); b.face([a + t, 0, hi], [0, 0, lo - hi], [0, HEAD, 0], 1); b.face([a - t, 0, lo], [0, 0, hi - lo], [0, HEAD, 0], 1); b.use('furn/oak', 0x8a5638); b.face([a - t, 0, hi], [2 * t, 0, 0], [0, HEAD, 0], 3); b.face([a + t, 0, lo], [-2 * t, 0, 0], [0, HEAD, 0], 3) }
    else if (Math.abs(za - z0) > 0.05) { const z = s * za; b.use(wall, pal); b.face([a, 0, z + t], [e - a, 0, 0], [0, HEAD, 0], 1); b.face([e, 0, z - t], [a - e, 0, 0], [0, HEAD, 0], 1); b.use('furn/oak', 0x8a5638); b.face([a - 0, 0, z - t], [0, 0, 2 * t], [0, HEAD, 0], 3); b.face([e, 0, z + t], [0, 0, -2 * t], [0, HEAD, 0], 3) }
    if (Math.abs(za - z0) > 0.05 || p) b.wall(a, s * za, e, s * ze, 0, HEAD)
  }
  // The inner face of the passage wall, left open at the doors.
  b.use(wall, pal)
  const at = [20.91, 16.9, 9.68]
  let x = x0
  for (const d of [...at].sort((a, c) => a - c)) { const l = d - DW / 2; seg(x, l, 0); seg(l, l + DW, DH); x = l + DW }
  seg(x, x1, 0)
  function seg(a: number, e: number, lo: number) { const z = s * (z0 + 0.06); if (s > 0) b.face([a, lo, z], [e - a, 0, 0], [0, HEAD - lo, 0], 1, false, a, lo); else b.face([e, lo, z], [a - e, 0, 0], [0, HEAD - lo, 0], 1, false, -e, lo) }
  // Ship's side.
  if (s > 0) b.face([x1, 0, z1], [x0 - x1, 0, 0], [0, HEAD, 0], 1); else b.face([x0, 0, -z1], [x1 - x0, 0, 0], [0, HEAD, 0], 1)
  for (const X of [x0, x1]) { const f = X === x0 ? 1 : -1, lo = s > 0 ? z0 : -z1; if (f > 0) b.face([X, 0, lo + z1 - z0], [0, 0, z0 - z1], [0, HEAD, 0], 1); else b.face([X, 0, lo], [0, 0, z1 - z0], [0, HEAD, 0], 1); b.wall(X, s * z0, X, s * z1, 0, HEAD) }
  b.wall(x0, s * z1, x1, s * z1, 0, HEAD)
  const day = DAY[ctx.sky.time], rot = s > 0 ? 0 : PI
  /** Local frame: z from the passage outwards, x mirrored to port. */
  const put = (X: number, Z: number, fn: () => void, yaw = 0) => b.at(X, 0, s * Z, fn, rot + yaw)
  const light = (X: number, Z: number, k = 1.5) => P.bulb(b, X, HEAD, s * Z, k)
  const fab = s > 0 ? 0x8a3038 : 0x3a5a78, zc = B ? 6.6 : 10.6, far = B ? 9.4 : 13.97
  // Salon.
  light(20.9, zc, 2.1)
  put(20.9, zc + 0.2, () => { roundTable(b, 0.5, 0.74); bouquet(b, 0.75, [0xd98a94, 0xf0e2c8, 0xc04a58, 0xffffff], 1.3, 3, true); b.solid(-0.4, 0.4, 0, 0.7, -0.4, 0.4) })
  for (const a of [0.6, 2.4, 4.2]) b.at(20.9 + Math.cos(a) * 1.05, 0, s * (zc + 0.2) + Math.sin(a) * 1.05, () => { bergere(b, 0.55, fab); b.solid(-0.3, 0.3, 0, 0.9, -0.3, 0.3) }, -a + PI)
  put(22.7, zc + 0.6, () => b.at(0, 0, 0, () => P.sofa(b, 1.8, fab), 0), s > 0 ? -HP : HP)
  // Fireplace on the far wall with clock and glass.
  put(B ? 19.7 : 20.9, far - 0.06, () => {
    b.use('furn/marble').box(-0.75, 0.75, 0, 1.1, 0, 0.22, { skip: 'yz', cut: 0.8 }); b.box(-0.85, 0.85, 1.1, 1.16, 0, 0.3, { skip: 'z', cut: 1 }); b.use('iron').box(-0.42, 0.42, 0.02, 0.72, 0.2, 0.225, { skip: 'z', cut: 1 })
    b.use('lamp', 0xff7a30); for (let i = 0; i < 7; i++) b.ball(-0.24 + i * 0.08, 0.16 + 0.05 * hash(i), 0.24, 0.045, 6)
    b.use('furn/gilt').box(-0.62, 0.62, 1.3, 2.3, 0, 0.04, { skip: 'z', cut: 1 }); b.use('hall/mirror').face([-0.55, 1.37, 0.044], [1.1, 0, 0], [0, 0.86, 0], 3)
    b.use('furn/gilt').block(0, 1.16, 0.14, 0.2, 0.26, 0.12, { cut: 1 }); b.use('gloss', 0xf6f2e6).at(0, 1.31, 0.202, () => b.disc(0, 0, 0, 0.07, 14), 0, HP); b.solid(-0.8, 0.8, 0, 1.1, 0, 0.26); b.lamp(0, 0.5, 0.7, 0.8, 0xff8a40, 3)
  }, PI)
  put(19.15, zc - 1.1, () => { P.table(b, 1, 0.55, { top: 0xa87a58 }); tableLamp(b, 0.75, 0xffc890) }, HP)
  for (const X of [19.0, 22.8]) { b.at(X, 1.75, s * (zc + 1.7), () => sconce(b, 0xffc890), X < 20 ? HP : -HP); b.lamp(X + (X < 20 ? 0.3 : -0.3), 1.9, s * (zc + 1.7), 0.6, 0xffc080, 3) }
  put(22.5, far - 0.5, () => palm(b, 1.3, 3))
  // Two bedrooms.
  for (const [X, w, k] of [[16.9, 3.8, 0], [9.68, 3.8, 1]] as const) {
    light(X, zc, 1.9)
    b.at(X - w / 2 + 0.06, 0, s * (zc + (B ? 0.9 : 1.4)), () => P.bedstead(b, 1.1, k === 0, mul(fab, 1.3)), HP); if (!B) b.at(X + w / 2 - 0.06, 0, s * (zc + 1.4), () => P.bedstead(b, 1.1, k === 0, mul(fab, 1.3)), -HP)
    put(X + 0.3, far - 0.06, () => P.washstand(b, 0xa87a58), PI); put(X - w / 2 + 0.08, B ? 4.75 : 8.2, () => b.at(0, 0, 0, () => P.wardrobe(b, 0.9, 2, 0xa87a58), 0), s > 0 ? HP : -HP)
    P.chair(b, X + 0.9, s * (zc - 0.4), 2, fab)
  }
  // Bath, closet and dressing rooms between them.
  light(13.2, B ? 8.2 : 12.3, 1.6); light(13.2, B ? 6.35 : 10.1, 0.9)
  put(12.75, far - 0.06, () => P.bath(b), PI); put(14.9, B ? 8.1 : 12.4, () => b.at(0, 0, 0, () => P.washstand(b, 0xe8e4d8), 0), s > 0 ? -HP : HP)
  if (B) put(13.3, 3.95, () => P.closet(b)); else put(14.4, far - 0.06, () => P.closet(b), PI)
  for (const X of [12.1, 14.3]) put(X, B ? 3.95 : 7.3, () => P.wardrobe(b, 0.8, 2, 0xe6dcc8))
  light(13.3, B ? 4.8 : 8.3, 1)
  // Private promenade on B deck.
  if (B) {
    b.use('hall/boards', 0xf0dcc0).face([x0, 0.004, s > 0 ? z1 : -9.4], [x1 - x0, 0, 0], [0, 0, 9.4 - z1], 1)
    for (let i = 0; i < 8; i++) { const X = 8.8 + i * 1.85; b.at(X, 0, s * (z1 - 0.02), () => { b.use('lit', day).face([-0.62, 0.95, 0], [1.24, 0, 0], [0, 1.15, 0], 2); b.use('furn/oak', 0x8a5638).box(-0.7, 0.7, 0.87, 0.95, 0, 0.06, { skip: 'z', cut: 2 }); b.box(-0.7, 0.7, 2.1, 2.18, 0, 0.06, { skip: 'z', cut: 2 }); for (const k of [-0.66, 0, 0.66]) b.box(k - 0.03, k + 0.03, 0.95, 2.1, 0, 0.05, { skip: 'yYz', cut: 2 }) }, s > 0 ? PI : 0); if (i % 2 === 0) { light(X + 0.9, 11.7, 1); if (ctx.sky.time !== 'night') b.lamp(X, 1.5, s * 13.3, 0.9, day, 5) } }
    for (const [X, k] of [[10.5, 0], [13.5, 1], [16.5, 2]] as const) put(X, 10.3, () => { b.use('furn/oak', 0xc9a06c); b.box(-0.3, 0.3, 0.28, 0.33, -0.1, 1.2, { cut: 1 }); b.at(0, 0.3, -0.1, () => b.box(-0.3, 0.3, 0, 0.75, -0.04, 0, { cut: 1 }), 0, -0.5); b.use('furn/damask', FABRIC[k + 1]).box(-0.26, 0.26, 0.33, 0.4, 0, 1.15, { skip: 'y', cut: 1 }); b.solid(-0.3, 0.3, 0, 0.5, -0.4, 1.2); contact(b, 0, 0.5, 0.4, 0.85, 0.8) })
    for (const X of [8.4, 19]) put(X, 10, () => palm(b, 1.5, X))
  }
}
