import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Vector4 } from 'three'
import { openingOnScreen } from '../src/openings.ts'

test('the cut-out of a doorway holds every visible point of it, even with a part behind the eye', () => {
  const eye = new PerspectiveCamera(68, 16 / 9, 0.044, 100)
  let hidden = 0,
    partly = 0
  for (let n = 0; n < 4000; n++) {
    const r = (k) => (((n + 1) * 0.6180339887 * k) % 1) - 0.5
    eye.position.set(r(1.7) * 3, 1.6, 0.03 + Math.abs(r(2.9)) * 4)
    eye.rotation.set(r(3.1), r(5.3) * 6.28, 0, 'YXZ')
    eye.updateMatrixWorld()
    const clip = (x, y) =>
      new Vector4(x, y, 0, 1).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix)
    const corners = [clip(-0.55, 0), clip(0.55, 0), clip(0.55, 2.04), clip(-0.55, 2.04)]
    const crop = new Vector4(),
      seen = openingOnScreen(corners, crop)
    if (seen && corners.some((c) => c.w <= 0) && crop.z * crop.w < 0.9) partly++
    let any = false
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 20; j++) {
        const p = clip(-0.55 + i * 0.055, j * 0.102)
        if (p.w < 0.001 || Math.abs(p.x) > p.w || Math.abs(p.y) > p.w) continue
        any = true
        const at = new Vector3((p.x / p.w + 1) / 2, (p.y / p.w + 1) / 2, 0)
        assert.ok(seen)
        assert.ok(at.x >= crop.x - 1e-6 && at.x <= crop.x + crop.z + 1e-6)
        assert.ok(at.y >= crop.y - 1e-6 && at.y <= crop.y + crop.w + 1e-6)
      }
    if (!any && !seen) hidden++
  }
  assert.ok(hidden > 500 && partly > 100, hidden + ' ' + partly)
})
