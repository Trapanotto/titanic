import { traceRoute } from '../src/nightMap.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Euler } from 'three'
import { Night, clock, altitude, pose, floor, clear, closedAt, launches } from '../src/night.ts'

test('Ship time crosses midnight and covers 160 minutes at every pace', () => {
  assert.deepEqual([0, 20, ...launches, 160].map(clock), ['23:40', '00:00', '00:45', '02:05', '02:20'])
  for (const pace of [10, 30, 60, 160]) {
    const n = new Night(pace)
    n.advance(30 * pace)
    assert.equal(n.minutes, 80)
    n.advance(30 * pace)
    assert.equal(n.minutes, 160)
    assert.equal(n.event.at, 160)
    assert.ok(n.ended)
  }
})
test('Flood depth follows the rendered deck in both axes', () => {
  for (const t of [0, 38, 92, 130, 145, 155, 160]) {
    const s = pose(t)
    for (const [x, z] of [
      [-9, -13],
      [8, -22],
      [1, -5],
      [0, 11],
    ]) {
      const p = new Vector3(x, floor(z), z).applyEuler(new Euler(-s.trim, 0, s.roll, 'ZXY'))
      assert.ok(Math.abs(altitude({ x, z }, s) - p.y - s.height) < 1e-8)
    }
  }
  assert.equal(pose(146).voltage, 0)
})
test('Stair gate closes without trapping a traveller or tunneling through', () => {
  const n = new Night()
  n.player = { x: 1, z: -3.95 }
  n.advanceTo(closedAt)
  assert.ok(clear(n.player.x, n.player.z, n.minutes))
  n.move(0, -6)
  assert.ok(n.player.z > -4)
  n.move(0, 2)
  n.move(-2, 0)
  n.move(0, -10)
  assert.ok(n.player.z < -10)
})
test('Both evacuation paths require a jacket and muster and end after lowering', () => {
  for (const i of [0, 1]) {
    const n = new Night(30, !!i)
    n.player = { x: 0, z: -16 }
    n.act()
    assert.equal(n.mustered, false)
    n.player = { x: 0, z: 11 }
    n.act()
    assert.ok(n.jacket)
    n.player = { x: 1, z: 2 }
    n.act()
    assert.ok(n.bell)
    n.player = { x: 0, z: -16 }
    n.act()
    assert.ok(n.mustered)
    n.player.x = n.boatSide * 8
    n.act()
    assert.equal(n.aboard, i)
    n.advanceTo(launches[i])
    assert.equal(n.ended, '')
    n.advanceTo(launches[i] + 4)
    assert.equal(n.ended, 'Im Rettungsboot')
    assert.equal(n.water, 0)
  }
})
test('Missed launches and rising water end the journey', () => {
  const n = new Night()
  n.advanceTo(65)
  assert.equal(n.boat, 1)
  n.advanceTo(145)
  assert.equal(n.boat, -1)
  n.advanceTo(153)
  assert.match(n.ended, /Wasser/)
  n.advance(60)
  assert.equal(n.minutes, 153)
})

test('Chart traces each next interaction without advancing the clock or moving the player', () => {
  for (const late of [false, true]) {
    const n = new Night(30, late)
    for (const action of ['Weste anlegen', 'Glocke läuten', 'Gruppe anmelden', 'Ins Boot steigen']) {
      const before = JSON.stringify(n)
      const route = traceRoute(n)
      assert.equal(JSON.stringify(n), before)
      assert.equal(route.goal.action, action)
      assert.ok(route.points.every((p) => clear(p.x, p.z, n.minutes)))
      if (late && action === 'Gruppe anmelden')
        assert.ok(route.points.some((p) => p.x < 0 && p.z < -4 && p.z > -6))
      n.player = route.points.at(-1)
      n.act()
    }
    assert.equal(traceRoute(n), undefined)
  }
})
test('Chart stops at deep water and removes routes once the last boat is gone', () => {
  const n = new Night()
  n.jacket = n.bell = true
  n.advanceTo(144)
  assert.equal(traceRoute(n).goal.action, '')
  n.advanceTo(145)
  assert.equal(traceRoute(n), undefined)
})

test('Guide returns to the jacket from either side of the deckhouse and behind the bed', () => {
  for (const minutes of [0, closedAt]) {
    const n = new Night()
    n.advanceTo(minutes)
    for (const [x, z] of [
      [-9, -22],
      [9, -22],
      [-2, 13],
      [1, -5],
      [1, -3],
    ]) {
      n.player = { x, z }
      const route = traceRoute(n)
      assert.equal(route.goal.action, 'Weste anlegen')
      assert.ok(route.points.every((p) => clear(p.x, p.z, minutes)))
    }
  }
})

test('Letter detour reaches the desk and port steward before either lifeboat', () => {
  for (const late of [false, true]) {
    const game = new Night(30, late)
    game.letter = 'desk'
    for (const action of [
      'Weste anlegen',
      'Brief mitnehmen',
      'Glocke läuten',
      'Gruppe anmelden',
      'Brief übergeben',
      'Ins Boot steigen',
    ]) {
      const route = traceRoute(game)
      assert.equal(route.goal.action, action)
      game.player = route.points.at(-1)
      game.act()
    }
    assert.equal(game.letter, 'delivered')
    assert.equal(game.aboard, Number(late))
  }
})

test('Distress shells use seconds at every pace and do not replay skipped signals', () => {
  for (const pace of [10, 30, 60, 160]) {
    const n = new Night(pace)
    n.advanceTo(65)
    assert.equal(n.canWatchSignal, false)
    n.player.z = -16
    assert.equal(n.canWatchSignal, true)
    n.advance(2)
    assert.equal(n.signalAge, 2)
    n.advance(5)
    assert.equal(n.canWatchSignal, false)
    n.advanceTo(112)
    assert.equal(n.canWatchSignal, true)
    n.advanceTo(128)
    assert.equal(n.canWatchSignal, false)
  }
})
