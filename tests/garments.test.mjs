import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dress } from '../src/tailoring.ts'
import { contact } from '../src/cobbler.ts'
import { planted } from '../src/gait.ts'

test('the welts roll about their two contacts without sinking a heel into the deck', () => {
  for (const id of [0, 2, 3, 4, 5]) {
    const root = new T.Group()
    const { joints } = dress(root, id, false, id === 5 ? 6 : id)
    for (const tilt of [-0.19, 0, 0.28]) {
      const legs = planted(
        { x: 0, z: 0, yaw: 0 },
        [-1, 1].map((s) => ({ x: s * 0.092, z: 0, up: 0, yaw: 0, tilt })),
        1,
      )
      for (const [i, { ankle }] of joints.entries()) {
        const shoe = ankle.getObjectByName('Laced shoe')
        const p = shoe.geometry.attributes.position
        const { knee, hip, height } = legs[i]
        const lift = height - Math.cos(hip) * 0.421 - Math.cos(hip + knee) * 0.394
        let low = Infinity,
          anchor = false
        for (let v = 0; v < p.count; v++) {
          const y = lift + p.getY(v) * Math.cos(tilt) - p.getZ(v) * Math.sin(tilt)
          low = Math.min(low, y)
          if (Math.abs(p.getZ(v) - (tilt > 0 ? contact.toe : contact.heel)) < 1e-5 && Math.abs(y) < 0.0001)
            anchor = true
        }
        assert.ok(anchor)
        assert.ok(low > -0.0001)
      }
    }
  }
})

test('continuous trouser legs deform at the knee and remain attached to their cuffs', () => {
  for (const id of [0, 2, 3, 5]) {
    const root = new T.Group()
    const actor = dress(root, id, false, id === 5 ? 6 : id)
    root.updateMatrixWorld(true)
    assert.equal(actor.base.getObjectByName('Fastenings').children.length, 0)
    for (const { leg, knee, s } of actor.joints) {
      const panel = leg.getObjectByName('Pressed trousers')
      const w = panel.geometry.attributes.skinWeight
      let bending = 0,
        cuff = -1
      for (let i = 0; i < w.count; i++) {
        if (w.getZ(i) === 1) cuff = i
        if (w.getZ(i) > 0 && w.getZ(i) < 1) bending++
        assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) - 1) < 1e-6)
      }
      assert.ok(cuff > 0 && bending > 100)
      const end = () => knee.worldToLocal(panel.localToWorld(panel.getVertexPosition(cuff, new T.Vector3())))
      const rest = end()
      leg.rotation.x = -s * 0.47
      knee.rotation.x = 0.79
      root.updateMatrixWorld(true)
      assert.ok(rest.distanceTo(end()) < 1e-6)
    }
  }
})
