import * as T from 'three'
import type { Walker } from './passages.ts'

// A selection from the ten courses, in order. Same dishes in print and in the reader.
const courses = [
  ['Oysters', 'Austern'],
  ['Consommé Olga', 'Kraftbrühe Olga'],
  ['Salmon, Mousseline Sauce', 'Pochierter Lachs mit Sauce Mousseline'],
  ['Filet Mignon Lili', 'Rinderfilet Lili'],
  ['Roast Duckling, Apple Sauce', 'Entenbraten mit Apfelsauce'],
  ['Punch Romaine', 'Römischer Punsch'],
  ['Roast Squab & Cress', 'Gebratene Jungtaube mit Kresse'],
  ['Cold Asparagus, Vinaigrette', 'Kalter Spargel mit Vinaigrette'],
  ['Pâté de Foie Gras', 'Gänseleberpastete'],
  ['Peaches in Chartreuse Jelly', 'Pfirsiche in Chartreuse-Gelee'],
]
export const menuHTML = [
  '<div style="text-align:center">',
  '<small>R.M.S. Titanic · 14. April 1912</small>',
  '<h2>Abendessen</h2>',
  '<small>Erste Klasse · Auswahl aus zehn Gängen</small>',
  '<p>' + courses.map(([, text]) => text).join('<br>') + '</p>',
  '</div>',
].join('')

export function menuAt({ x, z, yaw }: Walker) {
  if (Math.abs(x) <= 1.96 && z >= -9.51 && z <= -8.16 && Math.cos(yaw) > 0.535)
    return { kind: 'menu', label: 'Speisekarte lesen' } as const
}

let card: T.MeshStandardMaterial | undefined
export function printedMenu() {
  if (card) return card
  const paper = document.createElement('canvas')
  paper.width = 512
  paper.height = 784
  const c = paper.getContext('2d')!
  c.fillStyle = '#fff3d3'
  c.fillRect(0, 0, 512, 784)
  c.strokeStyle = '#a39164'
  c.lineWidth = 3
  c.strokeRect(14, 14, 484, 756)
  c.strokeRect(22, 22, 468, 740)
  c.fillStyle = '#9d1f2a'
  c.beginPath()
  c.moveTo(206, 48)
  c.lineTo(306, 48)
  c.lineTo(278, 74)
  c.lineTo(306, 100)
  c.lineTo(206, 100)
  c.fill()
  c.textAlign = 'center'
  c.font = 'bold 45px Georgia'
  c.fillStyle = '#fff7e2'
  c.fillText('★', 241, 90)
  c.font = 'bold 25px Georgia'
  c.fillStyle = '#183452'
  c.fillText('R. M. S.   T I T A N I C', 256, 158)
  c.font = 'italic 52px Georgia'
  c.fillText('Dinner', 256, 226)
  c.font = '26px Georgia'
  courses.forEach(([text], i) => c.fillText(text, 256, 287 + i * 42, 420))
  c.font = 'bold 21px Georgia'
  c.fillText('SUNDAY,  APRIL 14,  1912', 256, 734)
  const map = new T.CanvasTexture(paper)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return (card = new T.MeshStandardMaterial({ map, roughness: 0.83 }))
}
