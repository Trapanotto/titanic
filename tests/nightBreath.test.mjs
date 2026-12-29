import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { nightBreath } from '../src/nightBreath.ts'

test('breath drifts independently of the camera and clears between scenes', () => {
  const scene = new Scene()
  const breathe = nightBreath(scene)
  const [mist] = scene.children
  const mouth = new Vector3(0, 1.5, 0)
  const { cloud, density } = mist.geometry.attributes
  breathe(0, mouth, 0, true, false, false)
  mouth.x = 4
  breathe(0.3, mouth, Math.PI, true, false, false)
  assert.ok(cloud.getX(0) < 1 && cloud.getZ(0) < 0)
  assert.ok(cloud.getX(1) > 3 && cloud.getZ(1) > 0)
  assert.ok(density.getX(0) > 0)
  const dark = density.getX(0)
  breathe(0.3, mouth, Math.PI, true, true, false)
  assert.ok(density.getX(0) > dark)
  breathe(0.31, mouth, 0, false, false, false)
  assert.equal(mist.visible, false)
  breathe(0.32, mouth, 0, true, false, false)
  assert.equal(mist.geometry.instanceCount, 1)
  for (let frame = 1; frame <= 70; frame++) breathe(0.32 + frame / 30, mouth, 0, true, false, false)
  assert.equal(mist.visible, false)
  breathe(0.5, mouth, 0, true, false, false)
  assert.equal(mist.geometry.instanceCount, 1)
})
