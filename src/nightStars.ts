import { drawFigure } from './nightFigures.ts'
import * as T from 'three'
import { skies as charts } from './nightChart.ts'

const skies = charts.map(({ yaw, coordinates, close, color }) => {
  const rotation = new T.Euler(0.84, yaw, 0, 'YXZ')
  const project = ([x, y]: number[]) =>
    new T.Vector3(x, y, -1).normalize().applyEuler(rotation).multiplyScalar(143)
  const stars = coordinates.map(project)
  return { color, stars, rotation, centre: project([0, 0]), path: [...stars, ...close.map((i) => stars[i])] }
})

export function starSky(scene: T.Scene) {
  const figures = skies.map(({ stars, path }) => ({
    dots: new T.BufferGeometry().setFromPoints(stars),
    shape: new T.BufferGeometry().setFromPoints(path),
  }))
  const group = new T.Group()
  const line = new T.Line(
    figures[0].shape,
    new T.LineBasicMaterial({ color: 0xffda89, transparent: true, opacity: 0.8, fog: false }),
  )
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const ctx = sprite.getContext('2d')!
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.15, '#fff7d9')
  glow.addColorStop(0.35, '#ffc05c55')
  glow.addColorStop(1, '#ffbc4400')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#fffbe5'
  ctx.fill(new Path2D('M32 0 L35 29 L58 32 L35 35 L32 64 L29 35 L6 32 L29 29 Z'))
  const map = new T.CanvasTexture(sprite)
  map.colorSpace = T.SRGBColorSpace
  const points = new T.Points(
    figures[0].dots,
    new T.PointsMaterial({
      map,
      transparent: true,
      depthWrite: false,
      size: 22,
      sizeAttenuation: false,
      fog: false,
    }),
  )
  const ring = new T.Mesh(
    new T.RingGeometry(2.45, 2.89, 48),
    new T.MeshBasicMaterial({ color: 0xffc456, side: T.DoubleSide, fog: false }),
  )
  const illustration = new T.Mesh(
    new T.PlaneGeometry(143 * 0.3, 143 * 0.3),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }),
  )
  illustration.renderOrder = -1
  const plates = new Map<number, T.CanvasTexture>()
  group.add(points, line, ring, illustration)
  scene.add(group)

  return (camera: T.Camera, index: number | undefined, bearing: T.Vector3, chart = 0, linesOnly = false) => {
    group.visible = index !== undefined
    if (index === undefined) return
    const { stars, centre, path, color } = skies[chart]
    const starCount = stars.length
    const { dots, shape } = figures[chart]
    points.geometry = dots
    line.geometry = shape
    line.material.color.set(color)
    group.position.copy(camera.position)
    shape.setDrawRange(0, index === starCount ? path.length : index)
    illustration.visible = index === starCount && !linesOnly
    if (illustration.visible) {
      let texture = plates.get(chart)
      if (!texture) {
        const plate = document.createElement('canvas')
        plate.width = plate.height = 768
        const pen = plate.getContext('2d')!
        pen.translate(384, 384)
        pen.scale(768 / 300, 768 / 300)
        drawFigure(pen, chart, '#' + color.toString(16))
        texture = new T.CanvasTexture(plate)
        texture.colorSpace = T.SRGBColorSpace
        plates.set(chart, texture)
      }
      illustration.material.map = texture
      illustration.position.copy(centre)
      illustration.rotation.copy(skies[chart].rotation)
    }
    ring.visible = index < starCount
    bearing.copy(stars[index] ?? centre)
    if (ring.visible && !ring.position.equals(bearing)) {
      ring.position.copy(bearing)
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), bearing.clone().normalize())
    }
  }
}
