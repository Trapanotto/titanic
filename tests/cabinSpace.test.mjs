import { test } from 'node:test'
import assert from 'node:assert/strict'
import { components } from './clearance.mjs'
import { materials } from '../src/craft.ts'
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

import { rooms } from '../src/manifest.ts'
import { fit } from '../src/fitout.ts'
import { Craft } from '../src/craft.ts'
import { Floor } from '../src/walk.ts'

for (const made of [false, true])
  test('All furnished cabin approaches remain connected, berth ' + made, () => {
    const groups = {}
    let count = 0
    for (const c of rooms)
      if (!c.target && !c.area) {
        count++
        const depth = c.depth ?? 4.57
        const f = new Floor(c.w - 0.104, depth - 0.059 - 0.0925)
        f.region[2] = -depth + 0.059
        f.region[3] = -0.0925
        fit(c, new Craft(), true, (x, z, w, d) => f.add(x, z, w, d), false, made)
        const a = components(f)
        if (a.length > 1) {
          const k = c.kind + '/' + c.w.toFixed(2)
          ;(groups[k] ??= []).push([c.key, a])
        }
      }

    for (const [k, v] of Object.entries(groups)) console.log(k, v.length, JSON.stringify(v[0]))
    assert.equal(count, 1131)
    assert.equal(Object.keys(groups).length, 0)
  })
