import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4 } from 'three'
import { crowd, population, tear } from '../src/crowd.ts'
import { filmFrame, shots } from '../src/sequence.ts'
import { beam } from '../src/beam.ts'

const parts = [new Group(), new Group()]
const update = crowd(...parts)
function at(t) {
  const frame = filmFrame(t)
  for (const [i, part] of parts.entries()) {
    const [y, trim, list, x] = i ? frame.stern : frame.bow
    part.position.set(-18 + x, y, 0)
    part.rotation.set((list * Math.PI) / 180, 0, (trim * Math.PI) / 180)
  }
  update(t, frame)
  return parts.map((part) =>
    part.children.map((m) => [m.count, ...m.instanceMatrix.array.slice(0, m.count * 16)]),
  )
}
const total = (sample) => sample.flat().reduce((n, [count]) => n + count, 0)

test('the crowd stays on deck, inside the rail, and clear of the tear', () => {
  for (const { x, y, z } of population()) {
    assert.ok(Number.isFinite(x + y + z))
    assert.ok(Math.abs(z) < (x < -78 ? beam(x) : 13.7), `${x} ${z}`)
  }
  const m = new Matrix4()
  for (const t of [54.94, 57, 60, 66])
    for (const [i, part] of at(t).entries())
      for (const [k, list] of part.entries())
        for (let n = 0; n < list[0]; n++) {
          assert.equal(i, 1, 'nobody left on the forward half after the break')
          parts[i].children[k].getMatrixAt(n, m)
          assert.ok(m.elements[12] <= tear + 0.01)
        }
})
test('people only appear or leave on a cut', () => {
  const cuts = shots.map((s) => s[0]).concat(71)
  let before = total(at(20.9))
  assert.equal(before, 0)
  for (let t = 21; t < 80; t = +(t + 0.1).toFixed(2)) {
    const now = total(at(t))
    if (!cuts.some((c) => c <= t && c > t - 0.1001)) assert.equal(now, before, 'at ' + t)
    before = now
  }
  assert.ok(total(at(50)) > 500)
})
test('the crowd is the same in either direction of play and never jumps', () => {
  const times = [23, 34, 44, 50, 55, 58, 64]
  const first = times.map(at)
  for (let i = times.length - 1; i >= 0; i--) assert.deepEqual(at(times[i]), first[i])
  for (let t = 35; t < 47.9; t += 0.5) {
    const a = at(t)[1],
      b = at(t + 1 / 60)[1]
    for (const [k, list] of a.entries()) {
      if (list[0] !== b[k][0]) continue
      for (let n = 1; n < list.length; n += 16)
        assert.ok(Math.abs(list[n + 12] - b[k][n + 12]) < 0.12 || b[k][0] !== list[0])
    }
  }
})
