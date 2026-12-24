import { props } from './clutterProps.ts'
import * as T from 'three'
import { Craft, pi, half, sides, lit, dayglass, type Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { smokeOpening, turnstile } from './aDoors.ts'
import { company } from './company.ts'
import { fabrics } from './smokingMaterials.ts'
import { panel, pilaster, entrance, revolving, chandelier, rose } from './smokingJoinery.ts'
import { smokingFurniture } from './smokingFurniture.ts'
import { chimneypiece } from './smokingFire.ts'

const side = 27.5 * 0.3048,
  casing = 3.1,
  divider = 5.774,
  aft = -8.446,
  front = 0.698
export function smokingRoom(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.spawn.x = -smokeOpening
  f.spawn.z = L - 1.12
  f.spawn.pitch = -0.09
  const { walnut, polished, edge, floor, strip, panes } = fabrics()
  k.box(floor, 0, -0.062, 0, p.width, 0.124, p.length)
  k.box(0xf0e5d2, 0, H + 0.061, 0, p.width, 0.122, p.length)
  // Twin doors around the funnel casing lead to the after staircase.
  for (const s of sides) {
    const inboard = smokeOpening - 0.56
    const outboard = smokeOpening + 0.56
    entrance(k, s * smokeOpening, L, H, 1.12, 2.1)
    panel(k, s * (casing + inboard) * 0.5, L, pi, inboard - casing, H, 'wood')
    for (const i of [0, 1]) {
      const w = (side - outboard) / 2
      panel(k, s * (outboard + w * (i + 0.5)), L, pi, w, H, i === 0 ? 'light' : 'wood')
    }
    f.add((s * (side + outboard)) / 2, L, side - outboard, 0.17)
    f.add((s * (inboard + casing)) / 2, L, inboard - casing, 0.17)
    for (let i = 0; i < 5; i++) {
      const w = (L - front) / 5
      panel(
        k,
        s * casing,
        front + (i + 0.5) * w,
        s * half,
        w,
        H,
        i === 1 || i === 3 ? 'light' : 'glass',
        Math.floor(i / 2) + 3,
      )
      // The window ledges serve as one long shelf for whoever stands about.
      const at = front + (i + 0.5) * w,
        ledge = s * (casing + 0.17)
      if (i === 0) {
        k.merge(props.whiskyPair(), ledge, 1.062, at + 0.22, s * half)
        k.merge(props.ashtray(), ledge, 1.062, at - 0.2, 0.4)
      } else if (i === 2) k.merge(props.book(), ledge, 1.062, at + 0.12 * s, s * half + 0.2, 0.8)
      else if (i === 4) {
        k.merge(props.ashtray(), ledge, 1.062, at + 0.26, 1.2)
        k.merge(props.whisky(), ledge, 1.062, at + 0.05, 0)
        k.merge(props.gloves(), ledge, 1.062, at - 0.24, s * half, 0.7)
      }
    }
  }
  for (let i = -1; i <= 1; i++)
    panel(k, i * ((2 * casing) / 3), front, pi, (casing * 2) / 3, H, 'glass', i + 4)
  f.add(0, (front + L) / 2, 2 * casing + 0.214, L - front + 0.211)

  // Angled cheeks of all four bays, straight front and central spandrels.
  const slope = W - side,
    flat = 1.888,
    centre = L / 2,
    gap = centre - flat - slope
  for (const s of sides) {
    const orient = -s * half
    for (const t of sides) {
      const z = t * centre
      for (const d of sides) {
        panel(k, s * W, z + d * flat * 0.5, orient, flat, H, 'glass', d < 0 ? (t < 0 ? 0 : 4) : t < 0 ? 3 : 1)
        panel(
          k,
          s * (W + side) * 0.5,
          z + d * (flat + slope * 0.5),
          orient - (s * d * pi) / 4,
          slope * Math.SQRT2,
          H,
          'glass',
          d < 0 ? (s < 0 ? 2 : 5) : t < 0 ? 4 : 3,
        )
        // Five narrow obstacles follow each diagonal jamb to the rail.
        for (let i = 0; i < 5; i++) {
          const j = (slope * (i + 0.5)) / 5
          f.add(s * (W - j / 2), z + d * (flat + j), j + 0.134, slope / 5 + 0.004)
        }
      }
      for (const along of [gap / 2, L - gap / 2]) {
        panel(k, s * side, t * along, orient, gap, H, along < centre ? 'wood' : 'light')
        f.add(s * (W + side) * 0.5, t * along, slope + 0.216, gap)
      }
    }
    // Pair of back-to-back settees separated by a silvered, moulded screen.
    const b = (side - divider) / 2
    for (const t of sides) panel(k, s * (side - b), t * 0.112, t > 0 ? 0 : pi, 2 * b, H, 'light')
    panel(k, s * divider, 0, orient, 1.4, H, 'mirror')
    for (const t of sides) {
      k.box(walnut, s * (divider + 0.139), H * 0.5, t * 0.391, 0.281, H, 0.562)
      k.box(strip, s * (divider + 0.139), H - 0.322, t * 0.679, 0.269, 0.188, 0.021)
    }
    f.add(s * (side - b), 0, b * 2, 0.371)
    f.add(s * (divider + 0.026), 0, 0.407, 1.426)
    for (const z of [-5.966, -2.147]) {
      // Fluted columns supporting the fore-and-aft beams.
      const x = s * 3.911
      k.box(walnut, x, 0.432, z, 0.354, 0.864, 0.354)
      for (const y of [0.058, 0.149, 0.811, 0.898]) k.box(edge, x, y, z, 0.407, 0.061, 0.407)
      pilaster(k, x, 0.93, z, H - 1.091, 0.112)
      k.box(polished, x, H - 0.214, z, 0.414, 0.247, 0.414)
      f.add(x, z, 0.386, 0.386)
    }
    // Port and starboard returns beside the bar.
    panel(k, s * casing, (aft - L) / 2, s * half, L + aft, H, 'wood')
    panel(k, s * (1.325 + casing) * 0.5, aft, 0, casing - 1.325, H, 'glass', s < 0 ? 3 : 4)
    const r = s < 0 ? turnstile + 1.05 : -casing
    if (s < 0) panel(k, (r - casing) / 2, -L + 0.137, 0, -casing - r, H, 'wood')
    if (s > 0)
      for (let i = 0; i < 3; i++)
        panel(
          k,
          casing + ((i + 0.5) * (side - casing)) / 3,
          -L + 0.137,
          0,
          (side - casing) / 3,
          H,
          i === 1 ? 'glass' : 'light',
          5,
        )
    k.box(polished, s * 3.91, H - 0.061, 0, 0.172, 0.122, L * 2)
    k.box(edge, s * 3.91, H - 0.114, 0, 0.236, 0.032, L * 2)
  }
  panel(k, (turnstile - 1.05 - side) / 2, -L + 0.137, 0, side + turnstile - 1.05, H, 'glass', 2)
  revolving(k, root, ticks, turnstile, -L, H)
  for (const s of sides) f.add(turnstile + s * 1.01, -L + 0.276, 0.209, 0.666)
  f.add(0, (aft - L) * 0.5, casing * 2 + 0.281, L + aft + 0.193)
  f.add(0, aft + 0.46, 3.203, 0.924)
  k.box(walnut, 0, H / 2, aft - 0.051, 2.661, H, 0.102)
  k.box(strip, 0, H - 0.278, aft + 0.111, 2.669, 0.245, 0.107)
  chimneypiece(k, root, ticks, aft)
  for (const s of sides) {
    for (const z of [-7.224, -2.421, 2.421, 7.224]) {
      rose(k, 6.367 * s, H, z, 2.217)
      chandelier(k, 6.367 * s, H, z, 8)
      for (const v of sides) chandelier(k, 6.367 * s + 1.527 * v, H, z - 1.476, 4)
    }
  }
  for (const z of [-5.971, -2.086]) {
    rose(k, 0, H, z, 1.868)
    chandelier(k, 0, H, z, 8)
    for (const s of sides) chandelier(k, s * 2.722, H, z, 4)
  }
  const sky: T.PointLight[] = []
  for (const s of sides)
    for (const t of sides) sky.push(lit(root, s * 6.294, 2.894, t * 5, 10, 8.91, 0xffdeaf))
  lit(root, 0, 3.117, -3.714, 12.232, 9.7, 0xffd395)
  lit(root, 0, 2.967, -6.673, 3.826, 5.461, 0xffae69)
  ticks.push(() => {
    const night = dayglass.uniforms.night.value
    for (const light of sky) light.intensity = 8.771 - night * 3.847
    for (const mat of panes) mat.emissiveIntensity = 0.771 - night * 0.599
  })
  smokingFurniture(k, f)
  const who = company(root, ticks, undefined, f, 'dinner')
  who(-0.574, -1.51, 'guest', 1.29, 0, 0, 'cigar')
  who(0.612, -1.282, 'guest', -1.847)
  who(0.32, -7.374, 'steward', half, W * 0.4, 0, 'tray')
  who(5.304, 4.059, 'guest', -0.927, 0, 0, 'cigar')
  who(4.755, 5.041, 'guest', 2.529)
}
