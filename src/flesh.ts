import * as T from 'three'
import { cast } from './cast.ts'
import { costumes } from './craft.ts'

// One tone for each person, measured on the cheeks of the portrait. Neck and
// hands take it over, so that no head sits on the body of somebody else.
// The portraits were taken in dim light. Beside white linen the skin needs a lift.
export const lift = 1.28
export const sideSkin = [
  [145, 376, 275],
  [670, 888, 279],
  [1175, 1404, 277],
  [158, 390, 781],
  [663, 889, 772],
  [1178, 1407, 773],
]
const fallback = [0xd2987d, 0xe3b29b, 0xd59c85, 0xc18d73, 0xa96f57, 0xce987e]
const measured = new Map<number, T.Color>()
function cheek(face: number) {
  if (measured.has(face)) return measured.get(face)!
  const image = costumes[2].image as HTMLImageElement | undefined
  // Without the pictures, as in the model tests, an estimate has to do.
  if (!image || !(image.naturalWidth || image.width) || !(image.naturalHeight || image.height))
    return new T.Color(fallback[face])
  // The coordinates refer to the full 1536 × 1024 portrait sheet. Map
  // pixel centres to the compact sheet before reading both cheeks at once.
  const sx = (image.naturalWidth || image.width) / 1536
  const sy = (image.naturalHeight || image.height) / 1024
  const [left, right, y] = sideSkin[face]
  const c = document.createElement('canvas')
  c.width = 62
  c.height = 41
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingEnabled = false
  for (const [i, x] of [left, right].entries())
    g.drawImage(image, (x - 15) * sx, (y - 20) * sy, 31 * sx, 41 * sy, i * 31, 0, 31, 41)
  const seen = g.getImageData(0, 0, c.width, c.height).data
  if (!seen?.length) return new T.Color(fallback[face])
  const sum = new T.Color(0),
    one = new T.Color()
  let n = 0
  for (const start of [0, 31])
    for (let j = 0; j < 41; j += 5)
      for (let i = 0; i < 31; i += 5) {
        const at = (j * c.width + start + i) * 4
        sum.add(one.setRGB(seen[at] / 255, seen[at + 1] / 255, seen[at + 2] / 255, T.SRGBColorSpace))
        n++
      }
  sum.multiplyScalar(1 / n)
  measured.set(face, sum)
  return sum
}
export function flesh(identity: number) {
  const m = cast[identity]
  const tone = cheek(m.face)
    .clone()
    .multiply(new T.Color(m.complexion ?? 0xfff9f4))
  tone.r += 0.018
  tone.g += 0.008
  tone.b += 0.006
  return tone.multiplyScalar(lift)
}
