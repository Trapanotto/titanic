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
  if (!image?.naturalWidth && !(image as unknown as ImageBitmap)?.width) return new T.Color(fallback[face])
  const c = document.createElement('canvas')
  c.width = c.height = 1
  const g = c.getContext('2d', { willReadFrequently: true })!
  const sum = new T.Color(0),
    one = new T.Color()
  const [left, right, y] = sideSkin[face]
  let n = 0
  for (const x of [left, right])
    for (let j = -20; j <= 20; j += 5)
      for (let i = -15; i <= 15; i += 5) {
        g.drawImage(image as CanvasImageSource, x + i, y + j, 1, 1, 0, 0, 1, 1)
        const seen = g.getImageData(0, 0, 1, 1).data
        if (!seen?.length) return new T.Color(fallback[face])
        const [r, k, b] = seen
        sum.add(one.setRGB(r / 255, k / 255, b / 255, T.SRGBColorSpace))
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
