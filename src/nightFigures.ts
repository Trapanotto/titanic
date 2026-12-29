// Coordinates in thousandths of the tangent plane, with north at the top.
export function drawFigure(ctx: CanvasRenderingContext2D, index: number, ink: string) {
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineJoin = ctx.lineCap = 'round'
  function trace(path: string, fill = 0, width = 1.4) {
    const shape = new Path2D(path)
    ctx.lineWidth = width
    if (fill) {
      ctx.globalAlpha = fill
      ctx.fill(shape)
    }
    ctx.globalAlpha = 0.88
    ctx.stroke(shape)
  }
  if (index === 0) {
    trace('M0 -126 Q45 -98 71 -54 Q28 -24 0 32 Q-28 -24 -71 -54 Q-45 -98 0 -126Z', 0.13)
    trace('M0 -126 L0 32 Q14 65 -42 80 Q-78 94 -55 125 M-71 -54 Q0 -86 71 -54', 0, 2)
    trace('M0 -126 Q30 -98 45 -63 L0 -70 L-26 -13 Q-40 -37 -71 -54 L0 -70Z', 0.26)
    trace('M0 -57 L12 -38 L0 -19 L-12 -38Z M0 -51 L0 -25', 0.34)
    for (const [x, y, r] of [
      [0, 52, 0.48],
      [-32, 77, 1.13],
      [-61, 105, -0.12],
    ]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r)
      trace('M-14 -8 L14 7 L14 -8 L-14 7Z', 0.32)
      ctx.restore()
    }
  } else if (index === 1) {
    trace('M-113 37 Q-22 48 114 37 L63 95 L-65 95Z', 0.2)
    trace('M-97 55 Q0 62 98 55 M-86 68 L84 68 M14 37 L14 -122 L-18 -113 L14 -105', 0.26, 2)
    trace('M7 -105 Q-69 -48 -78 29 Q-44 15 7 28Z', 0.18)
    trace('M21 -93 Q63 -55 95 29 Q51 14 21 28Z', 0.3)
    trace('M-15 -84 Q-32 -39 -33 21 M37 -76 Q59 -28 60 20', 0, 0.9)
    for (let x = -58; x <= 58; x += 29) trace('M' + x + ' 78 a4 4 0 1 0 0.1 0', 0.7)
    trace('M-101 97 q16 -8 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 M-66 110 q16 -8 32 0 t32 0 t32 0 t32 0')
  } else {
    trace(
      'M-115 -20 C-119 -78 -41 -93 6 -70 C45 -52 45 -20 74 -1 Q76 -47 117 -52 Q118 -14 94 0 Q116 9 115 50 Q86 47 74 30 C36 33 37 73 5 74 Q-110 91 -115 -20Z',
      0.16,
      2,
    )
    trace('M-115 -17 Q-80 19 -34 0 Q-19 41 55 43 Q-60 131 -115 -17Z', 0.15)
    trace('M-95 -1 Q-80 42 -30 64 M-76 6 Q-61 50 -6 63 M-55 6 Q-36 47 16 57', 0, 0.9)
    trace('M-24 2 Q19 -7 43 26 Q6 38 -24 2', 0.35)
    trace(
      'M-52 -16 a4 4 0 1 0 0.1 0 M-56 -75 Q-57 -106 -87 -105 M-51 -75 Q-42 -120 -12 -106 M-53 -81 L-58 -114',
      0,
      2,
    )
  }
  ctx.restore()
}
