import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, Group, Raycaster, Vector3 } from 'three'
import { Craft, dayglass, materials, release } from '../src/craft.ts'
import { fit } from '../src/fitout.ts'
import { lightSource } from '../src/insidePane.ts'
import { roomWalls, passage } from '../src/passages.ts'
import { rooms, layouts } from '../src/manifest.ts'
import { passageSun, windowSun } from '../src/daylight.ts'
import { indexLights } from '../src/passageLight.ts'
import { sidePassage } from '../src/sidePassages.ts'

globalThis.Image = class {
  width = 1200
  async decode() {}
}
globalThis.document = {
  createElement() {
    return { getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }
  },
}
await materials()

const sample = (source) => rooms.find((c) => c.kind === 'class1' && lightSource(c) === source)
test('Daylight passes through the actual pane and its backing, never through the frame', () => {
  for (const source of ['window', 'skylight', 'porthole']) {
    const c = sample(source)
    const k = roomWalls(c)
    fit(c, k, true, () => {})
    const room = new Group()
    k.bake(room)
    room.updateMatrixWorld()
    const top = source === 'skylight'
    const dir = top ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1)
    const cast = (x) => {
      const eye = top ? new Vector3(x, 3, -3.25) : new Vector3(x, 1.64, -5)
      return new Raycaster(eye, dir, 0, 0.74).intersectObject(room).map((hit) => hit.object)
    }
    const center = cast(0.031)
    assert.ok(
      center.some((m) => m.material === dayglass),
      c.key,
    )
    assert.ok(!center.some((m) => m.castShadow), c.key)
    assert.ok(
      cast(0.68).some((m) => m.castShadow),
      c.key,
    )
    release(room)
  }
})

test('Cabin lights are already at full power when the door opens. The switch preserves the sky.', () => {
  const c = sample('window')
  const root = new Group(),
    off = new Set()
  const hall = passage(root, c.deck, off, new Set())
  const lights = root.children.filter((o) => o.isLight)
  const at = (depth) => {
    hall.update(c.deck, { x: c.x, z: c.z + c.dir * depth, yaw: c.dir === 1 ? Math.PI : 0, pitch: 0 }, 1 / 60)
    return lights.map((l) => [l.intensity, ...l.position.toArray()])
  }
  const fromDoor = at(-1.46)
  assert.ok(lights.some((l) => l.isSpotLight && l.castShadow && l.intensity > 0))
  assert.deepEqual(at(0.76), fromDoor)
  assert.deepEqual(at(2.51), fromDoor)
  off.add(c.key)
  const dark = at(1.46)
  assert.equal(dark.filter(([power]) => power > 0).length, 1)
  dayglass.uniforms.night.value = 1
  const night = at(1.46)
  assert.ok(night.some(([power], i) => power > 0 && power < dark[i][0]))
  dayglass.uniforms.night.value = 0
  release(root)
})

test('Cross-passage lighting is drawn from each mounted ceiling lamp', () => {
  const k = new Craft()
  const deck = 0,
    c = layouts[deck].find((r) => r.target === 'boat' && r.side > 0)
  const z = sidePassage(c, k)
  const map = indexLights(k, deck)
  const i = 4 * (map.image.width * 3 + Math.floor((c.x / 256 + 0.5) * map.image.width))
  const row = map.image.data.slice(i, i + 4)
  assert.ok([0, 2].some((u) => Math.abs(row[u] - c.x) < 1e-5 && Math.abs(row[u + 1] - (7.2 + z) / 2) < 1e-5))
})

test('Lower passages receive electric light only. Daylight follows openings and weather.', () => {
  const sun = new DirectionalLight()
  for (const d of [7, 8, 9]) assert.equal(passageSun(sun, d, { x: 0, z: 6 }, undefined, 0), 0)
  for (const id of ['wireless', 'cabin', 'berths', 'bath', 'third']) {
    const room = new Group()
    assert.ok(windowSun(id, room, sun, 0) > 0)
    const clear = sun.intensity
    assert.ok(windowSun(id, room, sun, 1) > 0)
    assert.ok(sun.intensity < clear)
    assert.equal(windowSun(id, room, sun, 2), 0)
  }
})
