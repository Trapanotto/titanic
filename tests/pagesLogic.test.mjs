/** Rules of the pages without 3D. Mostly the tests of the previous version. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { presets, remaining, wind } from '../src/pages/bilder/clockwork.ts'
import { descents, lowering } from '../src/pages/bilder/davits.ts'
import { conflicts, guests } from '../src/pages/bilder/diningPlan.ts'
import { offCourse, orders } from '../src/pages/bilder/courses.ts'
import { beats, codes, messages } from '../src/pages/bilder/morse.ts'
import { readTravelCode, travelCode } from '../src/pages/bilder/travelCode.ts'
import { goldTurns, seaBearing, seaHint, seaRoute, strokes } from '../src/pages/rettung/seaRoute.ts'
import { boardTurns } from '../src/pages/rettung/turns.ts'
import { flooded, trace } from '../src/pages/rettung/route.ts'

test('Shortest clockwork hints solve all 64 positions', () => {
  const costs = new Map()
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++)
      for (let c = 0; c < 4; c++) {
        let state = [0, 0, 0]
        for (const [key, count] of [a, b, c].entries())
          for (let i = 0; i < count; i++) state = wind(state, key)
        costs.set(state.map((value) => (4 - value) % 4).join(), a + b + c)
      }
  assert.equal(costs.size, 64)
  for (const [id, cost] of costs) {
    let state = id.split(',').map(Number)
    const counts = remaining(state)
    assert.equal(
      counts.reduce((x, y) => x + y, 0),
      cost,
    )
    for (const [key, count] of counts.entries()) for (let i = 0; i < count; i++) state = wind(state, key)
    assert.deepEqual(state, [0, 0, 0])
  }
  assert.deepEqual(
    presets.map((p) => costs.get(p.join())),
    [2, 4, 6],
  )
})

test('Every permitted descent can finish level at the water', () => {
  const totals = descents.map((stage, level) => {
    function explore(path) {
      const game = lowering(level, path)
      assert.ok(Math.abs(game.depth.bow - game.depth.stern) <= stage.limit)
      if (game.landed) return 1
      const options = ['bow', 'stern'].filter(game.safe)
      assert.ok(options.length)
      return options.reduce((count, end) => count + explore([...path, end]), 0)
    }
    return explore([])
  })
  assert.deepEqual(totals, [64, 1, 4])
  assert.deepEqual(lowering(1, ['bow']).path, [])
})

test('Each dinner round has exactly one solution among 720 seating plans', () => {
  const solutions = [],
    dessert = []
  function visit(plan) {
    if (plan.length === guests.length) {
      if (!conflicts(plan, true).length) dessert.push(plan)
      if (!conflicts(plan).length) solutions.push(plan)
    } else for (const name of guests) if (!plan.includes(name)) visit([...plan, name])
  }
  visit([])
  assert.deepEqual(dessert, [['Leo', 'Emil', 'Ada', 'Nora', 'Clara', 'Ben']])
  assert.deepEqual(solutions, [['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo']])
})


test('All three survivors can reach the ship and the landing ends play', () => {
  const path = [18, 12, 6, 0, 1, 2, 8, 14, 15, 21, 15, 16, 17, 11, 5]
  const route = seaRoute([...path, 4])
  assert.equal(route.arrived, true)
  assert.equal(route.rescued, 3)
  assert.deepEqual(route.path, path)
  assert.equal(route.canRow(11), false)
  assert.equal(seaRoute(path.slice(0, 9)).rescued, 1)
})
test('Ice, edges, repeated visits and fatigue', () => {
  assert.equal(seaRoute([]).canRow(23), false)
  assert.equal(seaRoute([18]).canRow(19), false)
  const route = seaRoute([18, 12, 6, 0, ...Array(strokes).fill([6, 0]).flat()])
  assert.equal(route.rescued, 1)
  assert.equal(route.left, 0)
  assert.equal(route.canRow(0), false)
})

test('Course tips lead to all three rescues and detect a stranded boat', () => {
  let route = seaRoute([])
  const length = seaHint(route).distance
  for (let i = 0; i < length; i++) {
    const advice = seaHint(route)
    assert.equal(advice.rescued, 3)
    assert.equal(advice.distance, length - i)
    assert.ok(route.canRow(advice.next))
    route = seaRoute([...route.path, advice.next])
  }
  assert.ok(route.arrived)
  assert.equal(route.rescued, 3)
  assert.equal(seaHint(route), undefined)
  assert.equal(seaHint(seaRoute(Array(8).fill([18, 24]).flat())), undefined)
})

test('Fog signals point to remaining lights and then the ship', () => {
  assert.deepEqual(seaBearing(seaRoute([])), { dx: 0, dy: -4, distance: 4, ship: false })
  const path = [18, 12, 6, 0, 1, 2, 8, 14, 15, 21, 15, 16, 17]
  assert.deepEqual(seaBearing(seaRoute(path.slice(0, 4))), { dx: 3, dy: 3, distance: 6, ship: false })
  assert.deepEqual(seaBearing(seaRoute(path)), { dx: 0, dy: -2, distance: 2, ship: true })
  assert.equal(seaBearing(seaRoute([...path, 11, 5])), undefined)
})

test('Currents move one extra square on a single stroke and survive replay', () => {
  const route = seaRoute([28], true)
  assert.equal(route.boat, 22)
  assert.equal(route.canRow(28), false)
  assert.equal(route.rescued, 1)
  assert.equal(route.left, 12)
  assert.deepEqual(route.path, [28])
  let current = seaRoute([], true)
  for (let i = 0; i < 13 && !current.arrived; i++) {
    const advice = seaHint(current)
    assert.equal(advice.rescued, 3)
    current = seaRoute([...current.path, advice.next], true)
  }
  assert.ok(current.arrived)
  assert.equal(current.rescued, 3)
})

test('Ice channels close for a stroke and course planning accounts for their cycle', () => {
  let r = seaRoute([], 'tide')
  assert.equal(r.channel(16), 0)
  assert.equal(r.channel(25), 2)
  assert.equal(seaRoute([26, 25], 'tide').channel(25), 0)
  assert.ok(seaRoute([26, 25], 'tide').canRow(24))
  assert.equal(seaRoute([26], 'tide').canRow(20), false)
  for (let i = 0; i < 19; i++) {
    const hint = seaHint(r)
    assert.equal(hint.distance, 19 - i)
    assert.equal(hint.rescued, 3)
    assert.ok(r.canRow(hint.next))
    r = seaRoute([...r.path, hint.next], 'tide')
  }
  assert.equal(r.rescued, 3)
  assert.ok(r.arrived)
})

test('Waiting advances the ice cycle only on the third chart', () => {
  for (const chart of [false, true]) {
    const r = seaRoute([], chart)
    assert.equal(r.canRow(r.boat), false)
  }
  const start = seaRoute([26], 'tide')
  assert.equal(start.canRow(20), false)
  const waited = seaRoute([26, 26], 'tide')
  assert.equal(waited.boat, start.boat)
  assert.equal(waited.left, start.left - 1)
  assert.ok(waited.canRow(20))
  assert.equal(seaRoute(Array(24).fill(27), 'tide').canRow(27), false)
})

test('Gold requires the shortest full rescue on each practice chart', () => {
  for (const [i, chart] of [false, true, 'tide'].entries()) {
    const best = seaHint(seaRoute([], chart))
    assert.equal(best.rescued, 3)
    assert.equal(best.distance, goldTurns[i])
  }
})

test('Travel codes survive spaces and reveal every single wrong digit', () => {
  for (let n = 0; n < 1024; n++) {
    const values = [0, 1, 2, 3, 4].map(i => (n >> (2 * i)) & 3), code = travelCode(values)
    assert.deepEqual(readTravelCode(code.slice(0, 3) + ' ' + code.slice(3)), values)
    for (let i = 0; i < 6; i++) for (let d = 0; d < 10; d++) if (String(d) !== code[i]) assert.equal(readTravelCode(code.slice(0, i) + d + code.slice(i + 1)), null)
  }
  for (const bad of ['', '12345', '4000004', 'abcdef']) assert.equal(readTravelCode(bad), null)
})

test('Courses name the shorter turn, and the relative orders fit the one before', () => {
  assert.equal(offCourse(0, 0), 45)
  assert.equal(offCourse(1, 45), -55)
  assert.equal(offCourse(2, orders[1].course), 30)
  assert.equal(offCourse(3, orders[2].course), -65)
  orders.forEach((o, i) => assert.equal(offCourse(i, o.course), 0))
})

test('Every letter of the messages has a code, a dash is three dots long', () => {
  for (const [word] of messages) for (const l of word) assert.ok(codes[l])
  const [[a, b], [c, d]] = beats('.-')
  assert.ok(Math.abs((d - c) - 3 * (b - a)) < 1e-9)
})

test('The board plays every sequence of turns to an end and rebuilds it', () => {
  const pending = [[]]
  let lost = 0, aboard = 0, all = 0
  while (pending.length) {
    const moves = pending.pop(), b = boardTurns(moves)
    if (b.moves.length !== moves.length) continue
    assert.deepEqual(boardTurns(JSON.parse(JSON.stringify(moves))).game.player, b.game.player)
    if (b.reason) { lost++; continue }
    if (b.game.aboard >= 0) {
      aboard++
      assert.ok(b.game.minutes < 145)
      if (b.game.letter === 'delivered' && b.game.escort === 'reunited') all++
      continue
    }
    assert.ok(trace(b.game).goal.action, moves.join())
    for (const m of ['act', 'rush', 'skip']) pending.push([...moves, m])
  }
  assert.ok(lost > 0 && aboard > 0 && all > 0, `${lost} ${aboard} ${all}`)
})

test('The board ignores impossible turns', () => {
  for (const [moves, kept] of [[null, 0], [['skip'], 0], [['act', 'nonsense'], 1], [Array(5).fill('rush'), 4], [{}, 0], [['act', null], 1]]) assert.equal(boardTurns(moves).moves.length, kept)
})

test('The water rises from the bow', () => {
  assert.equal(flooded(100).length, 0)
  const area = t => flooded(t).flat().length
  assert.ok(area(144) >= area(131) && flooded(144).length > 0)
})
