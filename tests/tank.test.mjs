import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, PerspectiveCamera } from 'three'
import { materials, release } from '../src/craft.ts'
import { chartFloor, charts } from '../src/floorChart.ts'
import { Navigator, markHere } from '../src/navigator.ts'
import { sections, throat, joinTank, stoop } from '../src/stokeholds.ts'
import { tankTop } from '../src/tank.ts'
import { scotchAction } from '../src/scotch.ts'
import { nearGate } from '../src/gateways.ts'
import { doorOffset } from '../src/aDoors.ts'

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
const floors = sections.map((plan) => {
  const f = chartFloor(
    charts.find((s) => s.id === plan.gate.target && s.tier === 0 && (!plan.n || s.compartment === plan.gate)),
  )
  joinTank(f, plan)
  return f
})
function walk(from, to, p, target, stride = 0.093) {
  const goal = sections[to].gate
  const mark = markHere(goal.target, target, undefined, 0, to ? goal : undefined)
  const nav = new Navigator(goal, { ...mark, precise: true })
  let n = from,
    crossed = 0
  for (let j = 0; j < 3600; j++) {
    const { gate, aft, end, origin } = sections[n],
      id = gate.target,
      here = n ? gate : undefined
    const f = floors[n]
    if (nav.reached(id, undefined, p, 0, here)) {
      assert.equal(n, to)
      assert.equal(crossed, Math.abs(to - from))
      return
    }
    const link = nearGate(id, f, p, gate)
    f.threshold = link?.here
    const g = nav.next(id, f, p, here)
    if (!g) break
    p.yaw = Math.atan2(p.x - g.toward.x, p.z - g.toward.z)
    f.move(p, -stride * Math.sin(p.yaw), -stride * Math.cos(p.yaw))
    f.threshold = undefined
    if (link && doorOffset(link.here, p).depth <= 0)
      assert.fail('left the plant through the hall ' + [from, to, n])
    if (p.z < aft || p.z > end) {
      n += p.z < aft ? -1 : 1
      crossed++
      p.z += origin - sections[n].origin
      assert.ok(floors[n].clear(p.x, p.z), 'snag at ' + n + ' ' + JSON.stringify(p))
    }
  }
  assert.fail('route ' + from + ' to ' + to + ' stuck in ' + n + ' ' + JSON.stringify({ p, target }))
}
test('All 23 low gaps between the boiler cradles are traversable in both directions', () => {
  let count = 0
  for (const q of sections.slice(1))
    for (const x of q.clearances) {
      count++
      for (const step of [-1, 1]) {
        const f = floors[q.n]
        const p = { x, z: step > 0 ? -q.barrel - (q.single ? 0.69 : 1.25) : q.barrel + 1.25 }
        for (let i = 0; i < 134 && p.z * step < q.barrel + (q.single && step < 0 ? 0.646 : 1.17); i++) {
          assert.ok(f.clear(p.x, p.z))
          if (Math.abs(p.z) < q.barrel) assert.equal(stoop(q, p), 1)
          f.move(p, 0, step * 0.08)
        }
        assert.ok(step * p.z > q.barrel + 0.64)
      }
    }
  assert.equal(count, 23)
})
test('Every ordered pair of machine spaces can be walked entirely on the tank top', () => {
  for (const a of sections)
    for (const b of sections)
      if (a !== b)
        for (const step of [0.061, 0.153]) walk(a.n, b.n, { ...floors[a.n].spawn }, floors[b.n].spawn, step)
})
test('The full plant supports continuous out-and-back walking, including the narrow K doorway', () => {
  const root = new Group(),
    ticks = [],
    camera = new PerspectiveCamera()
  const tank = tankTop(root, ticks, 'engine')
  for (const step of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const { floor, plan } = tank.current
      const d = step === 1 ? plan.end : plan.aft
      const index = plan.n + step
      const { x, r } = throat(Math.max(plan.n, index))
      for (const side of [-1, 1]) assert.equal(floor.clear(x + side * (r - 0.201), d), false)
      const p = { x: x + step * (r - 0.28), z: d - step * 0.063, yaw: step * 1.09, pitch: 0.48 }
      assert.ok(floor.clear(p.x, p.z))
      assert.ok(tank.headroom(p) > 0.15)
      floor.move(p, -0.019 * step, 0.106 * step)
      const eye = { ...p, z: p.z + plan.origin }
      const dest = tank.cross(floor, p)
      assert.equal(dest?.plan.n, index)
      assert.ok(dest.floor.clear(p.x, p.z))
      camera.position.set(p.x, 1.47, p.z)
      ticks.forEach((fn) => fn(33, 0.015))
      tank.present(camera, 0.015)
      assert.ok(Math.abs(eye.z - camera.position.z) < 1e-9)
      assert.equal(eye.x, camera.position.x)
      assert.equal(eye.pitch, p.pitch)
      assert.equal(eye.yaw, p.yaw)
      assert.ok(root.children.filter((c) => c.isGroup).length <= 3)
    }
  }
  release(root)
})
test('Each of the 159 furnace doors can be approached, selected and left on foot', () => {
  let count = 0
  const root = new Group()
  const tank = tankTop(root, [], 'boilers')
  for (const { n, gate } of sections.slice(1)) {
    const { node } = tank.focus('boilers', gate)
    for (const door of node.userData.fireboxes.mouths) {
      const p = {
        x: door.x,
        z: door.z + door.side * (n === 1 ? 1.041 : 1.31),
        pitch: Math.atan2(door.y - 1.633, n === 1 ? 1.041 : 1.31),
        yaw: door.side === 1 ? 0 : Math.PI,
      }
      assert.ok(floors[n].clear(p.x, p.z), 'blocked in ' + n + ' ' + door.key)
      assert.equal(scotchAction(p, node)?.target, door.key)
      walk(n, n, { ...floors[n].spawn }, p)
      walk(n, n, { ...p }, floors[n].spawn)
      count++
    }
  }
  assert.equal(count, 159)
  release(root)
})
