import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { approach } from '../src/pilot.ts'
import { salonWaltz } from '../src/salonWaltz.ts'
import { gangway } from '../src/saloonDoors.ts'
import { hallId } from '../src/manifest.ts'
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
const reception = () => {
  const root = new Group(),
    ticks = []
  const f = interior(root, place('reception'), ticks)
  return { root, ticks, f }
}

test('a visitor can walk past both sides of the uptake and use each of the four doors', () => {
  const { root, f } = reception()
  const p = { ...f.spawn }
  const to = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-5, JSON.stringify({ x, z, p }))
  }
  const see = (yaw, target) => {
    const action = approach('reception', { ...p, yaw }, undefined, undefined, new Set(), '')
    assert.equal(action?.kind, 'passage')
    assert.equal(action?.target, target)
    assert.equal(action?.near, true)
  }
  for (const s of [-1, 1]) {
    to(0, 3.133)
    to(s * 3.78, 3.133)
    to(s * 3.78, -7.52)
    see(0, 'dining')
    to(s * 3.78, 3.133)
    to(0, 3.133)
  }
  to(3.5, 3.133)
  to(3.5, 7.54)
  see(Math.PI, 'stairs')
  to(0, 7.54)
  see(Math.PI, 'stairs')
  to(gangway, 7.54)
  see(Math.PI, hallId(4))
  for (const x of [-2.31, 0, 2.31]) assert.equal(f.clear(x, -2.91), false)
  release(root)
})

test('every seat in the reception room has a selectable clear approach', () => {
  const { root, f } = reception()
  const unreachable = []
  for (const seat of f.seats) {
    // Another guest sits there.
    if (seat.taken) continue
    let found = false
    for (let a = 0; a < 72 && !found; a++) {
      const yaw = (a * Math.PI) / 36
      for (let distance = 0.575; distance < 1.81 && !found; distance += 0.084) {
        const x = seat.x + Math.sin(yaw) * distance,
          z = seat.z + Math.cos(yaw) * distance
        if (f.clear(x, z) && f.seatAt({ x, z, yaw, pitch: -0.376 }) === seat) found = true
      }
    }
    if (!found) unreachable.push(seat)
  }
  assert.deepEqual(unreachable, [])
  assert.ok(f.seats.length >= 64)
  if (process.env.SURFACES) {
    let meshes = 0,
      instances = 0,
      triangles = 0
    root.traverse((o) => {
      if (o.isMesh) {
        meshes++
        instances += o.count || 1
        triangles += ((o.count || 1) * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
      }
    })
    console.log({ seats: f.seats.length, meshes, instances, triangles })
  }
  release(root)
})

test('the piano moves all chromatic key types with the audio clock and releases on standing', async (t) => {
  const { root, ticks, f } = reception()
  const white = root.getObjectByName('Untertasten'),
    black = root.getObjectByName('Obertasten')
  assert.equal(white.count, 52)
  assert.equal(black.count, 36)
  assert.notDeepEqual(salonWaltz(0), salonWaltz(1))
  const bench = f.seats.find((q) => Math.abs(q.x + 11.817) < 0.01 && Math.abs(q.z + 5.077) < 0.02)
  assert.ok(bench)
  let starts = 0,
    stops = 0,
    loads = 0
  const target = {
    connect(o) {
      return o
    },
    start() {
      starts++
    },
    stop() {
      stops++
    },
    playbackRate: {},
    gain: { setValueAtTime() {}, setTargetAtTime() {} },
  }
  const ctx = {
    currentTime: 0,
    createGain: () => target,
    createBufferSource: () => target,
    decodeAudioData: async () => ({}),
  }
  const sound = { enabled: true, ctx, mix: target, wake() {} }
  t.mock.method(globalThis, 'fetch', async () => {
    loads++
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) }
  })
  const use = (seat) => root.userData.piano(seat, sound)
  await use(f.seats[0])
  assert.equal(loads, 0)
  const loading = use(bench)
  await use(undefined)
  await loading
  assert.equal(starts, 0)
  await use(bench)
  assert.equal(loads, 5)
  assert.equal(starts, salonWaltz(0).length)
  const pressed = (m, y) => m.instanceMatrix.array.some((p, j) => j % 16 === 13 && p < y - 0.006)
  ctx.currentTime = 0.151
  ticks.forEach((update) => update(0.151, 0.02))
  assert.ok(pressed(black, 0.784))
  assert.ok(pressed(white, 0.758))
  await use(undefined)
  assert.equal(pressed(black, 0.784), false)
  assert.equal(pressed(white, 0.758), false)
  assert.equal(stops, 2 * starts)
  sound.enabled = false
  await use(bench)
  assert.equal(starts, salonWaltz(0).length)
  release(root)
})
