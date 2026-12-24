import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Beads, rails, cups and hoops are turned with enough facets for a large
// monitor. The simple picture gets the same shapes with roughly half of them.
const known = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
const fewer = (n: number, share: number, least: number) => Math.min(n, Math.max(least, Math.round(n * share)))

type Sizes = Record<string, number>
function turned(g: T.BufferGeometry, full: boolean): T.BufferGeometry | undefined {
  const p = (g as unknown as { parameters?: Sizes }).parameters
  if (!p) return
  const cut = (n: number, share: number, least: number) => (full ? n : fewer(n, share, least))
  switch (g.type) {
    case 'SphereGeometry':
      return new T.SphereGeometry(
        p.radius,
        cut(p.widthSegments, 0.62, 6),
        cut(p.heightSegments, 0.62, 4),
        p.phiStart,
        p.phiLength,
        p.thetaStart,
        p.thetaLength,
      )
    case 'CylinderGeometry':
      return new T.CylinderGeometry(
        p.radiusTop,
        p.radiusBottom,
        p.height,
        cut(p.radialSegments, 0.55, 7),
        p.heightSegments,
        p.openEnded as unknown as boolean,
        p.thetaStart,
        p.thetaLength,
      )
    case 'TorusGeometry':
      return new T.TorusGeometry(
        p.radius,
        p.tube,
        cut(p.radialSegments, 0.6, 5),
        cut(p.tubularSegments, 0.55, 12),
        p.arc,
      )
    case 'LatheGeometry':
      return new T.LatheGeometry(
        p.points as unknown as T.Vector2[],
        cut(p.segments, 0.55, 8),
        p.phiStart,
        p.phiLength,
      )
    case 'TubeGeometry':
      return new T.TubeGeometry(
        p.path as unknown as T.Curve<T.Vector3>,
        cut(p.tubularSegments, 0.6, 8),
        p.radius,
        cut(p.radialSegments, 0.6, 5),
        p.closed as unknown as boolean,
      )
    case 'RoundedBoxGeometry':
      return new RoundedBoxGeometry(p.width, p.height, p.depth, full ? p.segments : 1, p.radius)
  }
}
const same = (a: T.BufferGeometry, b: T.BufferGeometry) => {
  const p = a.attributes.position.array,
    q = b.attributes.position.array
  if (p.length !== q.length) return false
  for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - q[i]) > 1e-4) return false
  return true
}

export function lighter(g: T.BufferGeometry) {
  let light = known.get(g)
  if (light) return light
  light = g
  // Some shapes were bent by hand after they had been turned. Those stay.
  const plain = turned(g, true)
  if (plain && same(g, plain)) {
    const less = turned(g, false)!
    if (less.attributes.position.count < g.attributes.position.count) {
      light = less
      Object.assign(light.userData, g.userData)
    }
  }
  plain?.dispose()
  known.set(g, light)
  known.set(light, light)
  return light
}
