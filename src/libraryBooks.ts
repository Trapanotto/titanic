import * as T from 'three'
import { Craft, brass, group, half, pi, type Tick } from './craft.ts'
import type { Seat } from './walk.ts'

// Original reading samples, not transcriptions or passenger testimony.
const volumes = [
  {
    cloth: '#27574b',
    title: 'Über den Atlantik',
    sub: 'Der letzte Leuchtturm',
    lines: [
      'Die Kinder zählten mit,',
      'solange das Licht noch',
      'zu sehen war. Alle zehn',
      'Sekunden blitzte es auf.',
      'Dann kam es nicht mehr.',
      '',
      'Eine Weile zählte die',
      'Kleine weiter. Ihr Bruder',
      'nahm sie bei der Hand.',
      'Sie gingen unter Deck.',
    ],
  },
  {
    cloth: '#642d29',
    title: 'Briefe von Bord',
    sub: 'Ein freier Platz',
    lines: [
      'Liebe Klara,',
      '',
      'mein Platz am Fenster',
      'ist heute ein Schreibpult.',
      'Unter dem Tintenfaß',
      'liegt ein Stück Filz.',
      'Der Herr nebenan hat',
      'es mir geliehen, weil er',
      'das Klappern nicht mehr',
      'ertragen konnte.',
    ],
  },
  {
    cloth: '#243e57',
    title: 'An der Reling',
    sub: 'Die Nachtwache',
    lines: [
      'Die Promenade war leer.',
      'Auf der anderen Seite',
      'der Scheiben las noch',
      'eine Dame im Schein der',
      'kleinen Tischlampe.',
      '',
      'Wenn sie ein Blatt',
      'wandte, lief ein heller',
      'Streifen über das Glas',
      'und erlosch sogleich.',
    ],
  },
  {
    cloth: '#61472c',
    title: 'Aus dem Hafen',
    sub: 'Der Koffer',
    lines: [
      'Auf dem Deckel standen',
      'vier Namen von Städten,',
      'die sie nie gesehen hatte.',
      'Der Koffer stammte von',
      'ihrem Onkel.',
      '',
      'Behutsam strich sie den',
      'neuen Zettel an. Er war',
      'der erste, der ihren',
      'eigenen Namen trug.',
    ],
  },
]
const stock = new Map<string, T.MeshStandardMaterial>()
function page(i: number, kind: 'cover' | 'left' | 'right') {
  const key = i + kind,
    prev = stock.get(key)
  if (prev) return prev
  const { cloth, title, sub, lines } = volumes[i]
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 896
  const g = c.getContext('2d')!,
    cover = kind === 'cover'
  g.fillStyle = cover ? cloth : '#fff3d3'
  g.fillRect(0, 0, 640, 896)
  const shadow = g.createLinearGradient(kind === 'left' ? 640 : 0, 0, kind === 'left' ? 552 : 88, 0)
  shadow.addColorStop(0, '#341d0f81')
  shadow.addColorStop(1, '#35120b00')
  g.fillStyle = shadow
  g.fillRect(0, 0, 640, 896)
  g.textAlign = 'center'
  g.fillStyle = g.strokeStyle = cover ? '#e3bf78' : '#472a1d'
  if (kind !== 'right') {
    for (const a of [33, 44, 62]) {
      g.lineWidth = a === 44 ? 6 : 2
      g.strokeRect(a, a, 640 - 2 * a, 896 - 2 * a)
    }
    g.font = '600 51px Georgia'
    g.fillText(title, 320, 303, 448)
    g.font = 'italic 35px Georgia'
    g.fillText('Reisebilder', 320, 381)
    for (let j = 0; j < 3; j++) {
      g.beginPath()
      for (let u = -87; u < 88; u++) g.lineTo(320 + u, 497 + j * 17 + 5 * Math.sin(0.103 * u))
      g.stroke()
    }
    g.font = '31px Georgia'
    g.fillText('MDCCCCXI', 320, 739)
  } else {
    g.font = 'bold 46px Georgia'
    g.fillText(sub, 320, 134, 492)
    g.fillRect(239, 174, 162, 3)
    g.textAlign = 'left'
    g.font = '41px Georgia'
    for (const [n, line] of lines.entries()) g.fillText(line, 81, 268 + n * 51, 502)
    g.textAlign = 'center'
    g.font = '26px Georgia'
    g.fillText('1', 320, 834)
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 12
  map.colorSpace = T.SRGBColorSpace
  const m = new T.MeshStandardMaterial({ map, roughness: cover ? 0.64 : 0.876 })
  stock.set(key, m)
  return m
}
const binding = new T.SphereGeometry(1, 14, 8)
export function circulation(root: T.Group, ticks: Tick[]) {
  const books: { x: number; z: number; cover: T.Group; angle: number }[] = []
  let active: (typeof books)[number] | undefined
  root.userData.read = (seat?: Seat) => {
    active = seat && books.find((q) => Math.hypot(seat.x - q.x, seat.z - q.z) < 0.052)
  }
  ticks.push((t, dt) => {
    for (const book of books) {
      const target = active === book ? 1 : 0
      if (book.angle === target) continue
      book.angle = T.MathUtils.clamp(book.angle + (target ? 1 : -1) * dt * 1.21, 0, 1)
      const a = book.angle
      book.cover.rotation.z = a * a * (3 - 2 * a) * pi
    }
  })
  return function addBook(x: number, z: number, yaw: number) {
    const i = books.length
    const stand = group(root, x, 0.757, z)
    stand.rotation.y = yaw
    // Desk depth, inclined rest and seat clearance are matched to the camera at 1.162 m.
    const rest = group(stand, 0, 0.074, -0.48)
    rest.rotation.x = 0.378
    const base = new Craft(),
      a = new Craft(),
      lid = new Craft()
    base.box('1', 0, 0.039, -0.576, 0.438, 0.069, 0.049)
    base.rod(brass, [-0.183, 0, -0.611], [-0.183, 0.096, -0.611], 0.009)
    base.rod(brass, [0.183, 0, -0.611], [0.183, 0.096, -0.611], 0.009)
    base.bake(stand)
    a.box('1', 0, -0.01, 0, 0.472, 0.022, 0.327)
    a.box(0x4e271b, 0.106, 0.005, 0, 0.219, 0.009, 0.306)
    a.box(0xe2cc9d, 0.106, 0.021, 0, 0.206, 0.025, 0.291)
    a.box(page(i, 'right'), 0.106, 0.034, 0, 0.206, 0.001, 0.29)
    a.box(brass, 0, 0.012, 0.159, 0.466, 0.036, 0.008)
    for (let j = 0; j < 5; j++) a.box(0xd0b686, 0.106, 0.012 + j * 0.004, 0.146, 0.205, 0.001, 0.001)
    a.put(binding, 0x491f11, [0.001, 0.024, 0], [0.012, 0.021, 0.154])
    for (const s of [-0.119, -0.103, 0.103, 0.119]) a.tube(brass, 0.001, 0.025, s, 0.018, 0.005, 1, 12, 0, half)
    a.bake(rest)
    const cover = group(rest, 0, 0.036, 0)
    cover.userData.libraryBinding = i
    lid.box(0x3f2819, 0.108, 0.005, 0, 0.218, 0.009, 0.306)
    lid.box(page(i, 'cover'), 0.108, 0.0098, 0, 0.217, 0.001, 0.305)
    lid.box(page(i, 'left'), 0.108, -0.0008, 0, 0.203, 0.001, 0.29, pi)
    lid.bake(cover)
    books.push({ x, z, cover, angle: 0 })
  }
}
