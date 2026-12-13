import * as T from 'three'
import { pi, half, rng } from './craft.ts'

// A single relief tile. Build lazily, so importing the navigation model does
// not require a drawing context. Material instances survive re-entry.
type Pattern = 'linoleum' | 'ceiling' | 'damask' | 'napery' | 'china'
const patterns = new Map<Pattern, T.MeshStandardMaterial>()
export function pattern(kind: Pattern) {
  const existing = patterns.get(kind)
  if (existing) return existing
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!,
    random = rng(19120412)
  const base = (tone: string) => {
    g.fillStyle = tone
    g.fillRect(0, 0, 512, 512)
  }
  const circle = (x: number, y: number, r: number, tone: string) => {
    g.beginPath()
    g.arc(x, y, r, 0, pi * 2)
    g.fillStyle = tone
    g.fill()
  }
  let u = 1,
    v = 1
  if (kind === 'linoleum') {
    // 9-inch squares. Concave edges, split leaf points and a centre plug
    // follow the inlaid red/cream and green/cream Olympic samples.
    base('#34362b')
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.save()
        g.translate(128 + 256 * i, 128 + 256 * j)
        const field = i === j ? '#3c5149' : '#69473c'
        g.fillStyle = field
        g.fillRect(-127, -127, 254, 254)
        g.beginPath()
        g.moveTo(29, -77)
        for (let q = 0; q < 4; q++) {
          g.bezierCurveTo(46, -98, 69, -97, 77, -73)
          g.quadraticCurveTo(98, -61, 77, -29)
          g.bezierCurveTo(10, -50, 10, 50, 77, 29)
          g.rotate(half)
        }
        g.fillStyle = '#caba98'
        g.fill()
        g.strokeStyle = '#382718'
        g.lineWidth = 1.25
        g.stroke()
        circle(0, 0, 19, field)
        g.restore()
      }
    for (let i = 0; i < 3900; i++) {
      g.fillStyle = i % 2 ? '#fff4da16' : '#201a160d'
      g.fillRect(random() * 512, random() * 512, random() * 5, random() * 4)
    }
    u = 61
    v = 47
  } else if (kind === 'ceiling') {
    base('#e9dfcd')
    for (const [dx, dy, color] of [
      [3, 5, '#baa887'],
      [-2, -3, '#fffef4'],
      [0, 0, '#dbd1bb'],
    ] as const) {
      g.strokeStyle = color
      g.lineWidth = 5
      for (let i = -1; i <= 2; i++)
        for (let j = -1; j <= 2; j++) {
          if ((i + j) % 2 === 1) continue
          g.save()
          g.translate(128 + i * 256 + dx, 128 + j * 256 + dy)
          g.beginPath()
          for (let q = 0; q < 4; q++) {
            g.moveTo(-128, -128)
            g.lineTo(-61, -128)
            g.bezierCurveTo(-62, -40, 62, -40, 61, -128)
            g.lineTo(128, -128)
            g.rotate(half)
          }
          g.stroke()
          g.restore()
        }
    }
    u = 32
    v = 25
  } else if (kind === 'damask') {
    base('#842033')
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.save()
        g.translate(i * 128 + 64, j * 128 + 64)
        g.rotate(pi / 4)
        for (let k = 0; k < 4; k++) {
          g.beginPath()
          g.moveTo(1, 16)
          g.bezierCurveTo(-38, 36, -4, 59, -12, 83)
          g.bezierCurveTo(9, 69, 29, 54, 12, 40)
          g.bezierCurveTo(-2, 31, -12, 42, -2, 51)
          g.bezierCurveTo(-17, 44, -7, 26, 1, 16)
          g.fillStyle = '#c79658'
          g.fill()
          g.strokeStyle = '#e7c18a'
          g.lineWidth = 2
          g.stroke()
          circle(15, 18, 6, '#cb9753')
          g.rotate(half)
        }
        circle(0, 0, 11, '#dfa661')
        g.restore()
      }
  } else if (kind === 'china') {
    base('#fffefa')
    for (const [r, w] of [
      [244, 6],
      [234, 1],
      [223, 2],
      [175, 2],
    ]) {
      g.strokeStyle = '#28436f'
      g.lineWidth = w
      g.beginPath()
      g.arc(256, 256, r, 0, pi * 2)
      g.stroke()
    }
    for (let j = 0; j < 72; j++) {
      if (j < 3 || j > 69) continue
      const angle = (pi * j) / 36
      circle(256 + 205 * Math.sin(angle), 256 - 205 * Math.cos(angle), 3.7, '#527393')
    }
    g.translate(256, 52)
    g.beginPath()
    g.moveTo(-23, -16)
    g.lineTo(-23, 16)
    g.lineTo(23, 16)
    g.lineTo(10, 0)
    g.lineTo(23, -16)
    g.closePath()
    g.fillStyle = '#ab1f28'
    g.fill()
    g.translate(-6, 0)
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 5 : 12
      g.lineTo(Math.sin((i * pi) / 5) * r, -Math.cos((i * pi) / 5) * r)
    }
    g.fillStyle = '#fff'
    g.fill()
  } else {
    base('#f9f6ed')
    for (let i = 0; i < 512; i += 3) {
      g.fillStyle = '#d2c7b259'
      g.fillRect(i, 0, 1, 512)
      g.fillRect(0, i, 512, 1)
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.save()
        g.translate(64 + i * 128, 64 + j * 128)
        for (let u = 0; u < 8; u++) {
          g.beginPath()
          g.ellipse(32, 0, 21, 8, 0, 0, 2 * pi)
          g.fillStyle = '#fff9ee66'
          g.fill()
          g.rotate(pi * 0.25)
        }
        g.restore()
      }
    u = 6
    v = 1
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(u, v)
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: kind === 'ceiling' ? 0.037 : 0.005,
    side: kind === 'napery' ? T.DoubleSide : T.FrontSide,
    roughness: kind === 'china' ? 0.264 : kind === 'linoleum' ? 0.516 : 0.78,
  })
  patterns.set(kind, mat)
  return mat
}
