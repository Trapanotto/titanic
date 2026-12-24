import * as T from 'three'
import type { Animal } from './animals.ts'
import { group } from './craft.ts'
import type { Tick } from './craft.ts'

// A boy's wooden top on the planks. It hums upright while it is quick, begins
// to nod as it tires, rolls over on its side and lies there until somebody
// spins it again.
const reach = 0.046
const profile = [
  [0, 0],
  [0.005, 0.004],
  [0.008, 0.014],
  [0.03, 0.03],
  [reach, 0.048],
  [reach, 0.058],
  [0.034, 0.066],
  [0.01, 0.07],
  [0.0065, 0.074],
  [0.006, 0.102],
  [0, 0.104],
].map(([r, y]) => new T.Vector2(r, y))
const lasts = 34
export function spinningTop(parent: T.Group, ticks: Tick[], eye: T.Vector3): Animal {
  const object = group(parent),
    lean = group(object),
    turning = group(lean)
  object.scale.setScalar(1.35)
  lean.rotation.order = 'YXZ'
  const turned = new T.LatheGeometry(profile, 40)
  const tone = new T.Color(),
    colours: number[] = []
  for (let i = 0; i < turned.attributes.position.count; i++) {
    const y = turned.attributes.position.getY(i)
    tone.set(y > 0.047 && y < 0.06 ? 0xe2c069 : y < 0.02 ? 0x76716a : 0xa93824)
    colours.push(tone.r, tone.g, tone.b)
  }
  turned.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  const body = new T.Mesh(turned, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 }))
  body.castShadow = true
  turning.add(body)
  // Painted segments on the shoulder. Turning fast they melt into a ring.
  const paint = new T.MeshStandardMaterial({ color: 0xf0e6cf, roughness: 0.4, transparent: true })
  const petals: T.Mesh[] = []
  for (let i = 0; i < 5; i++) {
    const petal = new T.Mesh(
      new T.LatheGeometry(
        [new T.Vector2(0.034, 0.0666), new T.Vector2(0.012, 0.0702)],
        5,
        (i * 2 * Math.PI) / 5,
        Math.PI / 5,
      ),
      paint,
    )
    petal.material.side = T.DoubleSide
    turning.add(petal)
    petals.push(petal)
  }
  let since = -1e3,
    now = 0,
    turn = 0
  const place = new T.Vector3()
  ticks.push((t, dt) => {
    now = t
    object.getWorldPosition(place)
    const d = place.distanceTo(eye)
    object.visible = d < 24
    // The boy sets it going again while nobody is close enough to see him stoop.
    if (d > 6 && (t - since > lasts + 6 || t < since)) since = t - 2
    if (!object.visible) return
    const age = Math.max(0, t - since),
      left = T.MathUtils.clamp(1 - age / lasts, 0, 1),
      speed = 62 * left ** 1.4
    turn += speed * dt
    // Upright, then nodding wider and wider, then down.
    const fallen = T.MathUtils.smoothstep(age, lasts * 0.86, lasts * 0.94)
    const nod = 0.025 + 0.34 * T.MathUtils.smoothstep(age, lasts * 0.5, lasts * 0.88) ** 1.6
    const down = 1.13
    const round = age < lasts ? age * (2.2 + 3.4 * T.MathUtils.smoothstep(age, lasts * 0.4, lasts)) : 0
    const rolled = lasts * 5.6
    lean.rotation.y = age < lasts ? round : rolled
    lean.rotation.x = nod + (down - nod) * fallen
    turning.rotation.y = turn
    // Its point travels in a small curl over the planks.
    const r = 0.07 * (1 - left) + 0.02
    lean.position.set(
      r * Math.cos(age * 0.7 * (left + 0.001)),
      0.001 + 0.004 * fallen,
      r * Math.sin(age * 0.7 * left),
    )
    paint.opacity = 1 - 0.62 * T.MathUtils.smoothstep(speed, 9, 26)
  })
  return { kind: 'top', object, head: 0, pet: () => void (since = now) }
}
