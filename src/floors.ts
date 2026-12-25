import * as T from 'three'

// Floor coverings laid in squares. One drawing serves every size of floor.
type Laying = { size: number; draw: (a: CanvasRenderingContext2D, side: number) => void; rough: number }
function mottle(a: CanvasRenderingContext2D, side: number, strength: number) {
  // Fine flecks of the cork that linoleum is made of.
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 2600; i++) {
    a.fillStyle = next() < 0.5 ? `rgba(255,250,235,${strength})` : `rgba(40,28,18,${strength})`
    a.fillRect(next() * side, next() * side, 1 + next() * 2, 1 + next() * 2)
  }
}
const squares =
  (light: string, dark: string, seam: string) => (a: CanvasRenderingContext2D, side: number) => {
    const h = side / 2
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      a.fillStyle = (i + j) % 2 ? dark : light
      a.fillRect(i * h, j * h, h, h)
    }
    mottle(a, side, 0.07)
    a.strokeStyle = seam
    a.lineWidth = 1.5
    for (const p of [0, h, side]) {
      a.beginPath()
      a.moveTo(p, 0)
      a.lineTo(p, side)
      a.moveTo(0, p)
      a.lineTo(side, p)
      a.stroke()
    }
  }
const layings: Record<string, Laying> = {
  // First class passages: the sources agree on tiles, not on their colours.
  passage: { size: 0.8, rough: 0.5, draw: squares('#d9d3c1', '#8f9c86', 'rgba(70,66,54,.35)') },
  // Verandah cafés: light brown and beige.
  verandah: { size: 0.6, rough: 0.46, draw: squares('#e6d9bd', '#b98a5e', 'rgba(80,58,38,.4)') },
  // Swimming bath: blue and white.
  bath: { size: 0.6, rough: 0.4, draw: squares('#eef0ea', '#8fb4c8', 'rgba(60,84,98,.3)') },
  // Second class cabins: one plain colour, assumed.
  plain: {
    size: 1.8,
    rough: 0.52,
    draw: (a, side) => {
      a.fillStyle = '#8c7455'
      a.fillRect(0, 0, side, side)
      mottle(a, side, 0.09)
    },
  },
  // Reddish composition laid straight on the steel, without joints.
  composition: {
    size: 2.4,
    rough: 0.74,
    draw: (a, side) => {
      a.fillStyle = '#a9674f'
      a.fillRect(0, 0, side, side)
      mottle(a, side, 0.1)
    },
  },
}
const laid = new Map<string, T.MeshStandardMaterial>(),
  drawn = new Map<string, T.CanvasTexture>()
export function flooring(kind: keyof typeof layings, w: number, d: number) {
  const key = kind + '/' + w.toFixed(3) + '/' + d.toFixed(3)
  const found = laid.get(key)
  if (found) return found
  const { size, draw, rough } = layings[kind]
  let sheet = drawn.get(kind)
  if (!sheet) {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    draw(c.getContext('2d')!, 512)
    sheet = new T.CanvasTexture(c)
    sheet.colorSpace = T.SRGBColorSpace
    sheet.wrapS = sheet.wrapT = T.RepeatWrapping
    sheet.anisotropy = 8
    drawn.set(kind, sheet)
  }
  const map = sheet.clone()
  map.repeat.set(w / size, d / size)
  map.needsUpdate = true
  const mat = new T.MeshStandardMaterial({ map, roughness: rough })
  laid.set(key, mat)
  return mat
}
