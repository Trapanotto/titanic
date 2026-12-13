import { writeFileSync } from 'node:fs'
import { decks, levels } from '../src/catalog.ts'
import { layouts, footprint, aisleWall, passageEnd, halfLength, trunks } from '../src/manifest.ts'
import { divisions, funnelAxes } from '../src/shipSection.ts'
import { deckBays, deckExits } from '../src/deckBays.ts'

export const chart = new URL('../STATIONEN.svg', import.meta.url)
export function drawing() {
  const lines = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="954" viewBox="0 0 1600 954">',
    '<title>RMS Titanic · Bootsdeck und gemeinsamer Längsschnitt im Rundgang</title>',
    '<style>text{font:18px Arial,sans-serif;fill:#183147}.heading{font:bold 29px Georgia,serif}.small{font-size:15px}</style>',
  ]
  const n = (x) => Number(x.toFixed(2))
  const box = (x, y, w, h, color) =>
    lines.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${color}"/>`)
  const label = (x, y, value, style = '', anchor = 'middle') =>
    lines.push(`<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" class="${style}">${value}</text>`)
  const ink = '#183147',
    ochre = '#b06d19',
    sea = '#19746e'
  box(0, 0, 1600, 954, '#fbf9f4')
  label(55, 55, '01   Bootsdeck · Steuerbord am dritten Schornstein', 'heading', 'start')
  label(1550, 55, 'Heck links     /     Bug rechts', '', 'end')
  const smoke = layouts[0].find((c) => c.kind === 'engineers')
  const scale = 1490 / (9 * smoke.w)
  const x = (u) => 800 + (u - smoke.x) * scale
  const y = (z) => 100 + (z - 4.8) * scale
  const width = smoke.w * scale
  box(55, 100, 1490, 2, ink)
  box(55, y(aisleWall), 1490, (passageEnd - aisleWall) * scale, '#e6e3dd')
  label(410, 168, 'Längsgang   ·   2,40 m')
  for (const c of layouts[0].filter((c) => c.side === 1 && c.dir === 1 && Math.abs(c.x - smoke.x) < 14)) {
    const a = footprint(c)
    const left = x(a.left),
      mid = x(c.x),
      top = y(aisleWall),
      bottom = y(passageEnd)
    const portal = c.target === 'boat'
    box(left, top, width, 2, ink)
    box(left, top, 2, bottom - top, ink)
    box(left, bottom, width, 2, ink)
    if (!c.kind) {
      if (deckBays.some((b) => b.deck === 0 && b.side === 1 && b.x === c.x))
        box(mid - 26, bottom - 1, 52, 5, sea)
      continue
    }
    box(left + 2, top + 2, width - 2, bottom - top - 2, portal ? '#e5f3eb' : '#f4ebd4')
    box(mid - 28, top - 1, 56, 4, portal ? '#e5f3eb' : ochre)
    box(mid - 26, bottom - 1, 52, 5, portal ? ochre : sea)
    label(
      mid,
      331,
      portal
        ? 'Quergang'
        : c.kind === 'tank'
          ? 'Tankraum'
          : c.kind === 'engineers'
            ? 'Rauchzimmer'
            : 'Liegestuhllager',
    )
    if (c === smoke) label(mid, 356, 'der Ingenieure', 'small')
    label(mid, 411, 'x = ' + n(c.x).toLocaleString('de-DE') + ' m', 'small')
  }
  const exit = deckExits[0].find((c) => c.side === 1 && Math.abs(c.x - smoke.x - smoke.w) < 0.01)
  lines.push(
    `<path d="M${n(x(exit.x))} 466 V425 h60 V265 h-60 V157 H800 V269" fill="none" stroke="#a54c38" stroke-width="4" stroke-dasharray="8 5"/>`,
    '<path d="M792 265h16l-8 13z" fill="#a54c38"/>',
  )
  label(800, 498, 'Offenes Bootsdeck    ·    Grün markiert die Fenster, Ocker die Türen')
  box(65, 482, 5 * scale, 4, ink)
  label(328, 490, '5 m', 'small', 'start')
  label(55, 570, '02   Zehn Decks · Ganglängen, Treppen und wasserdichte Abteilungen', 'heading', 'start')
  const u = (a) => 827 + 5.2 * a
  const v = (h) => 714 - h * 5.2
  for (const m of trunks) box(u(m - 5), v(levels[0]), 52, v(levels[9]) - v(levels[0]), '#c4dcd4')
  for (const m of funnelAxes) box(u(m) - 5, v(21), 10, v(levels[4]) - v(21), '#eccd8a')
  for (const [i, h] of levels.entries()) {
    label(110, v(h) + 4, decks[i], 'small', 'end')
    box(u(-halfLength[i]), v(h), 10.4 * halfLength[i], 1.4, ink)
    for (const c of layouts[i].filter(
      (c) => c.target === 'stairs' || c.target === 'boilers' || c.target === 'engine',
    ))
      box(u(c.x) - 3, v(h) - 9, 6, 9, c.target === 'stairs' ? sea : ochre)
  }
  for (const q of divisions) {
    box(u(q.forward), 777, 1, 25, ink)
    label(u(q.centre), 795, q.from + '–' + q.to, 'small')
  }
  box(u(divisions.at(-1).aft), 777, 1, 25, ink)
  label(
    800,
    848,
    'Grün    Treppenschächte und Zugang zur Freitreppe      /      Ocker    Schornsteinachsen und Zugänge zur Maschinenanlage',
  )
  box(65, 892, 260, 4, ink)
  label(335, 899, '50 m', 'small', 'start')
  label(
    1540,
    900,
    'A bis P nach dem britischen Untersuchungsbericht von 1912    ·    Lage im Spielmodell',
    'small',
    'end',
  )
  return [...lines, '</svg>', ''].join('\n')
}

if (process.argv.includes('--write')) writeFileSync(chart, drawing())
