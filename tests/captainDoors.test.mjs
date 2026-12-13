import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Raycaster, Vector3 } from 'three'
import { levels } from '../src/catalog.ts'
import { materials, release } from '../src/craft.ts'
import { captainLink } from '../src/captainDoors.ts'
import { layouts } from '../src/manifest.ts'
import { Navigator } from '../src/navigator.ts'
import { cabinLeaf, floorPlan, localRoom, passage, roomWalls } from '../src/passages.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

const linked = ['Schlafzimmer des Kapitäns', 'Kapitänskajüte'].map((title) =>
  captainLink(layouts[0].find((c) => c.title === title)),
)
function observer(c, depth) {
  return { x: c.x, z: c.z + c.dir * depth, yaw: c.dir === 1 ? Math.PI : 0, pitch: 0 }
}

function visible(root, x, z, dx, y = 1.68) {
  root.updateMatrixWorld(true)
  const ray = new Raycaster(
    new Vector3(x, levels[0] + y, z),
    new Vector3(Math.sign(dx), 0, 0),
    0,
    Math.abs(dx),
  )
  return !ray.intersectObject(root, true).length
}

test('both skins and the map open at the same jamb, and isolated window previews retain the closed leaf', () => {
  const plan = floorPlan(0)
  assert.equal(layouts[0].filter((c) => captainLink(c)).length, 4)
  for (const link of linked) {
    assert.ok(plan.clear(link.x, link.z))
    assert.ok(!plan.clear(link.x, link.z - 0.73))
    assert.ok(!plan.clear(link.x, link.z + 0.73))
    for (const c of link.rooms) {
      assert.equal(captainLink(c), link)
      assert.ok(Math.abs((link.z - c.z) * c.dir - 1.5) < 1e-6)
      assert.ok(Math.abs(Math.abs(link.x - c.x) - c.w / 2) < 1e-6)
      const root = new Group()
      root.position.set(c.x, levels[0], c.z)
      root.rotation.y = c.dir === 1 ? Math.PI : 0
      roomWalls(c, cabinLeaf(0)).bake(root)
      assert.ok(!visible(root, c.x, link.z, 2 * (link.x - c.x)), c.title)
      // Sample across the lintel and both wall pieces. The gilded panels
      // must retain the same density as an uninterrupted cabin wall.
      const direction = new Vector3(Math.sign(link.x - c.x), 0, 0)
      const depths = [0.52, 1.5, 3.83]
      const uv = depths.map((depth) => {
        const eye = new Vector3(c.x, levels[0] + 2.32, c.z + c.dir * depth)
        return new Raycaster(eye, direction).intersectObject(root, true)[0].uv
      })
      for (const [i, point] of uv.entries()) {
        assert.ok(Math.abs(point.y * 2.54 - 2.32) < 1e-5)
        assert.ok(Math.abs(Math.abs(point.x - uv[0].x) * 4.59 - (depths[i] - depths[0])) < 1e-5)
      }
      release(root)
    }
  }
})

test('the same hinged door, both furnished rooms, taps, mirrors and lights survive a crossing', () => {
  const root = new Group()
  const off = new Set()
  const tour = passage(root, 0, off, new Set())
  const f = tour.initial
  for (const link of linked) {
    const [host, other] = link.rooms
    const leaf = root.getObjectByName(host.title + ' · Verbindungstür')
    const pivot = leaf.position.clone()
    const closed = leaf.rotation.y
    assert.ok(!f.clear(link.x, link.z))
    assert.ok(!visible(root, host.x, link.z, other.x - host.x))
    const outside = observer(host, -0.71)
    tour.update(0, outside, 0.09)
    assert.ok(leaf.rotation.y > closed && leaf.rotation.y < closed + Math.PI / 2)
    const latch = leaf.localToWorld(new Vector3(0.936, 1, 0))
    assert.ok(!f.clear(latch.x, latch.z))
    tour.update(0, outside, 0.3)
    assert.ok(Math.abs(leaf.rotation.y - closed - Math.PI / 2) < 1e-6)
    const p = observer(host, 1.5)
    assert.equal(tour.update(0, p, 0.016).current, host)
    const base = leaf.parent
    const furniture = base.children.at(-1)
    const mirrorCount = furniture.children.filter((o) => o.userData.lookingGlass).length
    assert.equal(mirrorCount, host.dir === -1 ? 1 : 0)
    const fixtures = () =>
      root.children.filter((o) => o.isLight).map((o) => [...o.position.toArray(), o.intensity])
    const lights = fixtures()
    const count = f.blocks.length
    assert.ok(f.clear(link.x, link.z))
    assert.ok(f.clear(latch.x, latch.z))
    for (const c of [other, host]) {
      assert.ok(visible(root, p.x, link.z, c.x - p.x), c.title)
      assert.ok(!visible(root, p.x, link.z, c.x - p.x, 2.24), 'solid lintel')
      assert.ok(!visible(root, p.x, link.z - 0.71, c.x - p.x), 'solid forward jamb')
      assert.ok(!visible(root, p.x, link.z + 0.71, c.x - p.x), 'solid back jamb')
      f.move(p, c.x - p.x, 0)
      assert.ok(Math.abs(p.x - c.x) < 1e-6, c.title)
      assert.equal(tour.update(0, p, 0.017).current, c)
      assert.equal(base.children.at(-1), furniture)
      assert.equal(f.blocks.length, count)
      assert.deepEqual(fixtures(), lights)
      assert.deepEqual(leaf.position, pivot)
      assert.ok(Math.abs(leaf.rotation.y - closed - Math.PI / 2) < 1e-6)
    }
    off.add(other.key)
    tour.update(0, p, 0.017)
    assert.notDeepEqual(fixtures(), lights)
    off.clear()
    tour.taps.add(host.key)
    tour.update(0, p, 0.017)
    assert.equal(count, f.blocks.length)
    assert.deepEqual(fixtures(), lights)
    const away = { ...outside, x: host.x + 10 }
    tour.update(0, away, 1)
    tour.update(0, away, 1)
    assert.equal(leaf.rotation.y, closed)
    assert.ok(!f.clear(link.x, link.z))
  }
  release(root)
})

test('guidance crosses both interior doors in both directions without entering the passage', () => {
  const root = new Group()
  const tour = passage(root, 0, new Set(), new Set())
  const f = tour.initial
  for (const link of linked)
    for (const from of link.rooms) {
      const to = link.rooms.find((c) => c !== from)
      for (const depth of [0.68, 1.5, 2.24]) {
        const p = observer(from, depth)
        const nav = new Navigator(to)
        assert.equal(tour.update(0, p, 0.016).current, from)
        for (let frame = 0; frame < 110 && localRoom(0, p) !== to; frame++) {
          const instruction = nav.next('hall0', f, p)
          assert.ok(instruction)
          const dx = instruction.toward.x - p.x,
            dz = instruction.toward.z - p.z
          const step = Math.min(1, 0.081 / Math.hypot(dx, dz))
          f.move(p, dx * step, dz * step)
          const { current } = tour.update(0, p, 1 / 60)
          assert.ok(link.rooms.includes(current))
          assert.ok(f.clear(p.x, p.z))
        }
        assert.equal(localRoom(0, p), to)
        assert.ok(Math.abs(p.z - link.z) < 0.315)
      }
    }
  release(root)
})
