/** One digit per picture (1 = clue found, 2 = stamp), followed by a check digit for typing errors. */
export function travelCode(values: number[]) {
  const check = values.reduce((sum, value, i) => sum + value * [1, 3, 7, 9, 1][i], 0) % 10
  return values.join('') + check
}
export function readTravelCode(input: string) {
  const code = input.replace(/[\s-]/g, '')
  if (!/^[0-3]{5}[0-9]$/.test(code)) return null
  const values = code.slice(0, 5).split('').map(Number)
  return travelCode(values) === code ? values : null
}
