import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { PhotoCamera, fieldOf, focalOf } from '../src/photo.ts'
import { Floor } from '../src/walk.ts'

const eye = (x, y, z) => {
  const camera = new PerspectiveCamera(68, 1.6)
  camera.position.set(x, y, z)
  camera.rotation.set(-0.1, 0.7, 0, 'YXZ')
  return camera
}
test('the photo camera begins where the visitor looks and stays in the room', () => {
  const floor = new Floor(8, 10)
  const camera = eye(0, 1.63, 0)
  const photo = new PhotoCamera(camera, floor, false, 0, 7)
  assert.equal(photo.yaw, 0.7)
  assert.ok(Math.abs(fieldOf(photo.focal) - 68) < 1e-9)
  assert.ok(Math.abs(focalOf(fieldOf(85)) - 85) < 1e-9)
  for (const [side, ahead, up] of [
    [1, 0, 0],
    [0, 1, 0],
    [-1, 0, 1],
    [0, -1, -1],
    [1, 1, 1],
  ]) {
    for (let i = 0; i < 1200; i++) photo.fly(1 / 60, side, ahead, up, true)
    const [l, r, a, b] = floor.region
    assert.ok(photo.x > l && photo.x < r && photo.z > a && photo.z < b)
    assert.ok(photo.y > 0.1 && photo.y < 2.4)
  }
})
test('outdoors it neither dives nor leaves the ship behind', () => {
  const photo = new PhotoCamera(eye(10, 20, 0), undefined, false, 3, 42)
  for (let i = 0; i < 3000; i++) photo.fly(1 / 60, 0, 0, -1, true)
  assert.ok(photo.y > 3.8 && photo.y < 6)
  for (let i = 0; i < 6000; i++) photo.fly(1 / 60, 1, 1, 0, true)
  assert.ok(Math.hypot(photo.x - 10, photo.y - 20, photo.z) <= 42)
})

test('still photos settle, refresh late assets and wake on any change', () => {
  const photo = new PhotoCamera(eye(10, 20, 0), undefined, false, 3, 42)
  for (let i = 0; i < 16; i++) assert.ok(photo.needsFrame(i * 10, true, 0))
  assert.equal(photo.needsFrame(649, true, 0), false)
  assert.ok(photo.needsFrame(650, true, 0))
  let now = 660
  for (const key of ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'exposure', 'focal']) {
    photo[key] += 0.01
    for (let i = 0; i < 4; i++) assert.ok(photo.needsFrame(now++, false, 0))
    assert.equal(photo.needsFrame(now++, false, 0), false)
  }
  photo.invalidate()
  assert.ok(photo.needsFrame(now++, false, 0))
  photo.fly(0.1, 1, 0, 0, false)
  for (let i = 0; i < 180; i++) {
    photo.fly(1 / 60, 0, 0, 0, false)
    photo.needsFrame(now++, false, 0)
  }
  assert.equal(photo.needsFrame(now, false, 0), false)
})
