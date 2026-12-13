import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, PerspectiveCamera } from 'three'
import { materials, release } from '../src/craft.ts'
import { bathStops } from '../src/bathStops.ts'
import { buildSalons, dPoint } from '../src/dDeck.ts'
import { Navigator, markHere } from '../src/navigator.ts'
import { crossWell } from '../src/landings.ts'
import { place } from '../src/catalog.ts'
import { passagePoint } from '../src/saloonDoors.ts'
import { approach } from '../src/pilot.ts'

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
const root = new Group()
const { rooms, cross, present } = buildSalons(root, [])
after(() => release(root))
const floor = (id, tier) => (id === 'stairs' ? rooms.stairs.floor.well.get(tier) : rooms[id].floor)
const point = (id, f, p) => dPoint(id, { x: p.x, z: p.z, y: f.height(p.x, p.z) + 1.633 })
test('Lower stair railings return before reaching their landings from either direction', () => {
  const camera = new PerspectiveCamera()
  const rails = rooms.stairs.node.children.filter((o) => Number.isFinite(o.userData.guardHeight))
  assert.equal(rails.length, 4)
  for (const tier of [-1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, -1]) {
    const height = floor('stairs', tier).height(0, 5.84) + 1.633
    camera.position.set(0, height, 5.84)
    present('stairs', camera, 0)
    for (const rail of rails) {
      if (Math.abs(rail.userData.guardHeight - height) <= 6.4) assert.ok(rail.visible)
    }
    if (tier === -1) assert.equal(rails.at(-1).visible, false)
  }
})
test('all five open thresholds agree on eye and gaze in both directions, including diagonal steps', () => {
  root.updateMatrixWorld()
  let count = 0
  for (const [from, to, tier, side] of [
    ['stairs', 'reception', 3, 1],
    ['dining', 'reception', 0, 1],
    ['dining', 'reception', 0, -1],
    ['stairs', 'bath', 5, 1],
    ['stairs', 'pool', 5, 1],
  ]) {
    const f = floor(from, tier)
    const q = passagePoint(from, to, 0.16, tier, side)
    const sign = Math.sign(q.z)
    for (const sideStep of [-0.28, 0, 0.28]) {
      const p = { ...q, x: q.x + sideStep, yaw: 0.371 }
      f.move(p, 0.033, sign * 0.195)
      const eye = point(from, f, p)
      const gaze = rooms[from].node.localToWorld(
        new Vector3(p.x - Math.sin(p.yaw), f.height(p.x, p.z), p.z - Math.cos(p.yaw)),
      )
      const a = cross(from, f, p)
      assert.equal(a?.id, to)
      assert.ok(point(to, a.floor, p).distanceTo(eye) < 1e-8)
      const seen = a.node.localToWorld(
        new Vector3(p.x - Math.sin(p.yaw), a.floor.height(p.x, p.z), p.z - Math.cos(p.yaw)),
      )
      assert.ok(gaze.distanceTo(seen) < 1e-8)
      a.floor.move(p, 0, Math.sign(p.z) * 0.121)
      assert.equal(cross(to, a.floor, p)?.floor, f)
      assert.ok(f.clear(p.x, p.z))
      count++
    }
  }
  assert.equal(count, 15)
  for (const [id, tier, x, s] of [
    ['stairs', 3, 5.6, 1],
    ['stairs', 5, 0, 1],
    ['pool', 0, 1.26, -1],
    ['bath', 0, 1.26, -1],
    ['dining', 0, 0, -1],
    ['reception', 0, 0, -1],
  ]) {
    const f = floor(id, tier),
      limit = place(id).length / 2
    const p = { x, z: s * (limit - 0.46) }
    f.move(p, 0.09, s * 1.3)
    assert.ok(Math.abs(p.z) < limit)
    assert.equal(cross(id, f, p), undefined)
  }
})
test('pool action checks the direction of the water', () => {
  const face = (x, z, yaw) =>
    approach('pool', { x, z, yaw, pitch: 0 }, undefined, undefined, new Set(), '')?.kind
  assert.equal(face(-2.89, 0, Math.PI / 2), undefined)
  assert.equal(face(-2.89, 0, -Math.PI / 2), 'pool')
  assert.equal(face(0, 5.916, 0), 'pool')
  assert.equal(face(0, -5.916, Math.PI), 'pool')
})

test('every ordered pair of bath positions, landings, reception and dining routes without calling a scene change', () => {
  const marks = [...bathStops]
  assert.equal(marks.length, 22)
  for (const [id, r] of Object.entries(rooms)) {
    if (id === 'stairs')
      for (const [tier, f] of r.floor.well) marks.push(markHere(id, f.spawn, undefined, tier))
    else marks.push(markHere(id, r.floor.spawn))
  }
  let count = 0
  for (const start of marks)
    for (const end of marks) {
      if (start === end) continue
      let id = start.id,
        f = floor(id, start.tier)
      const p = { x: start.x, z: start.z, yaw: 0, pitch: 0 }
      const nav = new Navigator(end.goal, end)
      const detail = () => JSON.stringify({ from: start.label, to: end.label, id, tier: f.tier, p })
      assert.ok(f.clear(p.x, p.z), detail())
      let steps = 0
      while (!nav.reached(id, undefined, p, f.tier)) {
        const next = nav.next(id, f, p)
        if (!next || ++steps > 2700) assert.fail(detail())
        const dx = next.toward.x - p.x,
          dz = next.toward.z - p.z
        const a = Math.min(1, 0.103 / Math.max(0.00001, Math.hypot(dx, dz)))
        f.move(p, dx * a, dz * a)
        if (f.well) f = crossWell(f, p)
        const move = cross(id, f, p)
        if (move) {
          id = move.id
          f = move.floor
        }
      }
      count++
    }
  assert.equal(count, 38 * 37)
})
