import * as T from 'three'

// A skirt is cut for standing. For whoever sits down it is bent once, along the
// way the cloth takes: from the waist over the thighs, around the knees and down
// to just above the floor. Front and back stay what they were.
const bent = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const ease = T.MathUtils.smoothstep

// Heights are measured from the waist of a person whose hips are 0.545 m up.
const lowest = -0.5
function route() {
  const step = 0.005,
    line: [z: number, y: number, heading: number][] = []
  let z = -0.02,
    y = 0.05
  for (let s = 0; y > lowest; s += step) {
    // Down, forward, and down again with the hem drawn back towards the feet.
    const heading = 1.53 * ease(s, 0, 0.11) - 1.63 * ease(s, 0.38, 0.56)
    line.push([z, y, heading])
    z += Math.sin(heading) * step
    y -= Math.cos(heading) * step
  }
  return line
}
let way: ReturnType<typeof route> | undefined

export function overKnees(cloth: T.BufferGeometry, distant: boolean) {
  let g = bent.get(cloth)
  if (g) return g
  way ??= route()
  const source = cloth.attributes.position
  // Two halves of the same grid, with one row for each change of height.
  let across = 1
  while (Math.abs(source.getY(across) - source.getY(0)) < 1e-6) across++
  const rows = source.count / 2 / across,
    fine = distant ? 13 : 34
  const top = source.getY(0),
    length = top - source.getY((rows - 1) * across)
  g = new T.BufferGeometry()
  const index: number[] = []
  const names = Object.keys(cloth.attributes).filter((name) => name !== 'normal')
  const data = new Map(names.map((name) => [name, [] as number[]]))
  for (let back = 0; back < 2; back++)
    for (let i = 0; i <= fine; i++) {
      const down = i / fine
      let row = 0
      while (row < rows - 2 && top - source.getY((row + 1) * across) < down * length) row++
      const upper = source.getY(row * across),
        lower = source.getY((row + 1) * across)
      const part = T.MathUtils.clamp((top - down * length - upper) / (lower - upper), 0, 1)
      const [z, y, heading] = way[Math.min(way.length - 1, Math.round(down * (way.length - 1)))]
      const lap = ease(down, 0.05, 0.16) * (1 - ease(down, 0.5, 0.62)),
        shin = ease(down, 0.48, 0.66)
      for (let j = 0; j < across; j++) {
        const a = (back * rows + row) * across + j,
          b = a + across
        for (const name of names) {
          const from = cloth.attributes[name],
            out = data.get(name)!
          for (let k = 0; k < from.itemSize; k++)
            out.push(from.getComponent(a, k) * (1 - part) + from.getComponent(b, k) * part)
        }
        const at = data.get('position')!,
          o = at.length - 3
        const x = at[o] * (1 - 0.08 * lap - 0.14 * shin)
        // Flatter over the thighs than around a standing person.
        let out = at[o + 2] * (1 - 0.46 * lap - 0.42 * shin)
        // The cloth sinks a little between the knees.
        if (at[o + 2] > 0) out -= (0.024 * lap + 0.03 * shin * (1 - down)) * Math.exp(-((x / 0.055) ** 2))
        at[o] = x
        at[o + 1] = y + Math.sin(heading) * out
        at[o + 2] = z + Math.cos(heading) * out
        if (!i || !j) continue
        const v = (back * (fine + 1) + i) * across + j
        index.push(v - across - 1, v, v - across, v - across - 1, v - 1, v)
      }
    }
  for (const name of names)
    g.setAttribute(name, new T.Float32BufferAttribute(data.get(name)!, cloth.attributes[name].itemSize))
  g.setIndex(index)
  g.computeVertexNormals()
  // The halves meet at the side seams, where the light must wrap around.
  const normal = g.attributes.normal,
    n = new T.Vector3(),
    half = (fine + 1) * across
  for (let i = 0; i < half; i += across)
    for (const edge of [0, across - 1]) {
      const a = i + edge,
        b = half + i + across - 1 - edge
      n.set(normal.getX(a) + normal.getX(b), normal.getY(a) + normal.getY(b), normal.getZ(a) + normal.getZ(b))
      n.normalize()
      normal.setXYZ(a, n.x, n.y, n.z)
      normal.setXYZ(b, n.x, n.y, n.z)
    }
  bent.set(cloth, g)
  return g
}
