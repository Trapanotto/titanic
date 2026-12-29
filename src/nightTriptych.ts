type Photo = { blob: Blob; title: string }

// Decode one photograph at a time so large source frames can be released immediately.
export async function souvenir(photos: Photo[], compact: boolean, stale: () => boolean) {
  const card = document.createElement('canvas')
  card.width = compact ? 900 : 1800
  card.height = compact ? 600 : 1200
  const ctx = card.getContext('2d')!
  if (compact) ctx.scale(0.5, 0.5)
  const bg = ctx.createLinearGradient(0, 0, 0, 1200)
  bg.addColorStop(0, '#183349')
  bg.addColorStop(1, '#061522')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1800, 1200)
  ctx.textAlign = 'center'
  ctx.strokeStyle = '#ceab73'
  ctx.lineWidth = 3
  ctx.strokeRect(28, 28, 1744, 1144)
  ctx.lineWidth = 1
  ctx.strokeRect(38, 38, 1724, 1124)
  ctx.fillStyle = '#ffe2ac'
  ctx.font = 'italic 84px Georgia,serif'
  ctx.fillText('Meine Reise auf der Titanic', 900, 151)
  ctx.font = '32px Georgia,serif'
  ctx.fillText('N O R D A T L A N T I K     ·     1 9 1 2', 900, 1113)
  const slot = 1668 / photos.length
  for (const [i, photo] of photos.entries()) {
    const picture = await createImageBitmap(photo.blob)
    try {
      if (stale()) return
      const x = 900 + (i - (photos.length - 1) / 2) * slot
      const scale = Math.min((slot - 44) / picture.width, 750 / picture.height)
      const w = Math.round(picture.width * scale)
      const h = Math.round(picture.height * scale)
      ctx.fillStyle = '#efdcb6'
      ctx.fillRect(x - w / 2 - 7, 585 - h / 2 - 7, w + 14, h + 14)
      ctx.drawImage(picture, x - w / 2, 585 - h / 2, w, h)

      ctx.font = 'italic 34px Georgia,serif'
      ctx.fillText(photo.title, x, 585 + h / 2 + 61, slot - 30)
    } finally {
      picture.close()
    }
  }
  return new Promise<Blob>((resolve, reject) =>
    card.toBlob((file) => (file ? resolve(file) : reject(new Error('PNG'))), 'image/png'),
  )
}
