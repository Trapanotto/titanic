import { drawFigure } from './nightFigures.ts'
import * as T from 'three'

// Fictional constellations on tangent planes around the observer.
function constellation(
  key: 'kite' | 'sail' | 'whale',
  title: string,
  yaw: number,
  color: number,
  coordinates: number[][],
  close: number[],
) {
  const rotation = new T.Euler(0.84, yaw, 0, 'YXZ')
  const project = ([x, y]: number[]) =>
    new T.Vector3(x, y, -1).normalize().applyEuler(rotation).multiplyScalar(143)
  const stars = coordinates.map(project)
  return {
    key,
    title,
    color,
    stars,
    coordinates,
    close,
    rotation,
    centre: project([0, 0]),
    path: [...stars, ...close.map((i) => stars[i])],
  }
}
export const skies = [
  constellation(
    'kite',
    'Linas Papierdrachen',
    0.65,
    0xffda89,
    [
      [-0.055, -0.125],
      [0, -0.032],
      [0.071, 0.054],
      [0, 0.126],
      [-0.071, 0.054],
    ],
    [1],
  ),
  constellation(
    'sail',
    'Das Segelboot',
    -0.58,
    0x99eaff,
    [
      [-0.113, -0.037],
      [-0.065, -0.095],
      [0.063, -0.095],
      [0.114, -0.037],
      [0.014, -0.037],
      [0.014, 0.122],
      [-0.078, -0.037],
    ],
    [0, 3],
  ),
  constellation(
    'whale',
    'Der Wal',
    1.55,
    0xe4baff,
    [
      [-0.115, 0.02],
      [-0.07, 0.073],
      [0.006, 0.07],
      [0.074, 0.001],
      [0.117, 0.052],
      [0.115, -0.05],
      [0.074, -0.03],
      [0.005, -0.074],
      [-0.078, -0.058],
    ],
    [0],
  ),
]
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

export function skyPrint() {
  const card = document.createElement('canvas')
  card.width = 1800
  card.height = 960
  const ctx = card.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 960)
  sky.addColorStop(0, '#050b1b')
  sky.addColorStop(0.72, '#132c44')
  sky.addColorStop(1, '#275060')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1800, 960)
  ctx.fillStyle = '#fff3cb77'
  for (let i = 1; i < 650; i++) {
    ctx.beginPath()
    ctx.arc(
      900 + 860 * Math.sin(i * 13.13),
      480 + 428 * Math.sin(i * 12.51),
      (i % 3) * 0.65 + 0.35,
      0,
      2 * Math.PI,
    )
    ctx.fill()
  }
  ctx.strokeStyle = '#d5b97c'
  ctx.lineWidth = 3
  ctx.strokeRect(26, 26, 1748, 908)
  ctx.lineWidth = 1
  ctx.strokeRect(36, 36, 1728, 888)
  ctx.fillStyle = '#ffe7b1'
  ctx.textAlign = 'center'
  ctx.font = 'italic 74px Georgia,serif'
  ctx.fillText('Über dem Nordatlantik', 900, 143)
  ctx.font = '30px Georgia,serif'
  ctx.fillText('DIE LETZTE NACHT     ·     14. – 15. APRIL 1912     ·     FIKTIVE STERNBILDER', 900, 876)
  skies.forEach(({ title, coordinates, close, color }, i) => {
    ctx.save()
    ctx.translate(350 + i * 550, 455)
    ctx.strokeStyle = '#' + color.toString(16)
    ctx.fillStyle = ctx.strokeStyle
    ctx.font = '42px Georgia,serif'
    ctx.fillText(title, 0, 318)
    ctx.beginPath()
    ctx.arc(0, 0, 240, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.save()
    ctx.scale(1.67, 1.67)
    drawFigure(ctx, i, '#' + color.toString(16))
    ctx.restore()
    ctx.lineWidth = 3
    ctx.beginPath()
    for (const [x, y] of [...coordinates, ...close.map((idx) => coordinates[idx])])
      ctx.lineTo(x * 1670, -y * 1670)
    ctx.stroke()
    ctx.shadowColor = ctx.strokeStyle
    ctx.shadowBlur = 16
    ctx.fillStyle = '#fffbec'
    for (const [x, y] of coordinates) {
      ctx.save()
      ctx.translate(x * 1670, -y * 1670)
      ctx.fill(new Path2D('M0 -21 L5 -5 L18 0 L5 5 L0 21 L-5 5 L-18 0 L-5 -5 Z'))
      ctx.restore()
    }
    ctx.restore()
  })
  return card
}
