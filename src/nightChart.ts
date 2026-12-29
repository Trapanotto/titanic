import { drawFigure } from './nightFigures.ts'

// Fictional constellations on tangent planes around the observer.
function constellation(
  key: 'kite' | 'sail' | 'whale',
  title: string,
  yaw: number,
  color: number,
  coordinates: number[][],
  close: number[],
) {
  return { key, title, yaw, color, coordinates, close }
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
