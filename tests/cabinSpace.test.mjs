import { test } from 'node:test'
import assert from 'node:assert/strict'
import { components } from './clearance.mjs'
import { materials } from '../src/craft.ts'
import { serviceFit } from '../src/serviceFit.ts'
import { Box3 } from 'three'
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

import { rooms } from '../src/manifest.ts'
import { fit } from '../src/fitout.ts'
import { Craft } from '../src/craft.ts'
import { Floor } from '../src/walk.ts'
import { commanders } from '../src/navigationFittings.ts'
import { dutyFit } from '../src/dutyCabins.ts'
import { dutyStations } from '../src/seaService.ts'

test('each service station fits the assigned deck and bay without clipping the walls or centre aisle', () => {
  const occupied = new Set()
  for (const [deck, list] of Object.entries(dutyStations)) {
    for (const [side, x, outer, role, title] of list) {
      const c = rooms.find((r) => r.deck === Number(deck) && r.title === title)
      assert.ok(c && !c.area && !c.target && !c.number, title)
      assert.equal(c.side, side, title)
      assert.equal(c.dir === side, outer, title)
      assert.ok(Math.abs(c.x - x) < 0.55, title)
      occupied.add(c.key)
      if (role === 'sanitary') {
        assert.equal(c.kind, 'wash')
        continue
      }
      assert.equal(c.kind, 'duty-' + role)
      const model = new Craft()
      const floor = new Floor(c.w - 0.104, 4.42)
      floor.region[2] = -4.511
      floor.region[3] = -0.0925
      dutyFit(c, model, (x, z, w, d) => floor.add(x, z, w, d))
      for (let z = -0.41; z >= -3.88; z -= 0.084) assert.ok(floor.clear(0, z), title)
      const bounds = new Box3()
      let parts = 0
      for (const { geometry, transforms } of model.bins.values()) {
        if (geometry.type === 'PlaneGeometry') continue
        geometry.computeBoundingBox()
        for (const t of transforms) {
          bounds.union(geometry.boundingBox.clone().applyMatrix4(t))
          parts++
        }
      }
      assert.ok(parts > 100, title)
      if (role === 'club') assert.equal(model.seats.length, 4)
      assert.ok(bounds.min.x >= -c.w / 2 + 0.052 && bounds.max.x <= c.w / 2 - 0.052, title)
      assert.ok(bounds.min.z >= -4.511 && bounds.max.z <= -0.0925, title)
      assert.ok(bounds.min.y >= -1e-6 && bounds.max.y <= 2.54, title)
    }
  }
  assert.equal(occupied.size, 25)
})

test('bridge staff fittings have finite vertices and leave the entrance free', () => {
  const found = []
  for (const c of rooms) {
    const model = new Craft()
    const floor = new Floor(c.w, 4.57)
    floor.region[2] = -4.57
    floor.region[3] = 0
    if (!commanders(c, model, (x, z, w, d) => floor.add(x, z, w, d), true)) continue
    found.push(c.title)
    assert.ok(floor.clear(0, -0.58), c.title)
    assert.ok(!c.target && !c.area && c.deck === 0, c.title)
    assert.ok([...model.bins.values()].reduce((n, b) => n + b.transforms.length, 0) > 30, c.title)
    if (c.title === 'Privatbad des Kapitäns') assert.equal(model.panes.length, 1)
    for (const { geometry, transforms } of model.bins.values()) {
      geometry.computeBoundingSphere()
      assert.ok(geometry.boundingSphere.radius > 0, c.title)
      assert.ok(
        transforms.every((m) => m.elements.every(Number.isFinite)),
        c.title,
      )
    }
  }
  assert.equal(new Set(found).size, 8)
})

for (const made of [false, true])
  test('All furnished cabin approaches remain connected, berth ' + made, () => {
    const groups = {}
    let count = 0
    for (const c of rooms)
      if (!c.target && !c.area) {
        count++
        const depth = c.depth ?? 4.57
        const f = new Floor(c.w - 0.104, depth - 0.059 - 0.0925)
        f.region[2] = -depth + 0.059
        f.region[3] = -0.0925
        fit(c, new Craft(), true, (x, z, w, d) => f.add(x, z, w, d), false, made)
        const a = components(f)
        if (a.length > 1) {
          const k = c.kind + '/' + c.w.toFixed(2)
          ;(groups[k] ??= []).push([c.key, a])
        }
      }

    for (const [k, v] of Object.entries(groups)) console.log(k, v.length, JSON.stringify(v[0]))
    assert.equal(count, 1179)
    assert.equal(Object.keys(groups).length, 0)
  })

test('service furniture and pressure equipment fit their bays without blocking the door or centre aisle', () => {
  let count = 0
  for (const c of rooms) {
    const model = new Craft()
    const floor = new Floor(c.w - 0.104, 4.42)
    floor.region[2] = -4.511
    floor.region[3] = -0.0925
    if (!serviceFit(c, model, (x, z, w, d) => floor.add(x, z, w, d))) continue
    count++
    assert.ok(!c.area && !c.target && !c.number, c.title)
    for (let z = -0.421; z >= -3.385; z -= 0.12) assert.ok(floor.clear(0, z), c.title)
    assert.ok(!floor.clear(c.w / 2 - 0.51, -2.53), c.title)
    assert.ok(!floor.clear(0.51 - c.w / 2, -2.53), c.title)
    const bounds = new Box3()
    for (const { geometry, transforms } of model.bins.values()) {
      // Soft contact shadows extend below the sides of the furniture.
      if (geometry.type === 'PlaneGeometry') continue
      geometry.computeBoundingBox()
      for (const transform of transforms) bounds.union(geometry.boundingBox.clone().applyMatrix4(transform))
    }
    assert.ok(!bounds.isEmpty(), c.title)
    assert.ok(bounds.min.x >= -c.w / 2 + 0.052 && bounds.max.x <= c.w / 2 - 0.052, c.title)
    assert.ok(bounds.min.z >= -4.511 && bounds.max.z <= -0.0925, c.title)
    assert.ok(bounds.min.y >= -1e-6 && bounds.max.y <= 2.54, c.title)
    if (c.kind === 'servants') assert.equal(model.seats.length, 8)
  }
  assert.equal(count, 25)
})
