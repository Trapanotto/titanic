import * as T from 'three'

// Keep one instanced mesh per panel size. The opening is bored through both
// faces so a window remains clear to the shadow pass as well as to the eye.
const cache = new Map<string, T.ExtrudeGeometry>()
export function aperture(
  width: number,
  height: number,
  y: number,
  hole: number | [width: number, height: number],
  centers = [0],
) {
  const key = [width, height, y, String(hole), ...centers].join('|')
  const old = cache.get(key)
  if (old) return old
  const shape = new T.Shape()
  const w = width / 2,
    h = height / 2
  if (height === 0) shape.absarc(0, 0, w, 0, 2 * Math.PI, false)
  else shape.moveTo(-w, -h).lineTo(w, -h).lineTo(w, h).lineTo(-w, h).closePath()
  for (const x of centers) {
    const path = new T.Path()
    if (typeof hole === 'number') path.absarc(x, y, hole, 0, 2 * Math.PI, true)
    else {
      const [u, v] = [hole[0] / 2, hole[1] / 2]
      path
        .moveTo(x - u, y - v)
        .lineTo(x - u, y + v)
        .lineTo(x + u, y + v)
        .lineTo(x + u, y - v)
        .closePath()
    }
    shape.holes.push(path)
  }
  const g = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 18 })
  g.translate(0, 0, -0.5)
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / (height || width) + 0.5)
  cache.set(key, g)
  return g
}
export function collar(outer: number, inner: number) {
  return aperture(outer * 2, 0, 0, inner)
}
