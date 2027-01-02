import type { Room } from './manifest.ts'

// Room options transcribed as data, independent of the gallery mesh.
// See QUELLEN.md for references and limits of the available numbering.
const lightWell = new Set([5, 6, 9, 10, 14, 15, 18, 19, 22, 23, 26, 27, 30, 31])
const sofa: Record<number, number[]> = {
  1: [5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29, 30, 31, 32, 33],
  2: [7, 8, 9, 10, 11, 12, 14, 15, 18, 19, 20, 21, 24, 25, 26, 27, 30, 31, 32, 33, 36, 37, 38, 39],
  3: [40, 42, 44, 46],
}
const pullman: Record<number, number[]> = {
  3: [
    1, 2, 3, 4, 5, 6, 45, 47, 49, 50, 51, 52, 53, 54, 56, 58, 60, 97, 103, 105, 107, 109, 111, 114, 116, 118,
    122, 124,
  ],
  4: [40, 42, 43, 44, 45, 46, 47, 48, 49, 50],
  5: [11, 12, 14, 15, 26, 27, 38, 39, 40, 41, 42],
}
export function fittings(c: Room) {
  const { deck: d, number: n } = c
  const first = c.kind === 'class1'
  return {
    skylight: first && d === 1 && lightWell.has(n),
    pullman: first && !!pullman[d]?.includes(n),
    sofa: first && !!sofa[d]?.includes(n),
    pair:
      first &&
      ((d === 3 && [41, 43, 48].includes(n)) ||
        (d === 3 && n <= 6) ||
        (d === 1 && [3, 4, 34, 35].includes(n))),
  }
}
function inner(d: number, n: number) {
  if (d === 1) return lightWell.has(n)
  if (d === 2)
    return [
      11, 12, 18, 19, 24, 25, 30, 31, 36, 37, 46, 47, 50, 61, 62, 67, 68, 73, 74, 79, 80, 85, 86, 91, 92,
    ].includes(n)
  if (d === 3) return n % 2 === 1 ? (n >= 41 && n <= 53) || n >= 95 : (n >= 48 && n <= 60) || n >= 104
  if (d === 4) return n < 7 || n >= 38
  return n !== 2
}
function location(d: number, n: number) {
  if (d === 1) return 73 - n * 1.05
  if (d === 2) return n < 51 ? 71 - n * 0.72 : 28 - (n - 51) * 1.25
  if (d === 3)
    return n < 41
      ? 75 - n * 0.99
      : n < 55
        ? 60 - (n - 41) * 2.12
        : n < 104
          ? 25 - (n - 55) * 1.45
          : 25 - (n - 104) * 1.49
  if (d === 4) return 79 - n * 0.85
  return 47 - n * 0.52
}
export function firstClass(cells: Room[], deck: number, count: number) {
  const numbers =
    deck === 5
      ? [2, ...pullman[5]]
      : Array.from({ length: count }, (_, i) => i + 1 + (deck <= 3 && i >= 12 ? 1 : 0))
  if (numbers.length !== count) throw Error('First class inventory')
  // Reserve the large individual scenes before assigning slots to the other doors.
  for (const room of cells) {
    if (room.target === 'cabin') room.number = 46
  }
  const reserved = new Set(cells.map((c) => c.number))
  // Assign the outboard run forward of C46 before distributing other cabins.
  const forward = new Map([
    [44, 27.5],
    [42, 30.5],
    [40, 33.5],
  ])
  if (deck === 3) numbers.sort((a, b) => (forward.get(a) ?? Infinity) - (forward.get(b) ?? Infinity))
  for (const n of numbers) {
    if (reserved.has(n)) continue
    // E's passenger alley ran to starboard. The other side was Scotland Road.
    const side = deck === 5 || n % 2 === 1 ? 1 : -1
    const x = (deck === 3 ? forward.get(n) : undefined) ?? location(deck, n)
    const inside = inner(deck, n)
    const score = (c: Room) =>
      Math.abs(c.x - x) + (side !== c.side ? 10000 : 0) + (inside === (c.side === c.dir) ? 1000 : 0)
    const c = cells.filter((c) => !c.kind).sort((a, b) => score(a) - score(b))[0]
    if (!c) throw Error('Cabin slots exhausted')
    c.number = n
    c.kind = 'class1'
    c.title = 'Kabine · 1. Klasse'
  }
}
