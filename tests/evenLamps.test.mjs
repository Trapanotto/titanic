import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { evened, evenLamps } from '../src/evenLamps.ts'

test('every picture has one of a few numbers of lamps, also a mirror within another', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    room = new T.Group(),
    lights = Array.from({ length: 11 }, () => new T.PointLight(0xffffff, 1))
  room.add(...lights)
  scene.add(room)
  const seen = []
  const look = () => {
    let n = 0,
      power = 0
    scene.traverseVisible((o) => {
      if (o.isPointLight) {
        n++
        power += o.intensity
      }
    })
    seen.push([n, power])
  }
  let mirror = false
  const renderer = {
    render() {
      look()
      if (!mirror) return
      mirror = false
      for (const l of lights.slice(3)) l.visible = false
      renderer.render(scene, camera)
      for (const l of lights) l.visible = true
      look()
    },
    compile: look,
  }
  evenLamps(renderer, scene)
  renderer.render(scene, camera)
  mirror = true
  renderer.render(scene, camera)
  renderer.compile(room, camera, scene)
  room.visible = false
  renderer.render(scene, camera)
  assert.deepEqual(seen, [
    [24, 11],
    [24, 11],
    [24, 3],
    [24, 11],
    [24, 11],
    [0, 0],
  ])
  assert.equal(evened(23), evened(12))
  assert.equal(evened(200), 200)
})
