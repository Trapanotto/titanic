import assert from 'node:assert/strict'
import test from 'node:test'
import { Night } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
const view = { yaw: 1.1, pitch: -0.2, lantern: true }
test('Night checkpoints retain progress on the stairs and during lowering', () => {
  const n = new Night(160, true)
  n.player = { x: -1, z: -6 }
  n.bell = n.jacket = true
  n.alarmAge = 3.5
  for (const z of [-6, -16]) {
    if (z === -16) {
      n.player = { x: 8, z }
      n.mustered = true
      n.act()
      n.advanceTo(147)
    }
    const saved = nightSave(n, view)
    const restored = restoreNight(JSON.parse(JSON.stringify(saved)))
    assert.deepEqual(restored, { game: n, ...view })
    assert.notEqual(restored.game.player, n.player)
  }
})
test('Invalid, flooded or already completed checkpoints cannot resume', () => {
  const n = new Night()
  const saved = nightSave(n, view)
  for (const bad of [
    null,
    {},
    true,
    ...[
      { x: 123 },
      { minutes: 153 },
      { pitch: NaN },
      { lantern: 'yes' },
      { mustered: true },
      { duration: 0 },
      { version: 2 },
      { aboard: 0 },
      { x: 1, z: -4, minutes: 130 },
      { aboard: 0, x: -8, z: -16, jacket: true, mustered: true, minutes: 69 },
    ].map((v) => ({ ...saved, ...v })),
  ]) {
    assert.equal(restoreNight(bad), undefined)
  }
})

test('Letter states round-trip, older saves start without a mission and malformed notes are rejected', () => {
  const n = new Night()
  const old = nightSave(n, view)
  delete old.letter
  delete old.postscript
  assert.deepEqual(restoreNight(old).game, n)
  n.jacket = true
  for (const stage of ['desk', 'carried', 'delivered']) {
    n.letter = stage
    n.mustered = stage === 'delivered'
    for (const ending of stage === 'desk' ? ['none'] : ['none', 'garden', 'song']) {
      n.postscript = ending
      assert.deepEqual(restoreNight(nightSave(n, view)).game, n)
    }
  }
  const snapshot = nightSave(n, view)
  for (const change of [
    { letter: 'desk' },
    { letter: 'off' },
    { postscript: 'unknown' },
    { mustered: false },
  ]) {
    assert.equal(restoreNight({ ...snapshot, ...change }), undefined)
  }
})

test('Personal journal keeps ship times over midnight and survives a checkpoint', () => {
  const n = new Night()
  n.advanceTo(19)
  n.act()
  n.act()
  const save = nightSave(n, view)
  n.advanceTo(21)
  n.player = { x: 1, z: 2 }
  n.act()
  assert.deepEqual(n.journal, [
    { key: 'start', at: 0 },
    { key: 'jacket', at: 19 },
    { key: 'bell', at: 21 },
  ])
  assert.equal(save.journal.length, 2)
  save.journal.push(null, { key: 'constructor', at: 19 }, { key: 'bell', at: 60 })
  assert.deepEqual(restoreNight(save).game.journal, n.journal.slice(0, 2))
  delete save.journal
  const resumed = restoreNight(save).game
  assert.deepEqual(resumed.journal, [{ key: 'resumed', at: 19 }])
  resumed.advanceTo(24)
  assert.deepEqual(restoreNight(nightSave(resumed, view)).game.journal, resumed.journal)
  assert.deepEqual(new Night(10, true).journal, [{ key: 'start', at: 130 }])
})

test('Rowing waits for release, resumes mid-stroke and finishes on either side', () => {
  for (const late of [false, true]) {
    let n = new Night(10, late)
    n.rowing = n.jacket = n.mustered = true
    n.player = { x: late ? 8 : -8, z: -16 }
    n.act()
    n.advanceTo(late ? 145 : 65)
    n.act()
    assert.equal(n.strokes, 0)
    n.advanceTo(n.minutes + 3)
    for (let i = 1; i <= 6; i++) {
      assert.equal(n.target.action, 'Rudern')
      n.act()
      n.act()
      assert.equal(n.strokes, i)
      n.advance(0.7)
      const distance = n.rowDistance
      n = restoreNight(nightSave(n, view)).game
      assert.equal(n.rowDistance, distance)
      assert.equal(n.ended, '')
      n.advance(0.71)
      assert.equal(n.rowDistance, 3 * i)
    }
    assert.equal(n.ended, 'Im Rettungsboot')
    assert.equal(n.journal.at(-1).key, 'rowed')
  }
  const old = nightSave(new Night(), view)
  assert.equal(restoreNight({ ...old, rowing: true, strokes: 2 }), undefined)
  assert.equal(restoreNight({ ...old, strokeAge: -1 }), undefined)
})

test('Nora can be collected and reunited on both routes with the letter mission', async () => {
  const { traceRoute } = await import('../src/nightMap.ts')
  for (const late of [true, false]) {
    let n = new Night(30, late)
    n.letter = 'desk'
    n.escort = 'waiting'
    for (const action of [
      'Weste anlegen',
      'Brief mitnehmen',
      'Glocke läuten',
      'Nora begleiten',
      'Nora zum Bruder bringen',
      'Brief übergeben',
      'Ins Boot steigen',
    ]) {
      const route = traceRoute(n)
      assert.equal(route.goal.action, action)
      n.player = route.points.at(-1)
      n.act()
      n = restoreNight(nightSave(n, view)).game
    }
    assert.equal(n.escort, 'reunited')
    assert.equal(n.aboard, Number(late))
    assert.equal(restoreNight({ ...nightSave(n, view), escort: 'together' }), undefined)
  }
})

test('Nora keeps the same gap at different frame rates and resumes on the stairs', () => {
  for (const frames of [30, 60, 144]) {
    const n = new Night()
    n.escort = 'waiting'
    n.bell = n.jacket = true
    n.player = { x: -1, z: 2 }
    n.act()
    for (let i = 0; i < frames * 4; i++) n.move(0, -2 / frames)
    assert.ok(Math.abs(n.trail[0].z - n.player.z - 1.35) < 0.06)
    const saved = nightSave(n, view)
    assert.deepEqual(restoreNight(saved).game.trail, n.trail)
    saved.trail = [{ x: 1, z: 12 }]
    assert.deepEqual(restoreNight(saved).game.trail, [n.player])
  }
})
