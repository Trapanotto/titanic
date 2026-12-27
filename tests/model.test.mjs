import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places, decks, adjacent, levels } from '../src/catalog.ts'
import { crossWell } from '../src/landings.ts'
import { Floor } from '../src/walk.ts'
import { filmFrame, duration, shots } from '../src/sequence.ts'
import { weatherDeck, beam, makeVessel } from '../src/hull.ts'
import { approach } from '../src/pilot.ts'
import { encounter } from '../src/encounters.ts'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { windowViews } from '../src/throughGlass.ts'
import { deckBays } from '../src/deckBays.ts'
import { passage } from '../src/passages.ts'
import { hallId } from '../src/manifest.ts'
import {
  Group,
  Scene,
  Matrix4,
  Box3,
  PerspectiveCamera,
  Raycaster,
  MeshDepthMaterial,
  Texture,
  HemisphereLight,
  DirectionalLight,
  Vector3,
} from 'three'
import { doorView } from '../src/doorView.ts'
import { leafModel } from '../src/gateLeaf.ts'
import { solidShadow } from '../src/stableShadow.ts'

// Texture sources are immaterial to geometry tests. Real WebGL and image decoding run in journey.mjs.
globalThis.Image = class {
  width = 1200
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

test('opaque depth passes ignore colour textures but preserve alpha-tested silhouettes', () => {
  const depth = new MeshDepthMaterial()
  const texture = new Texture()
  for (const alpha of [0, 0.5, 0]) {
    depth.alphaTest = alpha
    depth.map = depth.alphaMap = texture
    solidShadow(null, null, null, null, null, depth)
    assert.equal(depth.map, alpha ? texture : null)
    assert.equal(depth.alphaMap, depth.map)
  }
})

test('returning to a cabin reuses its fittings, seats and switch state without duplicating obstacles', () => {
  const root = new Group(),
    off = new Set(),
    taps = new Set()
  const tour = passage(root, 1, off, new Set(), taps)
  const floor = tour.initial
  const cabins = deckBays.filter((b) => b.deck === 1 && b.room?.kind === 'class1').map((b) => b.room)
  assert.ok(cabins.length > 8)
  const enter = (c) => {
    const p = { x: c.x, z: c.z + c.dir, yaw: c.dir === 1 ? Math.PI : 0, pitch: 0 }
    assert.equal(tour.update(1, p, 0.5).current, c)
    return floor.seats
  }
  const c = cabins[0],
    seats = enter(c)
  assert.ok(seats.length)
  enter(cabins[1])
  const count = floor.blocks.length
  assert.equal(enter(c), seats)
  off.add(c.key)
  const night = enter(c)
  assert.notEqual(night, seats)
  taps.add(c.key)
  assert.notEqual(enter(c), night)
  off.clear()
  taps.clear()
  assert.equal(enter(c), seats)
  assert.equal(floor.blocks.length, count)
  for (const cabin of cabins.slice(1, 9)) enter(cabin)
  assert.notEqual(enter(c), seats)
  release(root)
})

test('deck windows keep their real interiors between visits and respond to cabin switches', () => {
  const bay = deckBays.find((b) => b.room?.kind === 'class1')
  const eye = new PerspectiveCamera(45, 1, 0.044, 200)
  const off = new Set(),
    fixtures = { off, taps: new Set(), extra: new Set() }
  const renderer = {
    domElement: { height: 900 },
    getRenderTarget: () => null,
    setRenderTarget() {},
    render(scene) {
      this.seen = scene
    },
  }
  const views = windowViews(
    renderer,
    new Scene(),
    fixtures,
    new Group(),
    new DirectionalLight(),
    new HemisphereLight(),
  )
  eye.position.set(bay.x, bay.y, bay.z + bay.side * 0.97)
  eye.lookAt(bay.x, bay.y, bay.z)
  const visit = (time) => {
    views.draw('orbit', eye, time, 0, true)
    renderer.seen = null
    views.draw('promenade', eye, time, 0, true)
    assert.ok(renderer.seen)
    return renderer.seen
  }
  const first = visit(0)
  assert.equal(first, visit(12))
  off.add(bay.id)
  assert.notEqual(first, visit(13))
})

test('portholes are glazed through the entire leaf on both sides, with a solid surround', () => {
  for (const style of ['deck', 'utility', 'iron']) {
    const leaf = new Group()
    leafModel(style).bake(leaf)
    leaf.updateMatrixWorld()
    const y = style === 'iron' ? 1.609 : 1.498
    for (const side of [-1, 1]) {
      const shoot = (x) =>
        new Raycaster(new Vector3(x, y, side), new Vector3(0, 0, -side)).intersectObject(leaf)
      const pane = shoot(0.57)
      assert.ok(
        pane.length &&
          pane.every((hit) => hit.object.material.transparent && !hit.object.material.depthWrite),
        style,
      )
      assert.ok(
        shoot(0.155).some((hit) => !hit.object.material.transparent),
        style,
      )
    }
  }
})

test('the complete tour cycles in both directions, every level is represented', () => {
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
  assert.equal(levels.length, decks.length)
  for (let i = 0; i < decks.length; i++) assert.ok(places.some((p) => p.deck === i))
  for (const p of places) {
    assert.equal(adjacent(adjacent(p.id, 1).id, -1), p)
    assert.ok(p.width > 0 && p.length > 0 && p.height > 2)
  }
})
test('movement slides along walls, even on long frames', () => {
  const f = new Floor(30, 12)
  f.add(0, 0, 0.02, 12)
  const p = { x: -4, z: 0 }
  f.move(p, 11, 3)
  assert.ok(p.x < -0.24 && Math.abs(p.z - 3) < 0.0001 && f.clear(p.x, p.z))
})
test('a complete film is seekable and all lens and hull values remain finite', () => {
  assert.equal(shots.length, 12)
  let last = filmFrame(0)
  for (let i = 0; i <= duration * 60; i++) {
    const t = i / 60,
      pose = filmFrame(t)
    for (const v of Object.values(pose).flat()) assert.ok(Number.isFinite(v))
    for (const half of ['bow', 'stern'])
      for (let i = 0; i < 4; i++) assert.ok(Math.abs(last[half][i] - pose[half][i]) < 0.5)
    if (t < 55) assert.deepEqual(pose.bow, pose.stern)
    assert.ok(pose.power >= 0 && pose.power <= 1)
    last = pose
  }
  assert.ok(last.stern[0] < -140)
  assert.equal(last.fade, 1)
  assert.deepEqual(filmFrame(67), filmFrame(67))
})
test('the body and the davits have the intended counts and projection', () => {
  const w = makeVessel(new Scene())
  assert.equal(w.boats.length, 16)
  // Check actual meshes, on both sides of the hull split, including the
  // folding roof sections. Only the planking may reach the walking surface.
  w.ship.updateMatrixWorld(true)
  const matrix = new Matrix4(),
    box = new Box3()
  const planks = [0, 0]
  w.ship.traverse((mesh) => {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix.premultiply(mesh.matrixWorld))
      if (box.max.z - box.min.z < 16 || box.max.y - box.min.y > 0.24) continue
      for (const deck of [0, 1]) {
        const gap = levels[deck] - box.max.y
        if (Math.abs(gap) < 0.001) planks[deck]++
        else if (gap > 0) assert.ok(gap > 0.035, 'roof clearance ' + gap)
      }
    }
  })
  assert.deepEqual(planks, [2, 2])
  assert.equal(w.stacks.length, 4)
  assert.ok(beam(0) * 2 > 28 && beam(0) * 2 < 28.2)
  assert.ok(beam(133) < 1 && beam(-134) < 2.5)
  for (const id of ['boat', 'fore', 'promenade']) {
    const f = weatherDeck(id),
      p = { ...f.spawn }
    assert.ok(f.clear(p.x, p.z))
    f.move(p, id === 'fore' ? -3 : 3, 0)
    assert.ok(Math.abs(p.x - f.spawn.x) > 2.9)
  }
})
test('the promenade stays in the sash from the open doorway through the return trip', () => {
  const scene = new Scene(),
    eye = new PerspectiveCamera(68, 1.4, 0.044, 5400)
  const ship = new Group(),
    gang = new Group(),
    sun = new DirectionalLight(),
    fill = new HemisphereLight()
  ship.visible = false
  scene.add(ship, gang, sun, fill)
  let draws = 0
  let viewport
  const outsideEye = new PerspectiveCamera()
  const renderer = {
    getDrawingBufferSize: (v) => v.set(1024, 720),
    getRenderTarget: () => null,
    setRenderTarget: (target) => {
      if (target) viewport = target.viewport.clone()
    },
    getClearAlpha: () => 1,
    setClearAlpha: () => {},
    render: (scene, cam) => {
      assert.ok(ship.visible && !gang.visible)
      outsideEye.copy(cam)
      draws++
    },
  }
  const views = windowViews(
    renderer,
    scene,
    { off: new Set(), taps: new Set(), extra: new Set() },
    ship,
    sun,
    fill,
  )
  const hall = passage(gang, 1, new Set(), new Set())
  for (const bay of deckBays.filter((b) => b.room?.kind === 'class1')) {
    const c = bay.room
    const yaw = c.dir === 1 ? Math.PI : 0
    for (const depth of [-1.89, -0.32, 0.27, 1.4, 0.09, -0.73, -1.96]) {
      const view = { x: c.x + 0.13, z: c.z + c.dir * depth, yaw, pitch: 0 }
      const { current } = hall.update(c.deck, view, 0.3)
      assert.equal(!!current, depth > 0.06)
      assert.equal(hall.furnished, c)
      eye.position.set(view.x, bay.y, view.z)
      eye.rotation.set(0, yaw, 0)
      draws = 0
      views.draw(hallId(c.deck), eye, 0, 0.01, true, hall.furnished, () => {})
      assert.ok(draws > 0)
      assert.ok(!ship.visible && gang.visible)
      const pane = scene.children.find((o) => o.visible && o.name === 'Deckblick · ' + c.key)
      assert.ok(pane)
      const point = new Vector3(c.x, bay.y, bay.z + bay.side * 0.19).project(outsideEye)
      // The narrow remote frustum fills just the window's sub-viewport.
      // Compare its physical pixel position in the complete texture.
      point.x = (viewport.x * 2 + (1 + point.x) * viewport.z) / 1024 - 1
      point.y = (viewport.y * 2 + (1 + point.y) * viewport.w) / 720 - 1
      const center = pane.position.clone().project(eye)
      assert.ok(Math.abs(point.x - center.x) < 0.00001)
      assert.ok(Math.abs(point.y - center.y) < 0.00001)
    }
  }
  release(gang)
})
test('side passages and open deck doors do not build a second unseen landing', () => {
  const root = new Group()
  const network = passage(root, 1, new Set(), new Set())
  const step = (x, z) => network.update(0, { x, z, yaw: 0, pitch: 0 }, 0.6)
  const decks = () =>
    root.children
      .filter((o) => o.userData.section)
      .map((o) => levels.indexOf(o.position.y))
      .sort()
  step(-62.5, 6)
  step(38.36, 6.4)
  step(33.6, 5.32)
  assert.deepEqual(decks(), [0, 1])
  step(33.6, 1.31)
  assert.deepEqual(decks(), [0, 1, 2])
  const lower = root.children.find((o) => o.userData.section && o.position.y === levels[2])
  assert.ok(!lower.visible)
  network.update(1, { x: 29.9, z: 1.31, yaw: 0, pitch: 0 }, 1 / 60)
  assert.ok(lower.visible)
  assert.deepEqual(decks(), [0, 1, 2])
  release(root)
})
test('the uphill approach prepares only the landing above the next flight', () => {
  const root = new Group()
  const network = passage(root, 3, new Set(), new Set())
  network.update(3, { x: -56.6, z: 1.31, yaw: 0, pitch: 0 }, 0.6)
  const sections = root.children.filter((o) => o.userData.section)
  assert.deepEqual(sections.map((o) => levels.indexOf(o.position.y)).sort(), [1, 2, 3, 4])
  assert.deepEqual(
    sections.filter((o) => !o.visible).map((o) => levels.indexOf(o.position.y)),
    [1],
  )
  release(root)
})
test('only the exterior view through a closed deck porthole skips neighbouring decks', () => {
  const root = new Group()
  const network = passage(root, 0, new Set(), new Set())
  const eye = { x: 38.36, y: 1.6, z: 10.54, yaw: 0, pitch: 0 }
  const door = doorView({}, new Scene())
  const link = { gate: { target: 'boat' }, fromHall: false, here: { x: eye.x, z: 7.332, yaw: 0 } }
  assert.ok(door.closedPorthole(link))
  assert.ok(!door.closedPorthole({ ...link, fromHall: true }))
  const peek = () => {
    network.update(0, eye, 1 / 60, door.closedPorthole(link))
    return root.children.some((o) => o.isGroup && o.position.y === levels[1] && o.visible)
  }
  assert.equal(peek(), false)
  door.aperture(link, { ...eye, z: 8.25 }, 1 / 60)
  assert.ok(!door.closedPorthole(link))
  assert.equal(peek(), true)
  door.aperture(link, eye, 1)
  assert.equal(peek(), false)
  release(root)
})
test('a door behind the viewer does not request a render of the destination', () => {
  const source = new Group(),
    scene = new Scene(),
    camera = new PerspectiveCamera(68, 1.33, 0.044, 5400)
  const door = doorView({}, scene)
  scene.add(source)
  const link = { fromHall: true, here: { x: 0, z: 0, yaw: 0 } }
  camera.position.set(0, 1.63, 1.5)
  assert.ok(door.visible(link, source, 0, camera))
  camera.rotation.y = Math.PI
  assert.equal(door.visible(link, source, 0, camera), false)
  camera.rotation.y = 0
  camera.position.x = 4
  assert.equal(door.visible(link, source, 0, camera), false)
  source.position.x = 4
  assert.ok(door.visible(link, source, 0, camera))
})
test('each interior has finite geometry, headroom and an accessible approach', () => {
  for (const p of places) {
    if (['boat', 'fore', 'promenade', 'suite'].includes(p.id)) continue
    const root = new Group(),
      updates = []
    const f = interior(root, p, updates)
    const start = f.spawn
    assert.ok(f.clear(start.x, start.z), p.id)
    const walks = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([x, z]) => {
      const v = { ...start }
      f.move(v, x, z)
      return Math.hypot(v.x - start.x, v.z - start.z)
    })
    assert.ok(Math.max(...walks) > 0.44, p.id + ' lacks space')
    for (const u of updates) u(16, 0.016)
    root.updateMatrixWorld(true)
    root.traverse((m) => {
      assert.ok(m.matrixWorld.elements.every(Number.isFinite), p.id)
      if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite), p.id)
    })
    if (p.id === 'stairs') {
      const v = { ...start }
      f.move(v, 1, 0)
      f.move(v, 0, -5.5)
      const turn = crossWell(f, v)
      turn.move(v, 0, -3.6)
      assert.equal(turn.height(v.x, v.z), 1.65)
      turn.move(v, 2.5, 0)
      turn.move(v, 0, 4.1)
      const boat = crossWell(turn, v)
      assert.equal(boat.tier, -1)
      boat.move(v, 0, 5.42)
      assert.ok(boat.height(v.x, v.z) > 3.2)
      boat.move(v, -3.5, 0)
      assert.equal(
        approach(p.id, { ...v, yaw: Math.PI }, undefined, undefined, new Set(), '', boat.tier)?.target,
        'hall0',
      )
    }
    release(root)
  }
})
test('each conversation points to a valid station', () => {
  for (const { id } of places)
    for (const role of ['officer', 'lady', 'guest', 'steward', 'worker'])
      for (const night of [false, true]) {
        const { target } = encounter(id, role, night)
        assert.ok(places.some((p) => p.id === target))
      }
})
