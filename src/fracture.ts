import * as T from 'three'
import { Craft, brass, cream, coal, dark, group, half, rng, sides, type XYZ } from './craft.ts'
import { fadeAt } from './sequence.ts'

// The side plating, torn floors and double bottom use the same local coordinate
// system as the pivot. A positive direction leads into the forward section.
const lip = 4.65
const iron = 0x48474b
const ribs = 0x837d73
export function fracture(parent: T.Group, x: number, dir: number, shell: T.Mesh) {
  const root = group(parent, x)
  const k = new Craft(),
    rand = rng(dir === 1 ? 424 : 731)
  const distort = (z: number, y: number) =>
    0.73 * Math.sin(z * 1.6 + y * 0.31) + 0.33 * Math.cos(3.16 * z + y * 5) + 0.157 * Math.sin(11 * z - y * 17)
  const colors: number[] = [],
    vertices: number[] = []
  function plate(a: XYZ, b: XYZ, c: XYZ, d: XYZ, color: number) {
    const shade = new T.Color(color).multiplyScalar(0.65 + 0.35 * rand())
    for (const v of [a, b, c, c, d, a]) {
      vertices.push(...v)
      colors.push(shade.r, shade.g, shade.b)
    }
  }
  // Tear the edges of the actual shell, keeping its original vertices for
  // the tour. The GPU interpolates the advancing fracture during the shot.
  const geo = shell.geometry
  const p = geo.getAttribute('position')
  const torn = p.clone()
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - x
    const y = p.getY(i),
      z = p.getZ(i)
    const weight = Math.max(0, 1 - Math.abs(dx) / 3.5)
    if (weight > 0) {
      const dr = 0.32 + 0.62 * Math.abs(distort(z, y))
      torn.setXYZ(
        i,
        x + dx + dir * weight * dr,
        y + weight * 0.251 * Math.sin(y * 9),
        z + Math.sign(z) * weight * 0.5 * distort(y, z),
      )
    }
  }
  geo.morphAttributes.position = [torn]
  shell.updateMorphTargets()
  const floors = [-9.6, -8.54, -5.4, -2.5, 0.3, 3.1, 5.9, 9.1, 12.18, 15.35, 18.44, 21.43]
  for (let i = 0; i < floors.length; i++) {
    const y = floors[i],
      height = (floors[i + 1] ?? y) - y
    const beam = i === 0 ? 7 : i === 1 ? 11.2 : i < 8 ? 14.05 : i === 8 ? 13.64 : i < 11 ? 9.137 : 6.95
    // Staggered strips of decking expose their broken lower stiffeners.
    const n = Math.round((beam * 2) / 0.93)
    for (let j = 0; j < n; j++) {
      const z = -beam + (j * 2 * beam) / n,
        end = z + (2 * beam) / n
      const edge = (u: number): XYZ => [dir * (distort(u, y) * 1.38 - 0.27), y + distort(u + 7, y) * 0.31, u]
      const a = edge(z),
        b = edge(end)
      const c: XYZ = [lip * dir, y, end],
        d: XYZ = [lip * dir, y, z]
      plate(a, b, c, d, i < 8 ? iron : 0x9f8d7b)
      plate(a, b, [b[0], b[1] - 0.133, b[2]], [a[0], a[1] - 0.133, a[2]], 0x555256)
      if (j % 2 === 0)
        k.rod(iron, [a[0] - dir * rand(), a[1] - 0.12, z - 0.09], [dir * lip, y - 0.12, z], 0.091, 5)
    }
    if (height === 0) continue
    // The deeper recesses are dark. Pillars and exposed frames are not all
    // sheared on the same plane. Deckhouse wraps around these compartments.
    k.box(coal, dir * (lip - 0.2), y + height / 2, 0, 0.19, height, beam * 2 - 0.16)
    for (let z = -beam + 0.41; z < beam - 0.31; z += 1.936) {
      const dx = 0.26 + rand() * 2.42
      k.box(iron, dir * dx, y + 0.116, z, 0.222, 0.148, 1.84)
      k.rod(ribs, [dir * dx, y, z], [dir * (dx + rand() - 0.5), y + height, z + rand() - 0.5], 0.084, 5)
      if (rand() > 0.43) {
        k.box(
          i < 7 ? iron : 0x847467,
          dir * 2.89,
          y + height * 0.49,
          z,
          0.16 + rand() * 2.27,
          0.86 * height,
          0.09,
          0.48 * (rand() - 0.5),
          0.21 * (rand() - 0.5),
        )
      }
      if (i > 4 && rand() > 0.34) {
        const color = rand() > 0.6 ? brass : dark
        k.rod(color, [dir * 3.66, y + height - 0.32, z], [-dir * rand(), y + height - 0.27, z + 0.24], 0.068)
        k.rod(
          color,
          [-dir * rand(), y + height - 0.27, z + 0.24],
          [-dir * 1.49, y + height - 1.217, z + 0.562],
          0.048,
        )
      }
    }
    if (i >= 8)
      for (const s of sides) {
        const z = beam * s
        for (let m = 0; m < 4; m++) {
          const v = y + (height * m) / 4,
            h = v + height / 4,
            edge = (a: number): XYZ => [dir * (0.514 + 0.89 * distort(z, a)), a, z + distort(z + 4, a) * 0.547]
          plate(edge(v), [dir * lip, v, z], [dir * lip, h, z], edge(h), m === 2 ? 0xc5bdb0 : cream)
        }
        k.rod(ribs, [0.971 * dir, y, z * 0.89], [-1.531 * dir, y + height * 0.529, z * 1.069], 0.134)
        k.rod(
          iron,
          [-1.531 * dir, y + height * 0.529, z * 1.069],
          [-1.627 * dir, y + height * 0.207, z * 1.128],
          0.112,
        )
      }
  }
  // Broken service runs, sagging cables and split deck beams.
  for (let i = 0; i < 35; i++) {
    const y = 9.73 + rand() * 11.49,
      z = (rand() - 0.5) * (y < 15 ? 24 : 12)
    const u = dir * (1.33 + rand()),
      d = rand() * 3.7
    const q = (t: number): XYZ => [u - dir * t * (2.31 + d), y - d * t * t, z + Math.sin(t * 3)]
    const r = i % 6 === 0 ? 0.089 : 0.021
    for (let j = 0; j < 6; j++) k.rod(i % 6 === 0 ? iron : coal, q(j / 6), q((j + 1) / 6), r, 6)
    if (i % 6 === 0) k.ring(brass, ...q(1), 0.106, 0.02, 0, half)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const steel = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.68, metalness: 0.23 }),
  )
  root.add(steel)
  k.bake(root)
  root.visible = false
  return (t: number) => {
    const amount = fadeAt(56, 56.71, t)
    root.visible = amount > 0
    root.scale.x = 0.52 + 0.48 * amount
    if (shell.morphTargetInfluences) shell.morphTargetInfluences[0] = amount
  }
}
// Bulkheads end inboard of the damaged zone, leaving an open cross-section.
// In the undamaged ship thin, flush walls cover this region. They fold back
// as the tearing starts, revealing the twisted plates and the deck interiors.
export function deckhouse(
  k: Craft,
  r: T.Group,
  a: number,
  b: number,
  y: number,
  h: number,
  w: number,
  split: number,
  folds: T.Group[],
) {
  const forward = Math.abs(a - split) < 0.2,
    astern = Math.abs(b - split) < 0.2
  const mat = '16/' + Math.round((b - a) / 3) + '/1'
  if (!forward && !astern) {
    k.box(mat, (a + b) / 2, y + h / 2, 0, b - a, h, w)
    k.box(cream, (a + b) / 2, y + h, 0, b - a + 0.5, 0.16, w + 0.45)
    return
  }
  const sign = forward ? 1 : -1
  const left = forward ? split + lip : a,
    right = astern ? split - lip : b
  k.box(mat, (left + right) / 2, y + h / 2, 0, right - left, h, w)
  k.box(cream, (left + right) / 2, y + h, 0, right - left + 0.5, 0.16, w + 0.45)
  const edge = group(r, split + sign * lip)
  const skin = new Craft()
  for (const s of sides) skin.box('16/2/1', (-sign * lip) / 2, y + h / 2, s * (w / 2 - 0.041), lip, h, 0.082)
  skin.box(cream, (-sign * lip) / 2, y + h, 0, lip, 0.16, w + 0.45)
  skin.bake(edge)
  folds.push(edge)
}
