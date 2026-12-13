import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { materials, release } from '../src/craft.ts'
import { interior } from '../src/rooms.ts'
import { place } from '../src/catalog.ts'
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
for (const [id, kojen, extras, mirrors] of [
  ['berths', 116, 2, 6],
  ['steerage', 34, 4, 7],
]) {
  test(id + ' all sleeping bays, every lower berth, all seats, washstands and exit are accessible', () => {
    const root = new Group(),
      room = place(id),
      ticks = [],
      f = interior(root, room, ticks)
    const areas = components(f)
    assert.equal(areas.length, 1, JSON.stringify(areas))
    assert.equal(f.seats.length, kojen / 2 + extras)
    assert.equal(root.children.filter((g) => g.userData.lookingGlass).length, mirrors)
    assert.equal(new Set(f.seats.map((s) => [s.x, s.z].join(','))).size, f.seats.length)
    for (const s of f.seats) {
      const found = Array.from({ length: 20 }, (_, i) => 0.384 + 0.035 * i).some((distance) => {
        const p = {
          ...s,
          yaw: s.yaw + Math.PI,
          x: s.x - Math.sin(s.yaw) * distance,
          z: s.z - Math.cos(s.yaw) * distance,
        }
        return f.clear(p.x, p.z) && f.seatAt(p) === s
      })
      assert.ok(found, JSON.stringify(s))
    }
    const p = { ...f.spawn }
    const to = (x, z) => {
      f.move(p, x - p.x, z - p.z)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, JSON.stringify({ x, z, p }))
    }
    to(0, room.length / 2 - 0.376)
    if (id === 'berths') {
      const d = room.length / 3
      for (const z of [-d, 0, d])
        for (const side of [-1, 1]) {
          to(0, z)
          if (side === 1 && z === d) {
            to(4, z)
            to(4, z + 1.411)
            for (let j = 0; j < 6; j++) {
              const x = 1.771 + j * 0.954
              to(x, z + 1.411)
              to(x, z + 2.151)
              to(x, z + 1.411)
            }
            to(4, z + 1.411)
            to(4, z)
            for (let j = 0; j < 3; j++) {
              const x = 1.7895 + j * 1.331
              to(x, z)
              to(x, z - 2.022)
              to(x, z)
            }
          } else {
            for (let j = 0; j < 3; j++) {
              const x = side * (2.263 + j * 2.448)
              to(x, z)
              for (const dir of [-1, 1]) {
                to(x, z + dir * 2.123)
                to(x, z)
              }
            }
          }
          to(0, z)
        }
    } else {
      for (const side of [-1, 1]) {
        const count = side === 1 ? 3 : 4
        for (let j = 0; j < count; j++) {
          const z = room.length * ((j + 0.5) / count - 0.5)
          to(0, z)
          to(5.013 * side, z)
          to(0, z)
        }
      }
    }
    to(0, room.length / 2 - 0.376)
    for (let frame = 0; frame < 240; frame++) {
      for (const tick of ticks) tick(frame / 30, 1 / 30)
      for (const person of root.children.filter((n) => n.userData.role))
        assert.ok(f.clear(person.position.x, person.position.z), JSON.stringify(person.position))
    }
    release(root)
  })
}
