import test from 'node:test'
import assert from 'node:assert/strict'
import { Physics } from '../src/core/physics.ts'

const floor = (p, x0, x1, z0, z1, y0 = 0, y1 = y0, axis = 'x', sound = 'wood') => p.floor({ x0, x1, z0, z1, y0, y1, axis, sound })
const wall = (p, ax, az, bx, bz, y0 = 0, y1 = 3) => p.wall({ ax, az, bx, bz, y0, y1 })
const box = (p, x0, x1, z0, z1, y0 = 0, y1 = 1) => p.box({ x0, x1, z0, z1, y0, y1 })
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`)
/** Walk in frames like the game does. */
const walk = (p, pos, vx, vz, secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) p.move(pos, vx * dt, vz * dt); return pos }

test('walks freely on an open floor, across grid cells and below zero', () => {
  const p = new Physics(), b = { x: -15, y: 0, z: -3 }
  floor(p, -20, 20, -20, 20)
  p.move(b, 30, 6)
  near(b.x, 15); near(b.z, 3); near(b.y, 0)
})

test('never leaves the floor and slides along its edge', () => {
  const p = new Physics(), b = { x: 0, y: 0, z: 0 }
  floor(p, -5, 5, -5, 5)
  walk(p, b, 3, 1, 4)
  assert.ok(b.x <= 5 && b.x > 4.9, `x ${b.x}`)
  near(b.z, 4, 0.05)
  walk(p, b, 3, 3, 4)
  assert.ok(b.x <= 5 && b.z <= 5)
})

test('stops in front of a wall and slides along it', () => {
  const p = new Physics(), b = { x: 0, y: 0, z: 0 }
  floor(p, -10, 10, -10, 10); wall(p, 3, -10, 3, 10)
  walk(p, b, 2.7, 1.35, 3)
  near(b.x, 3 - p.radius, 1e-3); near(b.z, 4.05, 0.1)
})

test('slides along slanted walls', () => {
  const p = new Physics(), b = { x: 0, y: 0, z: 0 }
  floor(p, -10, 10, -10, 10); wall(p, 0, 3, 6, -3)
  walk(p, b, 2, 0, 3)
  // Distance to the wall line x + z = 3.
  assert.ok((3 - b.x - b.z) / Math.SQRT2 >= p.radius - 1e-3)
  assert.ok(b.z < -1, `deflected to z ${b.z}`)
})

test('does not pass through walls and boxes at any speed or angle', () => {
  const p = new Physics()
  floor(p, -30, 30, -30, 30)
  wall(p, -4, -4, 4, -4); wall(p, 4, -4, 4, 4); wall(p, 4, 4, -4, 4); wall(p, -4, 4, -4, -4)
  box(p, 1, 1.6, -1, 1)
  for (let i = 0; i < 360; i += 7) for (const step of [0.05, 0.4, 3, 25]) {
    const b = { x: -1, y: 0, z: 0 }, a = (i * Math.PI) / 180
    for (let k = 0; k < 12; k++) {
      p.move(b, Math.cos(a) * step, Math.sin(a) * step)
      assert.ok(Math.abs(b.x) < 4 && Math.abs(b.z) < 4, `escaped at ${i}°, step ${step}: ${b.x}, ${b.z}`)
      assert.ok(!(b.x > 1 && b.x < 1.6 && Math.abs(b.z) < 1), `inside the box at ${i}°, step ${step}`)
    }
  }
})

test('is not squeezed through a corner', () => {
  const p = new Physics(), b = { x: 0, y: 0, z: 0 }
  floor(p, -10, 10, -10, 10); wall(p, 3, -10, 3, 3); wall(p, -10, 3, 3, 3)
  walk(p, b, 4.4, 4.4, 5)
  assert.ok(b.x <= 3 && b.z <= 3, `${b.x}, ${b.z}`)
})

test('a door of 1.1 m lets the player through, a gap of 0.4 m does not', () => {
  for (const [gap, open] of [[1.1, true], [0.4, false]]) {
    const p = new Physics(), b = { x: 0, y: 0, z: 0 }
    floor(p, -10, 10, -10, 10); wall(p, 3, -10, 3, -gap / 2); wall(p, 3, gap / 2, 3, 10)
    walk(p, b, 2.7, 0, 3)
    assert.equal(b.x > 5, open, `gap ${gap}: x ${b.x}`)
  }
})

test('doors that are switched off no longer block', () => {
  const p = new Physics(), b = { x: 0, y: 0, z: 0 }
  floor(p, -10, 10, -10, 10)
  const w = wall(p, 2, -10, 2, 10), x = box(p, 4, 5, -10, 10)
  walk(p, b, 2.7, 0, 3); assert.ok(b.x < 2)
  w.off = x.off = true
  walk(p, b, 2.7, 0, 3); assert.ok(b.x > 7)
})

test('steps over low sills, not over furniture, and under what hangs high enough', () => {
  const p = new Physics()
  floor(p, -10, 10, -10, 10)
  box(p, 2, 2.3, -10, 0, 0, 0.4); box(p, 2, 2.3, 0, 10, 0, 0.8); box(p, -2.3, -2, -10, 10, 1.5, 2); box(p, -5, -4.7, -10, 10, 2.1, 2.5)
  assert.ok(walk(p, { x: 0, y: 0, z: -4 }, 2.7, 0, 2).x > 4)
  assert.ok(walk(p, { x: 0, y: 0, z: 4 }, 2.7, 0, 2).x < 2)
  assert.ok(walk(p, { x: 0, y: 0, z: 4 }, -2.7, 0, 2).x > -2)
  assert.ok(walk(p, { x: -3, y: 0, z: 4 }, -2.7, 0, 2).x < -6)
})

test('ramps lead up and down along both axes', () => {
  const p = new Physics()
  floor(p, -5, 0, -2, 2, 0); floor(p, 0, 5, -2, 2, 0, 3.2); floor(p, 5, 10, -2, 8, 3.2); floor(p, 5, 10, 8, 12, 3.2, 0, 'z')
  const b = { x: -2, y: 0, z: 0 }
  p.move(b, 4.5, 0); near(b.x, 2.5); near(b.y, 1.6, 1e-3)
  walk(p, b, 2.7, 0, 1.6); near(b.y, 3.2)
  walk(p, b, 0, 2.7, 4); near(b.y, Physics.heightOn(p.floors[3], b.x, b.z), 1e-6); assert.ok(b.y < 2.4 && b.y > 0, `y ${b.y}`)
  const c = { x: 6, y: 3.2, z: 0 }
  walk(p, c, -2.7, 0, 4); near(c.y, 0); assert.ok(c.x < 0)
})

test('decks above each other stay apart', () => {
  const p = new Physics()
  floor(p, -10, 10, -5, 5, 0, 0, 'x', 'carpet'); floor(p, -10, 10, -5, 5, 3.2)
  const low = { x: -8, y: 0, z: 0 }, high = { x: -8, y: 3.2, z: 0 }
  walk(p, low, 4.4, 0, 3); walk(p, high, 4.4, 0, 3)
  near(low.y, 0); near(high.y, 3.2)
  assert.equal(p.ground(0, 0, 0).floor.sound, 'carpet')
  assert.equal(p.ground(0, 0, 3.2).floor.sound, 'wood')
  // Walls of one deck do not concern the other.
  wall(p, 0, -5, 0, 5, 3.2, 6)
  assert.ok(walk(p, { x: -4, y: 0, z: 0 }, 4.4, 0, 2).x > 3)
  assert.ok(walk(p, { x: -4, y: 3.2, z: 0 }, 4.4, 0, 2).x < 0)
})

test('high edges are safe, small drops are taken', () => {
  const p = new Physics()
  floor(p, -5, 0, -5, 5, 3); floor(p, 0, 5, -5, 5, 0); floor(p, -5, 0, 5, 10, 2.2)
  const b = walk(p, { x: -2, y: 3, z: 0 }, 4, 0, 2)
  assert.ok(b.x <= 0); near(b.y, 3)
  const c = walk(p, { x: -2, y: 3, z: 3 }, 0, 4, 1)
  assert.ok(c.z > 5); near(c.y, 2.2)
  // Too high to climb back.
  assert.ok(walk(p, c, 0, -4, 2).z >= 5)
})

test('ground is null beside the ship', () => {
  const p = new Physics()
  floor(p, 0, 5, 0, 5)
  assert.equal(p.ground(5.1, 2, 0), null)
  assert.equal(p.ground(500, 2, 0), null)
  assert.equal(p.ground(2, 2, -1), null)
})
