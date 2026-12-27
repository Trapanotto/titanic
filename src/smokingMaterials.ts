import * as T from 'three'
import { finish, pi, rng, sides } from './craft.ts'

type Brush = CanvasRenderingContext2D
function canvas(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  // The grain is worked in by the processor.
  return c.getContext('2d', { willReadFrequently: true })!
}
function surface(g: Brush, roughness: number, bumpScale = 0, light = 0, grain = 0) {
  if (grain && g.canvas?.width) {
    const { width: w, height: h } = g.canvas,
      img = g.getImageData(0, 0, w, h),
      r = rng(348)
    for (let p = 0; p < img.data.length; p += 4) {
      const n = (r() + r() - 1) * grain
      for (let j = p; j < p + 3; j++) img.data[j] += n
    }
    g.putImageData(img, 0, 0)
  }
  const map = new T.CanvasTexture(g.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness,
    ...(bumpScale ? { bumpMap: map, bumpScale } : {}),
    ...(light ? { emissiveMap: map, emissive: new T.Color().setScalar(light) } : {}),
  })
}
function lines(g: Brush, d: string, c: string, w: number, fill?: string) {
  if (typeof Path2D === 'undefined') return
  const p = new Path2D(d)
  if (fill) {
    g.fillStyle = fill
    g.fill(p)
  }
  g.strokeStyle = c
  g.lineWidth = w
  g.stroke(p)
}
function disc(g: Brush, x: number, y: number, r: number, c: string, l?: string, w = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, pi * 2)
  g.fillStyle = c
  g.fill()
  if (l) {
    g.strokeStyle = l
    g.lineWidth = w
    g.stroke()
  }
}
// Four petals in two nested squares. Matched to the floor visible on H1548.
function lino() {
  const g = canvas(384),
    blue = '#38404d',
    clay = '#814139',
    rose = '#a57956'
  g.fillStyle = clay
  g.fillRect(0, 0, 384, 384)
  for (const [w, col] of [
    [9, blue],
    [40, rose],
    [50, blue],
    [77, clay],
  ] as const) {
    g.fillStyle = col
    g.fillRect(w, w, 384 - 2 * w, 384 - 2 * w)
  }
  g.translate(192, 192)
  for (let i = 0; i < 4; i++) {
    lines(g, 'M0 0 Q-70 -16 -83 -83 Q-20 -78 0 -40 Q20 -78 83 -83 Q70 -16 0 0', blue, 5, blue)
    lines(g, 'M-81 -84 Q-53 -91 -40 -66 Q-70 -58 -81 -84', blue, 3, rose)
    g.rotate(pi * 0.5)
  }
  disc(g, 0, 0, 33, clay, rose, 5)
  const m = surface(g, 0.52, 0.002, 0, 16)
  m.map!.repeat.set(63, 65)
  return m
}
function leather() {
  const g = canvas(512)
  g.fillStyle = '#344b3a'
  g.fillRect(0, 0, 512, 512)
  for (let x = -64; x <= 576; x += 128)
    for (let y = -64; y <= 576; y += 128) {
      g.save()
      g.translate(x, y)
      for (let i = 0; i < 4; i++) {
        lines(
          g,
          'M0 -5C-7 -33 -14 -48 9 -52C32 -56 35 -22 16 -22C-3 -22 12 -46 19 -35M12 -51 C33 -57 56 -61 56 -37 Q58 -19 45 -26Q37 -36 48 -44Q31 -49 25 -38 M6 -19Q38 -5 36 -18Q28 -18 6 -19',
          '#29382c',
          8,
        )
        lines(
          g,
          'M0 -5C-7 -33 -14 -48 9 -52C32 -56 35 -22 16 -22C-3 -22 12 -46 19 -35M12 -51 C33 -57 56 -61 56 -37 Q58 -19 45 -26Q37 -36 48 -44Q31 -49 25 -38 M6 -19Q38 -5 36 -18Q28 -18 6 -19',
          '#607256',
          4,
        )
        disc(g, 0, 0, 8, '#858059')
        g.rotate(pi * 0.5)
      }
      g.restore()
    }
  return surface(g, 0.39, 0.004, 0, 24)
}
// Mother-of-pearl scrollwork in narrow mahogany strips.
function marquetry(count: number) {
  const g = canvas(192, 332 * count)
  if (typeof Path2D === 'undefined') return surface(g, 0.3)
  const pearl = g.createLinearGradient(0, 0, 128, 229)
  // Shell set in brown wood under a common varnish: a glint, not a stencil.
  pearl.addColorStop(0, '#8d6c4a')
  pearl.addColorStop(0.25, '#b99c78')
  pearl.addColorStop(0.41, '#889083')
  pearl.addColorStop(0.73, '#c9b08a')
  pearl.addColorStop(1, '#a37d53')
  g.fillStyle = '#5a2f20'
  g.fillRect(0, 0, 192, 332 * count)
  g.lineCap = 'round'
  for (let n = 0; n < count; n++) {
    g.save()
    g.translate(96, 166 + 332 * n)
    g.strokeStyle = pearl
    g.fillStyle = pearl
    for (const s of sides)
      for (const a of sides) {
        g.save()
        g.scale(s, a)
        g.lineWidth = 3
        g.stroke(
          new Path2D(
            'M0 36Q16 76 55 55 C81 39 75 1 54 4 C25 9 51 43 56 23 M17 61C-3 82 11 130 49 122 C96 111 78 61 58 72 Q31 92 60 100 Q77 99 64 86M6 152Q25 119 55 127Q76 130 76 149',
          ),
        )
        g.fill(
          new Path2D(
            'M2 112Q9 77 32 65Q16 85 22 99Q1 80 2 112M3 46Q5 12 31 9Q10 35 25 43Q19 48 11 37 L4 55 M62 54Q64 38 84 28Q80 57 62 54M12 146Q25 133 42 149L47 157Q23 158 12 146 M0 166L-6 152Q-3 135 0 131Z',
          ),
        )
        for (let j = 0; j < 7; j++) disc(g, 34 + 4 * j, 60 - j * j * 0.54, 2.1, '#b79a72')
        g.restore()
      }
    for (let i = 0; i < 8; i++) {
      g.fill(new Path2D('M0 0Q-15 -13 0 -31Q15 -13 0 0'))
      g.rotate(pi / 4)
    }
    disc(g, 0, 0, 7, '#573321')
    g.restore()
  }
  g.strokeStyle = '#96703f'
  g.lineWidth = 3
  g.strokeRect(6, 6, 180, g.canvas.height - 12)
  return surface(g, 0.27, 0.004, 0.035, 14)
}

function painting() {
  const g = canvas(1408, 642),
    r = rng(1912)
  const grad = g.createLinearGradient(0, 0, 0, 642)
  for (const [t, c] of [
    [0, '#658898'],
    [0.32, '#c2c1aa'],
    [0.55, '#f5d4a0'],
    [0.58, '#96a8a5'],
    [0.85, '#617e86'],
    [1, '#244653'],
  ] as const)
    grad.addColorStop(t, c)
  g.fillStyle = grad
  g.fillRect(0, 0, 1408, 642)
  for (let j = 0; j < 190; j++) {
    const x = r() * 1500 - 100,
      y = 12 + r() * 282
    g.fillStyle = r() > 0.5 ? '#fff2c623' : '#ffeabc25'
    g.beginPath()
    g.ellipse(x, y, 35 + r() * 156, 4 + r() * 15, -0.06, 0, pi * 2)
    g.fill()
  }
  for (let i = 0; i < 4; i++) {
    g.beginPath()
    for (let x = 0; x <= 1410; x += 5)
      g.lineTo(x, 318 + i * 16 - Math.abs(x - 744) * 0.12 + 19 * Math.cos(i * 4 + x * 0.012) - r() * 5)
    g.lineTo(1410, 372)
    g.lineTo(0, 372)
    g.closePath()
    g.fillStyle = ['#aba699', '#8c938f', '#78878b', '#596b76'][i]
    g.fill()
  }
  for (let i = 0; i < 320; i++) {
    const x = r() * 1408
    g.fillStyle = r() < 0.43 ? '#cfb99d' : '#606e75'
    g.fillRect(x, 361 - r() * (0.054 * Math.abs(x - 710) + 12), 4 + 9 * r(), 4 + 7 * r())
  }
  for (let i = 0; i < 5200; i++) {
    const x = 1408 * r(),
      y = r() * 277
    g.fillStyle = r() > 0.34 ? '#ffebb034' : '#14293c41'
    g.fillRect(x, 365 + y, 3 + r() * y * 0.146, r() * 3 + 0.8)
  }
  for (const [x, y, size] of [
    [55, 383, 0.33],
    [293, 396, 0.65],
    [130, 365, 0.27],
    [811, 369, 0.2],
    [988, 407, 0.62],
    [1120, 395, 0.14],
    [1200, 379, 0.24],
  ]) {
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    lines(
      g,
      'M-143 -35L162 -38L130 0L-112 0Z M-67 -36L-51 -68L44 -67L51 -38 M-37 -65L-37 -106L-20 -106L-19 -64 M2 -65V-106H21V-65',
      '#263338',
      3,
      '#343c3e',
    )
    lines(
      g,
      'M-88 -24V-159M88 -17V-160M-111 -136H-65M62 -136H111M-139 -31L-88 -152L-31 -65M36 -62L88 -153L139 -35',
      '#2f3530',
      3,
    )
    for (let j = 0; j < 10; j++) {
      disc(g, -25 - 22 * j, -106 - j * 3, j * 1.2 + 12, '#48423629')
      g.fillStyle = '#444f4e59'
      g.fillRect(-130 + r() * 95, 10 + j * 11, 38 + r() * 139, 4)
    }
    g.restore()
  }
  for (const [x, y, size] of [
    [616, 394, 0.2],
    [794, 390, 0.3],
    [202, 421, 0.26],
    [351, 433, 0.23],
    [884, 465, 0.84],
    [1122, 538, 0.81],
    [524, 546, 1.22],
  ]) {
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    const sail = y === 546 ? '#a05335' : '#fcdfad'
    lines(g, 'M-88 -32L84 -34L42 0L-74 -2Z', '#302824', 3, '#382c25')
    lines(g, 'M-83 -26L67 -26M-35 -21L-41 -251M73 -30L-41 -235', '#a47c53', 3)
    lines(g, 'M-35 -227 Q-7 -80 56 -48L-28 -62Z M-40 -205L-44 -72L-97 -54Z', '#846247', 2, sail)
    lines(g, 'M-73 -16L54 -14M-31 -185L-45 -197M-29 -120L-45 -126', '#fbce92', 2)
    for (let i = 0; i < 3; i++) disc(g, -15 + i * 23, -38, 6, '#313134')
    for (let j = 0; j < 26; j++) {
      g.globalAlpha = r() * 0.4
      g.fillStyle = j < 9 ? '#152936' : sail
      g.fillRect(-60 + r() * 64, 6 + j * 4, r() * 87, 4)
    }
    g.restore()
  }
  for (let j = 0; j < 16; j++) {
    const x = 430 + r() * 675,
      y = r() * 165 + 88
    lines(g, `M${x - 12} ${y}q7 -1 12 5q5 -6 11 -7`, '#454343', 1.3)
  }
  return surface(g, 0.73, 0.001, 0.12, 20)
}

// Painted, leaded windows. The ship and tree roundels alternate along both galleries.
function glass(seed: number) {
  const g = canvas(512, 704),
    r = rng(16 + seed),
    lead = '#2c2a20'
  const colors = ['#978042', '#d3d4a9', '#74998f', '#bec0ab', '#977a40', '#cbd4c9', '#636948', '#a76a38']
  g.fillStyle = '#c49038'
  g.fillRect(0, 0, 512, 704)
  g.translate(256, 356)
  for (let x = -3; x <= 3; x++)
    for (let y = -4; y <= 4; y++) {
      g.save()
      g.translate(x * 79, y * 79)
      for (let j = 0; j < 4; j++) {
        lines(g, 'M0 0Q27 -46 40 -40Q49 -9 0 0', lead, 2.4, colors[~~(r() * 8)])
        lines(g, 'M0 -35Q22 -35 28 -24Q2 -25 0 0', lead, 1.6, colors[~~(r() * 8)])
        lines(g, 'M9 -12Q10 -44 31 -38T35 -18Q20 -9 23 -28Q26 -32 30 -26', lead, 1.62)
        g.rotate(pi / 2)
      }
      disc(g, 0, 0, 9, '#844027', lead, 2)
      disc(g, 0, 0, 4, '#d8bb69', lead, 1)
      g.restore()
    }
  for (const s of sides) {
    for (let j = -7; j <= 7; j++) {
      disc(g, s * 228, j * 44, 21, '#fde8b6', lead, 3)
      disc(g, s * 228, j * 44, 15, '#e2d3af', '#947a40', 2)
      disc(g, s * 228, j * 44, 6, '#b38950', '#f3e6b5', 3)
    }
    for (let j = -4; j <= 4; j++) disc(g, j * 45, s * 327, 21, '#fbe7b6', lead, 3)
  }
  g.scale(seed % 2 ? 0.92 : 1, 1.27)
  disc(g, 0, 0, 193, '#8a482d', lead, 6)
  disc(g, 0, 0, 182, '#e0af5e', lead, 4)
  disc(g, 0, 0, 173, '#cfddb7', lead, 4)
  for (let j = 0; j < 48; j++) {
    g.rotate(pi / 24)
    lines(g, 'M-10 -178Q0 -201 10 -178Q0 -168 -10 -178', lead, 1.4, j % 2 ? '#fbe1a4' : '#996130')
  }
  g.beginPath()
  g.arc(0, 0, 172.8, 0, pi * 2)
  g.clip()
  const waters = ['#476b70', '#749497', '#79aaaf', '#adccc0']
  for (let i = 0; i < 10; i++) {
    const y = i * 21 - 148
    lines(g, `M-172 ${y}q74 18 106 2q60 -20 132 -4 q50 11 114 -11 v240h-360Z`, lead, 2.1, colors[(i % 3) + 1])
  }
  lines(g, 'M-203 -22L-81 31L6 9L98 40L177 -31V63H-203Z', lead, 2.3, '#657151')
  for (let j = 0; j < 10; j++)
    for (let i = -3; i <= 3; i++) {
      const x = (i + r() * 0.56) * 91,
        y = 50 + j * 15
      lines(g, `M${x} ${y}q21 -14 52 -5l64 4v29h-126Z`, lead, 2.3, waters[~~(r() * 4)])
    }
  if (seed === 3) {
    // Stone lighthouse, wind-bent pine and a small cutter to starboard.
    lines(g, 'M-180 73L-110 48L-79 52L-46 23L-13 36L12 51L51 67L89 76L98 104H-172Z', lead, 2.2, '#686a51')
    lines(g, 'M-63 31L-50 -82H-17L-7 32Z M-59 -83V-96H-11V-83Z M-51 -96V-119H-20V-96Z', lead, 2.3, '#f1e3ad')
    lines(
      g,
      'M-54 -118L-34 -135L-17 -118Z M-60 13L-58 -4H-11L-9 13Z M-54 -37L-52 -56H-16L-13 -37Z',
      lead,
      2.4,
      '#ab482d',
    )
    lines(g, 'M-40 -96V-118M-31 -96V-118M-33 -29V-19M-33 22V32M-34 -130V-145', lead, 3)
    lines(g, 'M47 40L124 38L111 53H62Z M74 32L76 -32L116 31Z M69 -22L65 26L45 30Z', lead, 2, '#ecdbae')
    lines(g, 'M76 -37L80 37M-75 44L-74 27H-94L-104 28V45Z', lead, 2.2, '#d49265')
    for (let i = 0; i < 68; i++) {
      const x = -143 + r() * 205,
        y = 53 + r() * 29 - Math.cos(x * 0.021) * 11
      lines(
        g,
        `M${x} ${y} q9 -17 20 2l-4 7h-20Z`,
        lead,
        1.5,
        ['#72674f', '#79654c', '#ad8c57', '#554d39'][~~(4 * r())],
      )
    }
  } else if (seed === 4) {
    // A tall ship under square canvas.
    lines(g, 'M-153 46L-90 57L152 49L119 83L-91 90Z', lead, 3.2, '#744128')
    lines(g, 'M-147 48L-90 71L131 63M-99 93L112 86', '#e6b56b', 3.1)
    for (let j = 0; j < 15; j++) disc(g, -89 + j * 14, 78 - j * 0.39, 3, '#f6d684')
    for (const [x, y] of [
      [-88, -68],
      [-12, -133],
      [68, -84],
    ]) {
      lines(g, `M${x} 56V${y}l19 4l-19 6M-155 47L${x} ${y + 10}L151 47`, lead, 2.3, '#a54022')
      const height = (38 - y) / 3
      for (let j = 0; j < 3; j++) {
        const w = 20 + 5 * j,
          h = y + 13 + j * height
        lines(
          g,
          `M${x - w} ${h}q${w} -6 ${2 * w} -2Q${x + w - 12} ${h + 7} ${x + w + 6} ${h + height - 5}q${-w} -4 ${-2 * w - 6} 3 Q${x - w - 5} ${h + 12} ${x - w} ${h}Z`,
          lead,
          1.9,
          j === 2 ? '#ddc699' : '#fbecbe',
        )
        lines(g, `M${x - 7} ${h}q-7 12 2 ${height - 6}M${x + 7} ${h}q-7 16 3 ${height - 6}`, '#8c7653', 1.6)
      }
    }
  } else if (seed === 5) {
    disc(g, 0, 0, 153, '#e2d2aa', lead, 3)
    for (let j = 0; j < 16; j++) {
      const y = j % 4 === 0 ? -146 : j % 2 === 0 ? -114 : -88
      lines(g, `M0 0L-11 -43 L0 ${y}Z`, lead, 1.5, '#9a4c29')
      lines(g, `M0 0L11 -43 L0 ${y}Z`, lead, 1.5, '#d1b565')
      lines(g, 'M-23 -127Q-19 -114 -16 -122Q-31 -139 -8 -137', '#594631', 2)
      disc(g, 0, -161, 6, '#ca8539', lead, 1.8)
      g.rotate(pi / 8)
    }
    disc(g, 0, 0, 31, '#966539', lead, 3)
    disc(g, 0, 0, 21, '#ebd391', lead, 2)
  } else if (seed === 2) {
    lines(g, 'M-156 105Q-78 54 -18 102Q54 60 173 74L181 181H-158Z', lead, 3, '#77805b')
    for (const [x, y] of [
      [-90, -55],
      [56, -76],
      [-13, -23],
    ]) {
      lines(g, `M${x} ${y}l-8 43L${x - 20} 114h34Z`, lead, 3, '#916746')
      for (let i = 0; i < 51; i++) {
        const dx = x + r() * 117 - 56,
          dy = y + r() * 88 - 42
        lines(
          g,
          `M${dx} ${dy}q-10 -19 3 -16q3 -13 18 -7q18 -2 11 15q-15 9 -32 8Z`,
          lead,
          1.7,
          ['#50653b', '#a99045', '#72783c', '#868347'][~~(r() * 4)],
        )
      }
      lines(g, `M${x - 10} 91L${x} ${y + 16} l-33 -14L${x} ${y}M${x} ${y + 46}l31 -33`, lead, 3)
    }
  } else {
    if (seed) g.scale(-1, 1)
    lines(g, 'M-138 54L153 54L102 100H-101Z', lead, 4, seed ? '#99452c' : '#654433')
    lines(
      g,
      'M-134 64L136 64M-118 82L115 82M-85 54L-91 -88M-26 58L-33 -146M41 51L36 -99M-139 55L-32 -135L156 53',
      lead,
      3,
    )
    lines(g, 'M-31 -130L-5 -130L-14 -119H-31Z', lead, 2.2, '#9c422f')
    for (const [x, y] of [
      [-91, -79],
      [-33, -116],
      [36, -76],
    ]) {
      const w = x === -33 ? 66 : 54
      lines(
        g,
        `M${x} ${y} L${x + 6} 35L${x + w} 44Q${x + 24} 4 ${x} ${y}Z`,
        lead,
        3,
        x === -33 ? '#f4d2a0' : '#ffeab7',
      )
      lines(g, `M${x + 4} ${y + 41}l20 14`, lead, 2)
    }
    lines(g, 'M49 -61L127 42L79 37Z', lead, 3, '#ffe1ad')
    for (let i = -5; i <= 5; i++) disc(g, i * 18, 73, 4, '#edc573')
  }
  for (let j = 0; j < 240; j++) {
    const u = r() * 360 - 180,
      v = 95 + r() * 96
    lines(g, `M${u} ${v}q10 -5 16 0`, j % 2 ? '#ead48e' : '#343531', 1.4)
  }
  const shade = g.createRadialGradient(-24, -21, 46, 0, 0, 173)
  shade.addColorStop(0, '#fffde811')
  shade.addColorStop(1, '#39120a68')
  g.fillStyle = shade
  g.fillRect(-173, -173, 346, 346)
  return surface(g, 0.23, 0.003, 0.93, 36)
}
function clock() {
  const g = canvas(256)
  disc(g, 128, 128, 128, '#f8e3b4', '#936933', 9)
  g.translate(128, 128)
  for (let i = 0; i < 60; i++) {
    g.fillStyle = '#1e1714'
    g.fillRect(-1, -116, 2, i % 5 ? 6 : 12)
    g.rotate(pi / 30)
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '26px Georgia'
  for (const n of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    g.fillText(n, 0, -87)
    g.rotate(pi / 6)
  }
  lines(g, 'M-30 20L78 -51M22 12L-55 -39', '#2d2119', 6)
  disc(g, 0, 0, 10, '#9e7434')
  return surface(g, 0.45, 0, 0.08)
}
function wood(tint: number, roughness: number, tile = 1, warmth = 0) {
  const m = (finish(String(tile)) as T.MeshStandardMaterial).clone()
  m.color.setHex(tint).multiplyScalar(1.35)
  // Light passing from panel to panel through the red varnish.
  m.emissive.setHex(warmth)
  m.emissiveMap = m.map
  m.roughness = roughness
  m.bumpScale = 0.002
  return m
}
function marble() {
  const g = canvas(512),
    r = rng(99812)
  g.fillStyle = '#f5eee4'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 130; i++) {
    let y = r() * 604 - 64
    const x = r() * 920 - 280,
      a = r() * 0.35 - 0.18
    for (let j = 0; j < 38; j++) {
      const u = x + j * 9,
        v = y + (r() - 0.5) * 11 + a * 8
      for (const [w, c] of [
        [16, '#ae999211'],
        [3, '#af9d9019'],
        [1, '#93878239'],
      ] as const) {
        g.strokeStyle = c
        g.lineWidth = w
        g.beginPath()
        g.moveTo(u, y)
        g.lineTo(u + 10, v)
        g.stroke()
      }
      y = v
    }
  }
  return surface(g, 0.31, 0.0003, 0, 5)
}
function prepare() {
  const run = marquetry(4),
    strip = run.clone()
  strip.map = run.map!.clone()
  strip.bumpMap = strip.map
  strip.emissiveMap = strip.map
  strip.map.rotation = pi / 2
  const liner = lino(),
    hide = leather()
  return {
    // French-polished mahogany: red-brown in the light, never quite black.
    walnut: wood(0xffc9ae, 0.36, 1, 0x1d0a05),
    recess: wood(0xe8ab90, 0.4, 1, 0x170804),
    polished: wood(0xffdcc4, 0.27, 1, 0x1f0b06),
    edge: wood(0xf0c3a2, 0.3, 0, 0x170904),
    stone: marble(),
    floor: liner,
    hide,
    welt: new T.MeshStandardMaterial({ color: 0x344637, roughness: 0.39 }),
    bronze: new T.MeshStandardMaterial({ color: 0xaf834a, metalness: 0.64, roughness: 0.29 }),
    pearl: new T.MeshStandardMaterial({ color: 0xf6d9a1, metalness: 0.32, roughness: 0.22 }),
    short: marquetry(1),
    run,
    strip,
    view: painting(),
    clock: clock(),
    panes: Array.from({ length: 6 }, (_, i) => glass(i)),
  }
}
let library: ReturnType<typeof prepare> | undefined
export function fabrics() {
  return (library ??= prepare())
}
