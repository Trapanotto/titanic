// Draw on demand so the picture walk never holds a second full-size image.
export function passSouvenir(titles: string[]) {
  const sheet = document.createElement('canvas')
  sheet.width = 1200
  sheet.height = 760
  const context = sheet.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  const c = context
  const ink = '#172e40',
    brass = '#ae7843',
    paper = '#f8ebcf',
    green = '#175d58'
  function text(value: string, x: number, y: number, font: string, colour = ink) {
    c.fillStyle = colour
    c.font = font
    c.textAlign = 'center'
    c.fillText(value, x, y)
  }
  function line(x: number, y: number, u: number, v: number, width = 2, colour = brass) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.lineWidth = width
    c.strokeStyle = colour
    c.stroke()
  }
  function circle(x: number, y: number, r: number, width: number) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.lineWidth = width
    c.strokeStyle = green
    c.stroke()
  }
  c.fillStyle = paper
  c.fillRect(0, 0, 1200, 760)
  for (const inset of [22, 32, 40]) {
    c.lineWidth = inset === 32 ? 5 : 2
    c.strokeStyle = inset === 32 ? ink : brass
    c.strokeRect(inset, inset, 1200 - 2 * inset, 760 - 2 * inset)
  }
  text(
    'S O U T H A M P T O N      ✦      1 9 1 2      ✦      N E W   Y O R K',
    600,
    99,
    '22px Georgia',
    brass,
  )
  text('R.M.S. TITANIC', 600, 187, '82px Georgia')
  line(120, 218, 1080, 218)
  // Profile with raked funnels, rigging and portholes.
  for (const x of [315, 885]) {
    line(x, 365, x + 8, 245, 4, ink)
    line(x + 8, 256, x - 94, 365, 1, ink)
    line(x + 8, 256, x + 85, 365, 1, ink)
  }
  line(323, 247, 893, 247, 1, ink)
  for (let x = 392; x <= 782; x += 130) {
    c.save()
    c.translate(x, 338)
    c.rotate(0.13)
    c.fillStyle = brass
    c.fillRect(0, -72, 40, 76)
    c.fillStyle = ink
    c.fillRect(0, -72, 40, 20)
    c.restore()
  }
  c.fillStyle = ink
  c.fillRect(363, 330, 474, 18)
  c.fillRect(278, 348, 644, 25)
  c.fill(new Path2D('M160 358 Q580 380 1040 358 L992 418 L231 418 Q182 405 160 358Z'))
  c.fillStyle = paper
  for (let x = 300; x < 910; x += 21) c.fillRect(x, 351, 12, 7)
  for (let x = 236; x < 996; x += 16) c.fillRect(x, 385, 5, 5)
  line(110, 422, 1090, 422, 4, green)
  line(175, 433, 1025, 433, 2, green)
  text('Bordpass · Alle fünf Dienste abgeschlossen', 600, 507, 'italic 44px Georgia')
  titles.forEach((title, i) => {
    const x = 200 + 200 * i
    circle(x, 586, 48, 4)
    circle(x, 586, 40, 1.5)
    line(x - 20, 586, x - 5, 602, 7, green)
    line(x - 7, 603, x + 22, 567, 7, green)
    text(title, x, 674, 'bold 25px Georgia', green)
  })
  text('ERINNERUNG AN DEN BILDERRUNDGANG', 600, 706, '15px system-ui', brass)
  return sheet
}
