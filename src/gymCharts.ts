import * as T from 'three'
import { Craft, brass, half, pi, sides, rng } from './craft.ts'
import { border } from './joinery.ts'

type Paint = CanvasRenderingContext2D
const materials = new Map<string, T.MeshStandardMaterial>()
function painting(name: string, w: number, h: number, draw: (d: Paint) => void) {
  if (materials.has(name)) return materials.get(name)!
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  if (name === 'linoleum') map.repeat.set(4, 10)
  if (name === 'frost') map.repeat.set(2, 4)
  const m = new T.MeshStandardMaterial({ map, roughness: 0.302 })
  if (name === 'linoleum') {
    m.bumpMap = map
    m.bumpScale = 0.003
  } else if (name === 'frost') {
    m.bumpMap = map
    m.bumpScale = 0.0022
    // Ground glass scatters the daylight behind it evenly.
    m.roughness = 0.62
    m.emissive.setHex(0x2b3134)
    m.transparent = true
    m.opacity = 0.86
    m.depthWrite = false
  } else {
    m.emissiveMap = map
    m.emissive.setScalar(0.58)
  }
  materials.set(name, m)
  return m
}
export function linoleum() {
  return painting('linoleum', 512, 512, (d) => {
    // Waxed and walked on: no two squares have quite the same tone.
    const tones = ['#d3cab8', '#cbc1ae', '#d8d0bf', '#c6bca8', '#d0c6b2']
    for (let i = 0; i < 16; i++) {
      d.fillStyle = tones[(i * 7 + (i >> 2)) % 5]
      d.fillRect((i % 4) * 128, (i >> 2) * 128, 128, 128)
    }
    d.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
      d.strokeStyle = i % 3 ? '#7d6f5c1c' : '#f4eee01f'
      d.lineWidth = 1.5 + (i % 4)
      const x = (i * 97.3) % 512,
        y = (i * i * 31.7) % 512
      d.beginPath()
      d.moveTo(x, y)
      d.quadraticCurveTo(x + 16, y + 7 * Math.sin(i), x + 20 + (i % 5) * 9, y + 22 * Math.sin(i * 2.3))
      d.stroke()
    }
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 4; j++) {
        d.save()
        d.translate(i * 128, j * 128)
        d.lineWidth = 1.6
        d.strokeStyle = '#75695a'
        d.strokeRect(0, 0, 128, 128)
        d.rotate(pi / 4)
        d.fillStyle = '#5f3f2d'
        d.fillRect(-12, -12, 24, 24)
        d.restore()
      }
    for (let j = 0; j < 12000; j++) {
      d.fillStyle = j % 2 ? '#4433200a' : '#ffffff16'
      d.fillRect((j * 73.77) % 512, (j * j * 54.68) % 512, 2, 2)
    }
  })
}
export function cathedral() {
  return painting('frost', 384, 384, (d) => {
    d.fillStyle = '#eef3ef'
    d.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 4800; i++) {
      const x = (i * i * 67.397) % 384,
        y = (i * 63.589) % 384
      d.fillStyle = i % 2 ? '#c9d6d61c' : '#ffffff2e'
      d.beginPath()
      d.ellipse(x, y, 7 + (i % 6), 5 + (i % 5), i, 0, 2 * pi)
      d.fill()
    }
  })
}
function cartouche(d: Paint, title: string) {
  d.fillStyle = '#fcf2d4'
  d.fillRect(0, 0, 1536, 768)
  d.lineWidth = 5
  d.strokeStyle = '#725533'
  d.strokeRect(28, 28, 1480, 712)
  d.fillStyle = '#243342'
  d.textAlign = 'center'
  d.font = 'bold 44px Georgia'
  d.fillText('W H I T E   S T A R   L I N E', 768, 95)
  d.fillStyle = '#a3331e'
  for (const x of [320, 1216]) {
    d.fillRect(x - 56, 49, 112, 56)
    d.fillStyle = '#fff9df'
    d.fillText('★', x, 93)
    d.fillStyle = '#a3331e'
  }
  d.font = 'italic 33px Georgia'
  d.fillText(title, 768, 714)
}
function atlas(d: Paint) {
  cartouche(d, 'Ocean Services')
  d.save()
  d.translate(64, 111)
  d.scale(1.395, 1.16)
  d.fillStyle = '#aac5cc'
  d.fillRect(0, 0, 1008, 468)
  d.strokeStyle = '#577689'
  d.lineWidth = 0.49
  for (let x = 0; x < 1008; x += 42) d.strokeRect(x, 0, 42, 468)
  for (let y = 0; y < 468; y += 39) d.strokeRect(0, y, 1008, 39)
  const land = [
    '25 69 81 39 124 44 156 20 246 35 278 70 303 64 336 110 278 145 249 181 241 202 225 173 185 174 189 192 223 209 235 234 209 222 153 202 133 157 93 109 105 91 33 104 74 77',
    '213 224 265 217 307 244 361 269 348 309 316 328 298 363 277 394 279 423 250 396 246 350 241 310 213 292 196 259',
    '292 13 383 9 424 36 365 56 338 91 311 61',
    '437 151 460 133 488 125 503 101 539 88 494 99 484 75 534 42 563 61 649 44 688 27 745 51 815 29 867 52 949 42 996 73 921 105 886 132 875 168 821 186 796 218 785 261 751 215 717 201 674 250 645 201 587 172 596 201 553 203 529 163 543 137 521 131 491 150 454 164',
    '449 169 493 154 553 173 585 221 620 218 577 267 574 302 532 365 508 353 485 298 485 255 444 247 416 221 427 190',
    '808 319 881 294 916 325 909 370 880 392 839 364 798 379 778 353',
    '944 408 949 391 973 365 967 390',
    '588 320 605 287 601 321 585 334',
    '747 257 794 284 817 292 774 291',
    '823 269 838 252 859 283 897 278 915 298 857 284',
    '857 178 883 150 890 132 892 169',
    '443 127 449 91 459 105 464 122',
    '421 128 432 106 438 118',
  ]
  const coast = rng(1912114)
  for (const [i, row] of land.entries()) {
    const points = row.split(' ').map(Number)
    d.beginPath()
    for (let j = 0; j < points.length; j += 2) {
      const x = points[j],
        y = points[j + 1]
      const dx = points[(j + 2) % points.length] - x,
        dy = points[(j + 3) % points.length] - y
      const n = Math.ceil(Math.hypot(dx, dy) / 3.1)
      d.lineTo(x, y)
      for (let k = 1; k < n; k++)
        d.lineTo(x + (dx * k) / n + 6 * (coast() - 0.5), y + (dy * k) / n + 6 * (coast() - 0.5))
    }
    d.closePath()
    d.fillStyle = ['#b69d6d', '#b1ac7b', '#d5cead', '#abb283'][i % 4]
    d.strokeStyle = '#515441'
    d.lineWidth = 1.4
    d.fill()
    d.stroke()
  }
  d.fillStyle = '#3f4d45'
  d.font = 'bold 14px Georgia'
  for (const [x, y, name] of [
    [192, 103, 'N. AMERICA'],
    [279, 286, 'S. AMERICA'],
    [508, 212, 'AFRICA'],
    [720, 120, 'A S I A'],
    [861, 343, 'AUSTRALIA'],
  ] as const)
    d.fillText(name, x, y)
  d.fillStyle = '#374d63'
  d.font = 'italic 12px Georgia'
  for (const [x, y, name] of [
    [85, 316, 'Pacific Ocean'],
    [380, 179, 'Atlantic'],
    [379, 195, 'Ocean'],
    [670, 327, 'Indian Ocean'],
    [919, 212, 'Pacific Ocean'],
  ] as const)
    d.fillText(name, x, y)
  d.strokeStyle = '#a02624'
  d.lineWidth = 1.8
  for (const [x, z, a, b, u, v, l, m] of [
    [452, 119, 406, 97, 321, 127, 269, 146],
    [446, 111, 397, 73, 311, 94, 298, 119],
    [444, 112, 353, 68, 322, 84, 280, 137],
    [452, 119, 392, 269, 417, 386, 525, 361],
    [525, 361, 652, 433, 748, 412, 805, 374],
    [805, 374, 852, 443, 909, 407, 956, 394],
    [452, 119, 354, 199, 241, 419, 266, 430],
    [266, 430, 211, 446, 94, 412, 0, 407],
    [1008, 407, 986, 406, 982, 398, 956, 394],
  ]) {
    d.beginPath()
    d.moveTo(x, z)
    d.bezierCurveTo(a, b, u, v, l, m)
    d.stroke()
  }
  for (const [x, y] of [
    [452, 119],
    [444, 112],
    [269, 146],
    [298, 119],
    [525, 361],
    [805, 374],
    [956, 394],
    [909, 383],
  ]) {
    d.beginPath()
    d.arc(x, y, 3.68, 0, 2 * pi)
    d.fillStyle = '#a02624'
    d.fill()
  }
  d.fillStyle = '#273331'
  d.font = 'bold 12px Georgia'
  for (const [x, y, name] of [
    [230, 145, 'New York'],
    [415, 101, 'Liverpool'],
    [409, 132, 'Southampton'],
    [528, 376, 'Cape Town'],
    [941, 421, 'Wellington'],
    [864, 398, 'Melbourne'],
  ] as const)
    d.fillText(name, x, y)
  d.restore()
}
function section(d: Paint) {
  cartouche(d, 'R.M.S. Olympic   ·   R.M.S. Titanic')
  d.save()
  d.translate(55, 131)
  d.beginPath()
  d.moveTo(21, 87)
  d.lineTo(181, 87)
  d.lineTo(206, 107)
  d.lineTo(1199, 107)
  d.lineTo(1226, 87)
  d.lineTo(1406, 87)
  d.quadraticCurveTo(1387, 256, 1283, 269)
  d.lineTo(149, 269)
  d.quadraticCurveTo(78, 201, 21, 87)
  d.closePath()
  d.fillStyle = '#34424c'
  d.fill()
  d.save()
  d.clip()
  for (let j = 0; j < 11; j++) {
    const y = 81 + 16 * j
    for (let i = 0; i < 72; i++) {
      d.fillStyle = ['#dec695', '#b77f60', '#b3bfaf', '#eae5bc'][Math.floor(i / 8 + j / 3) % 4]
      d.fillRect(i * 19 + 39, y, 17, 14)
    }
  }
  d.fillStyle = '#9f3e30'
  d.fillRect(0, 251, 1424, 24)
  d.restore()
  d.fillStyle = '#403e35'
  for (const x of [339, 554, 776, 996]) {
    d.fillRect(x, 5, 50, 76)
    d.fillStyle = '#d3a446'
    d.fillRect(x, 26, 50, 49)
    d.fillStyle = '#403e35'
    d.fillRect(x + 7, 77, 37, 151)
    for (let j = 0; j < 6; j++) d.fillRect(x, 25 + j * 9, 50, 1)
  }
  for (let j = 0; j < 3; j++) d.fillRect(262 + j * 33, 73 + j * 13, 910 - j * 48, 3)
  d.strokeStyle = '#463d30'
  d.lineWidth = 1.94
  for (const x of [165, 1257]) {
    d.fillRect(x, -1, 4, 99)
    d.beginPath()
    d.moveTo(x - 102, 88)
    d.lineTo(x, 3)
    d.lineTo(x + 117, 89)
    d.stroke()
  }
  for (let n = 0; n < 8; n++) {
    const x = 270 + n * 114
    d.beginPath()
    d.moveTo(x, 63)
    d.lineTo(x + 79, 63)
    d.lineTo(x + 68, 71)
    d.lineTo(x + 7, 71)
    d.closePath()
    d.stroke()
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 118; i++) d.fillRect(236 + i * 8, 79 + 12 * j, 4, 7)
  for (let i = 0; i < 17; i++) {
    const x = 265 + i * 52
    d.beginPath()
    d.arc(x, 224, 18, 0, 2 * pi)
    d.fill()
    for (let j = 0; j < 3; j++) {
      d.beginPath()
      d.arc(x - 9 + j * 9, 232, 3, 0, 2 * pi)
      d.fillStyle = '#f1d2a5'
      d.fill()
      d.fillStyle = '#403e35'
    }
  }
  d.fillStyle = '#a0552a'
  for (let j = 0; j < 6; j++) {
    const x = 144 + j * 226
    d.fillRect(x, -4, 1, 283)
    d.font = 'bold 17px Georgia'
    d.fillText(String.fromCharCode(65 + j), x, 299)
  }
  for (let i = 0; i < 6; i++) {
    d.save()
    d.translate(i * 226 + 144, 309)
    d.fillStyle = '#1f3038'
    d.font = 'bold 19px Georgia'
    d.fillText('SECTION  ' + String.fromCharCode(65 + i), 0, 207)
    const width = [46, 72, 94, 94, 77, 41][i]
    for (let j = 0; j < 11; j++) {
      const h = j * 16,
        a = width * (1 - 0.68 * (j / 11) ** 4)
      d.fillStyle = j % 2 ? '#975f46' : '#bca672'
      d.fillRect(-a, h, a * 2, 14)
      for (let n = -2; n <= 2; n++) {
        d.fillStyle = '#fff4ca'
        d.fillRect((a * n) / 3, h + 1, 2, 14)
      }
    }
    d.restore()
  }
  d.restore()
}
export function charts(k: Craft, W: number) {
  const a = new Craft()
  for (const s of sides) {
    const u = s * 1.539
    a.box('0', u, 1.669, 0.09, 3.084, 1.75, 0.127)
    border(a, u, 1.669, 0.157, 2.891, 1.56, '1', 0.101)
    border(a, u, 1.669, 0.208, 2.805, 1.474, brass, 0.021)
    a.box(
      painting(s < 0 ? 'routes' : 'section', 1536, 768, s < 0 ? atlas : section),
      u,
      1.669,
      0.163,
      2.794,
      1.462,
      0.011,
    )
    a.box('0', u, 0.446, 0.159, 3.082, 0.816, 0.303)
    for (let j = -1; j <= 1; j++) {
      const x = u + j * 0.949
      border(a, x, 0.405, 0.327, 0.83, 0.547, '1', 0.037)
      a.box('0', x, 0.405, 0.325, 0.749, 0.479, 0.046)
      a.ball(brass, x, 0.626, 0.369, 0.019)
    }
  }
  for (const y of [0.786, 0.841, 2.503, 2.581]) a.box('0', 0, y, 0.192, 6.253, 0.065, y < 1 ? 0.405 : 0.259)
  for (const x of [-3.048, 0, 3.048]) {
    a.box('0', x, 1.642, 0.167, 0.147, 1.664, 0.101)
    for (let i = -2; i <= 2; i++) a.tube(brass, x + i * 0.021, 1.669, 0.219, 0.006, 1.459)
  }
  k.merge(a, W, 0, 0, -half)
}
