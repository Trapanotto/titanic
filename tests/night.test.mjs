/** Logic of "Die letzte Nacht": logbook, saves, flooding, signals, stars, pictures. */
import { test } from 'node:test'
import assert from 'node:assert/strict'

const kept = new Map()
globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)), removeItem: k => void kept.delete(k) }
const { Log, TASKS, LAUNCH, DURATIONS, time, span, pace, store, exportAll, importAll, finished } = await import('../src/play/night/log.ts')
const { attitude, height, wet, reached, PLACES } = await import('../src/play/night/flood.ts')
const { LampSignal, distress } = await import('../src/play/night/morse.ts')
const { Wire, alphabet } = await import('../src/play/night/wire.ts')
const { bridgeReply } = await import('../src/play/night/mirror.ts')
const { aim } = await import('../src/play/night/stars.ts')
const { anaglyph } = await import('../src/play/night/photo.ts')
const { direction } = await import('../src/play/night/voice.ts')

const night = () => {
  const l = new Log()
  l.mark('tee'); l.add('start'); l.at = 105; l.mark('sieben'); l.add('loading'); l.boat = 'seven'; l.add('seven'); l.at = 110; l.mark('wache')
  return l
}

test('clock, spans and the pace of every duration', () => {
  assert.equal(time(38), '23:38'); assert.equal(time(60), '0:00'); assert.equal(time(185), '2:05')
  assert.equal(span(14), '14:00'); assert.equal(span(-1), '0:00')
  for (const d of DURATIONS) assert.ok(Math.abs(pace(d) * 60 * d - 160) < 1e-9)
})
test('a memory counts once', () => {
  const l = new Log(); assert.equal(l.add('ice'), true); assert.equal(l.add('ice'), false); assert.equal(l.journal.length, 1)
  for (const [k] of TASKS) l.add(k)
  assert.equal(l.tasks, 7)
})
test('a save comes back the same and apart from the original', () => {
  const l = night(), s = JSON.parse(JSON.stringify(l.save())), r = Log.read(s)
  assert.deepEqual(r.save(), l.save()); r.add('kite'); assert.ok(!l.has('kite'))
})
test('damaged saves are refused', () => {
  const ok = night().save()
  for (const bad of [null, 7, 'x', {}, { ...ok, v: 2 }, { ...ok, duration: 11 }, { ...ok, beat: '<b>' }, { ...ok, at: NaN }, { ...ok, boat: 'x' }, { ...ok, journal: [{ at: 1, key: 'toString' }] }, { ...ok, journal: [{ at: 1, key: 'ice' }, { at: 2, key: 'ice' }] }, { ...ok, chapters: [{}] }]) assert.equal(Log.read(bad), null, JSON.stringify(bad)?.slice(0, 60))
})
test('going back drops what came later; the last chance lies before the boat', () => {
  const l = night(); assert.equal(l.lastChance, 1)
  assert.equal(l.rewind(1), true); assert.equal(l.beat, 'sieben'); assert.equal(l.boat, ''); assert.ok(l.has('start') && !l.has('seven')); assert.equal(l.chapters.length, 1)
  assert.equal(l.rewind(9), false)
})
test('the logbook mixes own steps and events up to now', () => {
  const l = night(), rows = l.rows(106); assert.ok(rows.some(r => r.own) && rows.some(r => !r.own)); assert.ok(rows.every((r, i) => !i || rows[i - 1].at <= r.at)); assert.ok(l.rows(39).filter(r => !r.own).every(r => r.at <= 39))
  assert.match(l.text(106), /23:38/)
})
test('export and import skip what is damaged', () => {
  kept.clear(); store.set('stand', night().save()); store.set('dauer', 60); store.set('szenen', ['salon'])
  const all = JSON.parse(JSON.stringify(exportAll())); kept.clear()
  assert.equal(importAll({ ...all, dauer: 7, fremd: 1 }), 2); assert.equal(store.get('dauer'), null); assert.ok(Log.read(store.get('stand')))
  assert.equal(importAll(null), 0); assert.ok([...kept.keys()].every(k => k.startsWith('titanic.nacht.')))
  kept.set('titanic.nacht.stand', '{'); assert.equal(store.get('stand'), null)
  assert.deepEqual(finished(new Log(), ['salon', 'nix']), ['salon'])
})
test('the bow goes under first and both boats leave from dry deck', () => {
  assert.deepEqual(attitude(40), [0, 0, 0])
  const at = id => PLACES.find(p => p.id === id)
  assert.ok(height(at('bridge'), 190) < height(at('bridge'), 120))
  assert.ok(!wet(at('seven'), LAUNCH.seven) && !wet(at('boatD'), LAUNCH.d))
  const well = reached(at('welldeck')), bridge = reached(at('bridge')); assert.ok(well && bridge && well < bridge, `${well} ${bridge}`)
  for (let m = 41; m < 200; m++) assert.ok(attitude(m)[0] >= attitude(m - 1)[0])
})
test('SOS with the lamp: short, long, short; a wrong sign loses nothing', () => {
  const l = new LampSignal(); let t = 0
  const tap = ms => { l.press('keyboard', t); t += ms; l.release('keyboard', t); t += 50 }
  tap(80); tap(600); assert.equal(l.code, '.'); assert.equal(l.mistake, true)
  for (const m of distress.slice(1)) tap(m === '.' ? 80 : 600)
  assert.ok(l.ready); let r; for (let i = 0; i < 400 && !(r = l.advance(0.05)).done; i++); assert.ok(r.done)
})
test('every telegram word can be sent', () => {
  for (const w of ['LEBE', 'DANKE', 'GERETTET']) { const x = new Wire(w); let n = 0; while (!x.done) { assert.equal(x.tap(x.want === '.' ? '-' : '.'), false); assert.equal(x.tap(x.want), true); n++ } assert.equal(n, [...w].map(c => alphabet[c]).join('').length) }
})
test('the bridge answers; no blinking with reduced motion', () => {
  assert.equal(bridgeReply(-1, false).light, 0); assert.ok(bridgeReply(0.7, false).light > 0.9)
  assert.equal(new Set([0, 0.7, 1.4, 5].map(a => bridgeReply(a, true).light)).size, 1)
})
test('constellations stand above the horizon, apart from each other', () => {
  const c = [0, 1, 2].map(i => aim(i, [0, 0])); for (const v of c) { assert.ok(v[1] > 0.3); assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9) }
  assert.ok(c[0][2] < 0 && c[1][2] < 0 && c[2][2] > 0)
  const r = aim(0, [0.1, 0]), cross = c[0][0] * r[2] - c[0][2] * r[0]; assert.ok(cross > 0, 'right of the centre')
})
test('red from the left eye, blue and green from the right', () => {
  const l = new Uint8ClampedArray([200, 200, 200, 255, 0, 0, 0, 255]), r = new Uint8ClampedArray([0, 10, 20, 255, 0, 30, 40, 255]), o = new Uint8ClampedArray(8)
  anaglyph(l, r, o, 2, 0); assert.deepEqual([...o], [200, 10, 20, 255, 0, 30, 40, 255])
})
test('the way in words', () => {
  const p = { x: 0, y: 15, z: 0 }
  assert.match(direction(p, 0, { x: 10, y: 15, z: 0 }), /^geradeaus, 10 Meter$/); assert.match(direction(p, 0, { x: 0, y: 18.4, z: 5 }), /^rechts.*höher/); assert.match(direction(p, 0, { x: 0, y: 15, z: -5 }), /^links/); assert.match(direction(p, 0, { x: -5, y: 15, z: 1 }), /^hinter dir/)
})
