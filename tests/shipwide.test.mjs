import assert from 'node:assert/strict'
import { test } from 'node:test'
import { charts, chartFloor } from '../src/floorChart.ts'
import { materials } from '../src/craft.ts'
import { rooms, hallId, trunks } from '../src/manifest.ts'
import { gateFrames, linkedGate } from '../src/gateways.ts'
import { insideDoor, across } from '../src/aDoors.ts'
import { crossing } from '../src/passages.ts'
import { crossWell, splitZ } from '../src/landings.ts'
import { components } from './clearance.mjs'
globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()

test('No free-standing islands remain on the 89 fitted plans', () => {
  const failures = []
  for (const chart of charts) {
    const parts = components(chartFloor(chart))
    if (parts.length !== 1) failures.push([chart.title, parts.length, parts.slice(1, 4)])
  }
  assert.deepEqual(failures, [])
})
test('The directed walking graph spans all 89 plans including both sides of every gallery', () => {
  const floors = new Map(charts.map((c) => [chartFloor(c), c]))
  const graph = new Map(charts.map((c) => [c, new Set()]))
  const where = (id, tier = 0, compartment) =>
    charts.find((c) => c.id === id && c.tier === tier && c.compartment === compartment)
  function link(a, b) {
    assert.ok(a && b, 'missing plan')
    graph.get(a).add(b)
  }
  // Only connect different floors when both sides are physically clear
  // and the movement code agrees on which surface the visitor reaches.
  function seam(a, b, x, z, dx, dz, identify) {
    const p = { x: x - dx, z: z - dz }
    const f = chartFloor(a),
      g = chartFloor(b)
    assert.equal(identify(p), a)
    assert.ok(f.clear(p.x, p.z), a.title)
    f.move(p, dx * 2, dz * 2)
    assert.equal(identify(p), b, a.title + ' to ' + b.title)
    assert.ok(g.clear(p.x, p.z), b.title)
    assert.ok(Math.abs(f.height(p.x, p.z) - g.height(p.x, p.z)) < 0.001)
    link(a, b)
  }
  for (let deck = 0; deck < 9; deck++)
    for (const mid of trunks)
      for (const s of [1, -1]) {
        const from = s === 1 ? deck : deck + 1,
          to = s === 1 ? deck + 1 : deck
        seam(where(hallId(from)), where(hallId(to)), mid, deck % 2 ? -1.31 : 1.31, -0.071 * s, 0, (p) =>
          where(hallId(crossing(p.x, p.z, from))),
        )
      }
  for (let d = 1; d <= 6; d++)
    for (const side of [1, -1]) {
      const splits =
        d === 6
          ? [[4, 5, 3.56]]
          : [
              [d - 2, 10 + d, 3.56],
              [d - 1, 10 + d, 0],
            ]
      for (const [a, b, x] of splits) {
        const from = where('stairs', side === 1 ? a : b),
          to = where('stairs', side === 1 ? b : a)
        seam(from, to, x, splitZ, 0, -0.063 * side, (p) => floors.get(crossWell(chartFloor(from), p)))
      }
    }
  for (const [f, c] of floors)
    for (const l of f.ladders) {
      assert.ok(f.clear(l.x, l.z) && l.destination.clear(l.other ?? l.x, l.z), c.title)
      assert.ok(l.destination.ladders.some((v) => v.destination === f))
      link(c, floors.get(l.destination))
    }
  for (const gate of rooms.filter(linkedGate)) {
    const { hall, rooms } = gateFrames(gate)
    const deck = where(hallId(gate.deck)),
      station = where(
        gate.target,
        gate.target === 'stairs' ? gate.deck - 1 : 0,
        gate.target === 'boilers' ? gate : undefined,
      )
    for (const door of rooms)
      for (const [a, b, h, t] of [
        [deck, station, hall, door],
        [station, deck, door, hall],
      ]) {
        const f = chartFloor(a),
          g = chartFloor(b)
        const p = { ...insideDoor(h, 0.541), yaw: h.yaw, pitch: 0.03 }
        assert.ok(f.clear(p.x, p.z), a.title)
        f.threshold = h
        const q = insideDoor(h, -0.033)
        f.move(p, q.x - p.x, q.z - p.z)
        f.threshold = undefined
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-6, a.title + ' threshold')
        const r = across(h, t, p),
          target = insideDoor(t, 0.541)
        g.threshold = t
        g.move(r, target.x - r.x, target.z - r.z)
        g.threshold = undefined
        assert.ok(g.clear(r.x, r.z) && Math.hypot(r.x - target.x, r.z - target.z) < 1e-6, b.title + ' arrival')
        link(a, b)
      }
  }
  let pairs = 0
  for (const start of charts) {
    const seen = new Set([start])
    for (const chart of seen) for (const next of graph.get(chart)) seen.add(next)
    assert.deepEqual(
      charts.filter((c) => !seen.has(c)).map((c) => c.title),
      [],
      start.title,
    )
    pairs += seen.size - 1
  }
  assert.equal(pairs, 7832)
})
