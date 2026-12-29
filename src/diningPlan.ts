export const guests = ['Ada', 'Ben', 'Clara', 'Emil', 'Leo', 'Nora']
export const clues = [
  'Ada sitzt oben links am Fenster.',
  'Ben sitzt direkt rechts von Ada.',
  'Nora sitzt Ben gegenüber.',
  'Leo sitzt direkt rechts von Nora.',
  'Clara sitzt Leo gegenüber.',
]
export const dessertClues = [
  'Emil sitzt zwischen Leo und Ada.',
  'Nora sitzt Leo gegenüber.',
  'Clara sitzt direkt links von Ben.',
  'Ben sitzt unten an einem der beiden Enden.',
]
export function conflicts(plan: string[], dessert = false) {
  const seat = (guest: string) => plan.indexOf(guest)
  const beside = (a: string, b: string) => seat(a) % 3 < 2 && seat(a) + 1 === seat(b)
  const opposite = (a: string, b: string) => Math.abs(seat(a) - seat(b)) === 3
  if (dessert)
    return [
      (beside('Leo', 'Emil') && beside('Emil', 'Ada')) || (beside('Ada', 'Emil') && beside('Emil', 'Leo')),
      opposite('Nora', 'Leo'),
      beside('Clara', 'Ben'),
      seat('Ben') === 3 || seat('Ben') === 5,
    ].flatMap((ok, i) => (ok ? [] : [i]))
  return [
    seat('Ada') === 0,
    beside('Ada', 'Ben'),
    opposite('Nora', 'Ben'),
    beside('Nora', 'Leo'),
    opposite('Clara', 'Leo'),
  ].flatMap((ok, i) => (ok ? [] : [i]))
}
