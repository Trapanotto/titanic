const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const code =
  '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(
    ' ',
  )

// One clock for the mechanical key, its spark, Web Audio and the receipt.
export function morsePulses(text: string) {
  const spans: [number, number][] = []
  let t = 0
  for (const letter of text.toUpperCase()) {
    for (const p of code[alphabet.indexOf(letter)] ?? '') {
      const end = t + (p === '.' ? 0.068 : 0.204)
      spans.push([t, end])
      t = end + 0.068
    }
    t += letter === ' ' ? 0.272 : 0.136
  }
  return spans
}
