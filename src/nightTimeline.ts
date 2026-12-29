import { clock, events, launches, pose, type Night } from './night.ts'

export function voyageStops(game: Night) {
  const entries = game.logbook.map(({ at, text }) => ({ at, text, personal: true }))
  for (const { at, title } of events)
    if (at <= game.minutes) entries.push({ at, text: title, personal: false })
  if (game.minutes >= 146) entries.push({ at: 146, text: 'Die Bordbeleuchtung erlischt', personal: false })
  if (!entries.some((row) => row.at === game.minutes))
    entries.push({ at: game.minutes, text: 'Aktuelle Bordzeit', personal: false })
  return entries.sort((a, b) => a.at - b.at || Number(a.personal) - Number(b.personal))
}

// A schematic profile for the journal, driven by the same trim and lighting
// as the walkthrough. The last plunge is compressed to fit the illustration.
export function voyageFrame(at: number) {
  const { height, trim, voltage } = pose(at)
  const y = 115 - height * 1.55 + Math.max(0, at - 157) * 27
  const angle = (trim * 180) / Math.PI
  const boats = launches.map((launch, i) => ({
    visible: at >= launch,
    x: 215 + (i ? 1 : -1) * (55 + Math.min(121, Math.max(0, at - launch) * 3)),
  }))
  return { y, angle, voltage, boats }
}

export function voyageArt() {
  const windows = Array.from(
    { length: 4 },
    (_, i) => `<path d="M${-148 + i * 6} ${-4 + i * 6}h${296 - i * 12}" stroke-dasharray="2.5 3.5"/>`,
  ).join('')
  const funnels = [-85, -31, 23, 77]
    .map(
      (x) =>
        `<g transform="translate(${x} -19) skewX(8)"><path fill="#be8047" d="M-8 0v-29h16V0Z"/><path fill="#101825" d="M-8-29h16v8H-8Z"/></g>`,
    )
    .join('')
  const boats = launches
    .map(
      (_, i) =>
        `<g data-boat="${i}"><path d="M-14-4h28l-5 6H-9Z" fill="#dfbe86"/><path d="M-8-5h16" stroke="#07192a" stroke-width="4" stroke-dasharray="3 1"/></g>`,
    )
    .join('')
  return `<svg viewBox="0 0 430 150" role="img">
 <defs><linearGradient id="logSky" x2="0" y2="1"><stop stop-color="#071327"/><stop offset="1" stop-color="#44718a"/></linearGradient></defs>
 <rect width="430" height="150" fill="url(#logSky)"/>
 <path d="M12 21h394M35 44h370M23 11h389" stroke="#d4e6ef" stroke-dasharray="1 29 1 49 1 15" opacity=".65"/>
 <g data-hull>
 <path d="M-193 1H192l-10 33H-165Z" fill="#091526" stroke="#73919f"/>
 <path d="M-193 0h385" stroke="#ebba74" stroke-width="2"/>
 <path d="M-155 0v-9h21v-10h253v10h36V0" fill="#94a9af"/>
 <path d="M-148 0v-55M145 0v-55M-190 0l42-55h293l44 55M-148-55l34 36M145-55l-32 36" fill="none" stroke="#96aabb" stroke-width="1"/>
 ${funnels}
 <g stroke="#ffda85" stroke-width="2.5" data-lights>${windows}<path d="M-128-14h241" stroke-dasharray="5 3"/></g></g>
 <path d="M0 115h430v35H0Z" fill="#08243b"/>
 <path d="M0 115h430M20 129h390M2 143h412" stroke="#5f93aa" stroke-dasharray="30 8 11 16 22 7"/>
 ${boats}</svg>`
}

export function showVoyageFrame(svg: SVGSVGElement, at: number) {
  const { y, angle, voltage, boats } = voyageFrame(at)
  svg.setAttribute(
    'aria-label',
    'Schiffsprofil um ' +
      clock(at) +
      ' Uhr, Neigung ' +
      angle.toFixed(1).replace('.', ',') +
      ' Grad. ' +
      (voltage > 0 ? 'Bordlicht an.' : 'Bordlicht aus.') +
      ' Abgelegte Boote im Spiel: ' +
      boats.filter((boat) => boat.visible).length,
  )
  svg.querySelector<SVGGElement>('[data-hull]')!.style.transform =
    'translate(215px,' + y + 'px) rotate(' + angle + 'deg)'
  svg.querySelector<SVGGElement>('[data-lights]')!.style.opacity = String(voltage)
  svg.querySelectorAll<SVGGElement>('[data-boat]').forEach((node, i) => {
    node.style.opacity = boats[i].visible ? '1' : '0'
    node.style.transform = 'translate(' + boats[i].x + 'px,' + (124 + i * 12) + 'px)'
  })
}
