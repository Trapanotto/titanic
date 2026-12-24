import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lamp, listLamps } from '../src/lampList.ts'

test('The lamp list holds what Three.js would load, without hidden or foreign lamps', () => {
  const scene = new T.Scene(),
    room = new T.Group(),
    camera = new T.PerspectiveCamera()
  camera.position.set(1, 2, 3)
  camera.rotation.y = 0.6
  room.position.x = 4
  scene.add(room)
  const lights = [new T.PointLight(0xffbd76, 6, 9, 2), new T.PointLight(0xffffff, 2, 5, 1)].map(lamp)
  lights[0].position.set(1, 2, 0)
  room.add(...lights)
  new T.Scene().add(lamp(new T.PointLight()))
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const list = new Float32Array(1024)
  assert.equal(listLamps(scene, camera, list), 2)
  const place = new T.Vector3(5, 2, 0).applyMatrix4(camera.matrixWorldInverse)
  const { r, g, b } = lights[0].color
  for (const [i, v] of [...place.toArray(), 9, r * 6, g * 6, b * 6, 2].entries())
    assert.ok(Math.abs(list[i] - v) < 1e-5)
  lights[1].visible = false
  assert.equal(listLamps(scene, camera, list), 1)
  room.visible = false
  assert.equal(listLamps(scene, camera, list), 0)
})
