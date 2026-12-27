import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Matrix4, Vector3 } from 'three'
import { crowd } from '../src/crowd.ts'
import { cowlPlaces } from '../src/deckGear.ts'
import { funnels, steamPipes } from '../src/hull.ts'
import { filmFrame } from '../src/sequence.ts'

test('steam leaves the funnels and no ventilator hangs over the break', () => {
  assert.equal(steamPipes.length, funnels.length)
  for (const [i, x] of funnels.entries()) assert.ok(Math.abs(steamPipes[i].x - x) < 6, `${i}: ${steamPipes[i].x}`)
  for (const [from, to] of [
    [-18, 60],
    [-70, -18],
  ])
    for (const place of cowlPlaces(from, to, funnels)) {
      const x = place[0] + place[1]
      assert.ok(x > from + 1.5 && x < to - 1.5, `${x} in ${from}..${to}`)
    }
})

test('nobody stands on the forward decks while the sea closes over them', () => {
  const parts = [new Group(), new Group()],
    update = crowd(...parts),
    m = new Matrix4(),
    v = new Vector3()
  for (let t = 36; t < 54.9; t += 1.3) {
    const frame = filmFrame(t),
      [y, trim, list, x] = frame.bow
    parts[0].position.set(-18 + x, y, 0)
    parts[0].rotation.set((list * Math.PI) / 180, 0, (trim * Math.PI) / 180)
    parts[0].updateMatrixWorld(true)
    update(t, frame)
    for (const mesh of parts[0].children)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        v.setFromMatrixPosition(m).add(mesh.position).applyMatrix4(parts[0].matrixWorld)
        assert.ok(v.y > -1.6, `${t}: ${v.toArray()}`)
      }
  }
})
