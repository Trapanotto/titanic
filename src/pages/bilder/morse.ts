export const codes: Record<string, string> = { C: '-.-.', D: '-..', E: '.', G: '--.', I: '..', M: '--', Q: '--.-', S: '...', Y: '-.--' }
export const messages = [
  ['EIS', 'Eis voraus! Gib die Warnung an die Brücke weiter.'],
  ['MGY', 'Du erkennst das Rufzeichen der Titanic.'],
  ['CQD', 'Das ist ein Notruf. Halte die Frequenz frei.'],
]
export const printed = (code: string) => code.replaceAll('.', '•').replaceAll('-', '━')
export const spoken = (code: string) => [...code].map(m => (m === '.' ? 'kurz' : 'lang')).join(' ')
/** Start and end of every tone in seconds. */
export function beats(code: string) {
  const out: [number, number][] = []
  let t = 0
  for (const m of code) { const end = t + (m === '.' ? 0.14 : 0.42); out.push([t, end]); t = end + 0.14 }
  return out
}
