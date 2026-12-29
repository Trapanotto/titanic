import { area, clock, type Night } from './night.ts'

export function postcardInsets(w: number, h: number) {
  const unit = Math.min(w, h) / 360
  return { unit, edge: 9 * unit, band: 62 * unit }
}

// Compose the preview and download on the same surface. No extra render
// target is allocated during normal play.
export function postcard(source: HTMLCanvasElement, card: HTMLCanvasElement, game: Night, morning = false) {
  const { width: w, height: h } = source
  if (card.width !== w) card.width = w
  if (card.height !== h) card.height = h
  const ctx = card.getContext('2d')!
  const { unit, edge, band } = postcardInsets(w, h)
  ctx.save()
  ctx.fillStyle = '#f4e5c6'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#433125'
  ctx.textAlign = 'center'
  ctx.font = 'bold ' + 19 * unit + 'px Georgia, serif'
  ctx.fillText('R. M. S.   T I T A N I C', w / 2, 28 * unit)
  const day = game.minutes < 20 ? '14.' : '15.'
  const place = game.aboard >= 0 ? 'Rettungsboot' : area(game.player.z, game.player.x)
  ctx.font = 13 * unit + 'px Georgia, serif'
  ctx.fillText(
    morning
      ? 'Im Rettungsboot   •   15. April 1912   •   Morgengrauen'
      : place + '   •   ' + day + ' April 1912   •   ' + clock(game.minutes) + ' Uhr',
    w / 2,
    48 * unit,
    w - 4 * edge,
  )
  const width = w - 2 * edge,
    height = h - band - edge
  ctx.strokeStyle = '#976c38'
  ctx.lineWidth = unit
  ctx.strokeRect(edge - 2 * unit, band - 2 * unit, width + 4 * unit, height + 4 * unit)
  // Centre crop to keep the original projection and proportions.
  const scale = Math.max(width / w, height / h)
  ctx.filter = morning ? 'none' : 'grayscale(1) sepia(0.65) brightness(1.2)'
  ctx.drawImage(
    source,
    (w - width / scale) / 2,
    (h - height / scale) / 2,
    width / scale,
    height / scale,
    edge,
    band,
    width,
    height,
  )
  ctx.filter = 'none'
  const shade = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
  shade.addColorStop(0, '#ffdc970c')
  shade.addColorStop(0.65, '#3723150a')
  shade.addColorStop(1, '#21130999')
  ctx.fillStyle = shade
  ctx.fillRect(edge, band, width, height)
  ctx.restore()
}
