import test from 'node:test'
import assert from 'node:assert/strict'
import { Journal, experiences } from '../src/tour/journal.ts'
import { morseLetter } from '../src/tour/morse.ts'
import { orders } from '../src/tour/mission-text.ts'
import { roles, scene, placeOf, restoreTravels } from '../src/tour/roles.ts'
import { aim, ballAt } from '../src/tour/rally.ts'
import { rooms, roomByKey } from '../src/data/manifest.ts'

test('the journal counts an experience once and ignores unknown ones', () => {
  const j = new Journal([])
  assert.ok(j.note('promenade', 'pet'))
  assert.equal(j.note('promenade', 'pet'), undefined)
  assert.equal(j.note('nowhere', 'nothing'), undefined)
  assert.equal(new Journal(['made-up', ...j.done]).done.length, 1)
  assert.equal(new Set(experiences.map(e => e.key)).size, 24)
})
test('every order of the store can be packed exactly', () => {
  for (const o of orders) {
    const sums = new Set([0]); for (const s of o.sizes) for (const v of [...sums]) sums.add(v + s)
    assert.ok(sums.has(o.target), o.name)
  }
})
test('the letters of all call signs have signs', () => { for (const c of 'MPAMKCMGYK') assert.match(morseLetter(c), /^[.-]+$/) })
test('each role has a way through every chapter, whatever is chosen', () => {
  for (const r of roles) for (const first of [0, 1]) {
    const choices = []
    while (choices.length < 7) { assert.ok(scene(r, choices)); choices.push(first) }
    assert.throws(() => scene(r, choices), /abgeschlossen/)
    assert.ok(placeOf(r, [0]).at)
  }
  assert.ok(restoreTravels({ rubbish: 1 })); assert.ok(restoreTravels(null))
})
test('the passages hold every room under a key of its own', () => {
  assert.equal(new Set(rooms.map(r => r.key)).size, rooms.length)
  assert.equal(roomByKey.get('3-237').number, 41)
})
test('a squash stroke always reaches the front wall first', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 20; i++) {
    const r = aim([0.5, 0.8, 0.6], { x: -0.3, z: 0.8 }, { x: 1, z: 0.4 }, 3.05, 4.55, rnd)
    if (!r) continue
    assert.equal(r.flight.knocks[0].on, 'front'); for (let t = 0; t < 2; t += 0.1) assert.ok(Math.abs(ballAt(r.flight, t)[0]) <= 3.05)
  }
})
