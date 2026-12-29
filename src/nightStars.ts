import * as T from 'three'

// A fictional paper kite on the sky sphere, drawn in a tangent plane so
// the angles between its stars are independent of the observer's position.
const rotation = new T.Euler(0.84, 0.65, 0, 'YXZ')
const stars = [
  [-0.055, -0.125],
  [0, -0.032],
  [0.071, 0.054],
  [0, 0.126],
  [-0.071, 0.054],
].map(([x, y]) => new T.Vector3(x, y, -1).normalize().applyEuler(rotation).multiplyScalar(143))
export const starCount = stars.length
export function kiteSky(scene: T.Scene) {
  const group = new T.Group()
  const shape = new T.BufferGeometry().setFromPoints([...stars, stars[1]])
  const line = new T.Line(
    shape,
    new T.LineBasicMaterial({ color: 0xffda89, transparent: true, opacity: 0.8, fog: false }),
  )
  const points = new T.Points(
    new T.BufferGeometry().setFromPoints(stars),
    new T.PointsMaterial({ color: 0xfff6cd, size: 5, sizeAttenuation: false, fog: false }),
  )
  const ring = new T.Mesh(
    new T.RingGeometry(2.45, 2.89, 48),
    new T.MeshBasicMaterial({ color: 0xffc456, side: T.DoubleSide, fog: false }),
  )
  group.add(points, line, ring)
  scene.add(group)
  const centre = new T.Vector3(0, 0, -143).applyEuler(rotation)
  return (camera: T.Camera, index: number | undefined, bearing: T.Vector3) => {
    group.visible = index !== undefined
    if (index === undefined) return
    group.position.copy(camera.position)
    shape.setDrawRange(0, index === starCount ? starCount + 1 : index)
    ring.visible = index < starCount
    bearing.copy(stars[index] ?? centre)
    if (ring.visible && !ring.position.equals(bearing)) {
      ring.position.copy(bearing)
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), bearing.clone().normalize())
    }
  }
}
