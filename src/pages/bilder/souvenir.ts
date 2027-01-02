/** The completed pass as a picture, drawn on demand. */
export function souvenir(titles: string[]) {
  const sheet = document.createElement('canvas')
  sheet.width = 1200; sheet.height = 760
  const c = sheet.getContext('2d')!
  const ink = '#f6f0e4', gold = '#f3cf8a', font = 'Title,Georgia,serif'
  const text = (t: string, x: number, y: number, f: string, colour = ink) => { c.fillStyle = colour; c.font = f; c.fillText(t, x, y) }
  c.textAlign = 'center'
  const sky = c.createLinearGradient(0, 0, 0, 760)
  for (const [at, colour] of [[0, '#101d33'], [0.42, '#53506b'], [0.55, '#c98a63'], [0.56, '#1a2836'], [1, '#0a121b']] as const) sky.addColorStop(at, colour)
  c.fillStyle = sky; c.fillRect(0, 0, 1200, 760)
  c.letterSpacing = '12px'
  text('TITANIC', 606, 128, '500 92px ' + font)
  c.letterSpacing = '2px'
  text('Southampton · April 1912 · New York', 600, 172, '22px system-ui', 'rgba(246,240,228,.8)')
  // Silhouette against the evening sky.
  c.fillStyle = '#0b1420'; c.strokeStyle = '#0b1420'; c.lineWidth = 2
  c.fill(new Path2D('M190 380Q600 398 1016 376L992 426H222Q196 408 190 380Z'))
  c.fillRect(330, 352, 540, 34); c.fillRect(400, 336, 400, 20)
  for (let x = 440; x <= 740; x += 100) { c.save(); c.translate(x, 340); c.rotate(-0.12); c.fillRect(-13, -72, 28, 78); c.restore() }
  c.stroke(new Path2D('M300 384L290 236L900 236L910 384M290 236L214 382M900 236L1000 378'))
  c.fillStyle = gold
  for (let x = 345; x < 862; x += 18) c.fillRect(x, 364, 8, 5)
  for (let x = 250; x < 970; x += 16) c.fillRect(x, 396, 4, 4)
  text('Bordpass · Alle fünf Dienste abgeschlossen', 600, 500, '500 40px ' + font)
  c.letterSpacing = '0px'
  titles.forEach((t, i) => {
    const x = 200 + 200 * i
    c.strokeStyle = gold; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'
    c.beginPath(); c.arc(x, 590, 42, 0, 7); c.stroke()
    c.stroke(new Path2D(`M${x - 17} 591l12 13 22-27`))
    text(t, x, 678, '600 23px system-ui')
  })
  return sheet
}
