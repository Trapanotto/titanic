import { area, clock, closedAt, depth, launches, Night } from './night.ts'

function copyNight(game: Night) {
  return Object.assign(new Night(), game, { player: { ...game.player }, journal: [...game.journal] })
}

// Forecast from a stationary player's perspective. Never move the real
// player when the gate closes, or modify the journal, boat or checkpoint.
export function forecastNight(game: Night, minute: number) {
  const copy = copyNight(game)
  if (Number.isFinite(minute) && minute > game.minutes && game.aboard < 0) copy.advanceTo(minute)
  return copy
}

// Trace the walk using the current waterline. Never advance the real clock,
// execute an action or carry the guide through an impassable section.
export function traceRoute(game: Night) {
  if (game.ended || game.aboard >= 0 || game.boat < 0) return
  const copy = copyNight(game)
  const points = [{ ...copy.player }]
  let distance = 0
  for (let i = 0; i < 600 && !copy.target.action; i++) {
    const { dx, dz } = copy.guidance()
    const scale = 0.18 / Math.max(1, Math.hypot(dx, dz))
    const { x, z } = copy.player
    copy.move(dx * scale, dz * scale)
    const delta = Math.hypot(copy.player.x - x, copy.player.z - z)
    if (delta < 0.0001) break
    distance += delta
    points.push({ ...copy.player })
  }
  return { points, distance, goal: copy.target }
}

// Bow up. Deck coordinates in metres share a single projection so the marker
// crosses both thresholds continuously, even when walking backwards.
export function nightMap(game: Night, yaw: number) {
  const x = (metres: number) => 180 + 8 * metres
  const y = (metres: number) => 210 + 8 * metres
  const closed = game.minutes >= closedAt
  const { player, aboard, minutes, target } = game
  const here = aboard >= 0 ? 'Rettungsboot' : area(player.z)
  const where = aboard >= 0 ? { x: aboard === 0 ? -11 : 11, z: -16 } : player
  const boat = (i: number) => {
    const side = i === 0 ? 'Backbord' : 'Steuerbord'
    const status = minutes >= launches[i] ? 'abgelegt' : clock(launches[i])
    const cx = x(i === 0 ? -11 : 11)
    return `<g fill="${i === game.boat || i === aboard ? '#f2cc8b' : '#b2bcc4'}">
   <path d="M${cx} 51q-16 31 0 62q16-31 0-62Z" fill="${minutes >= launches[i] ? 'none' : 'currentColor'}" stroke="currentColor"/>
   <text x="${i === 0 ? 43 : 317}" y="76">${side}<tspan x="${i === 0 ? 43 : 317}" dy="18">${status}</tspan></text></g>`
  }
  const reading = (z: number) => {
    const cm = Math.round(depth({ x: 0, z }, minutes) * 100)
    return cm === 0 ? 'trocken' : cm + ' cm Wasser'
  }
  const route = traceRoute(game)
  const destination = route?.goal.action ? route.goal : target
  const canGuide = !!route?.goal.action && route.distance > 0
  const line =
    route && route.points.length > 1
      ? `<polyline points="${route.points.map((p) => x(p.x).toFixed(1) + ',' + y(p.z).toFixed(1)).join(' ')}" fill="none" stroke="${canGuide ? '#ffca66' : '#f8967f'}" stroke-width="2.7" stroke-dasharray="5 3"/>`
      : ''
  const instruction =
    game.ended ||
    (!route
      ? target.text
      : canGuide
        ? Math.ceil(route.distance) + ' m bis zur Aktion „' + destination.action + '“'
        : route.goal.action || 'Weg derzeit blockiert')
  const targetMark =
    !game.ended && game.boat >= 0 && aboard < 0
      ? `<circle cx="${x(destination.x)}" cy="${y(destination.z)}" r="9" fill="none" stroke="#ffca66" stroke-width="3"/>`
      : ''
  const markup = `<svg viewBox="0 0 360 346" role="img" aria-label="Fluchtplan mit Blickrichtung. Standort ${here}. ${instruction}." xmlns="http://www.w3.org/2000/svg" text-anchor="middle" font-size="13" fill="#f5eddb">
 <text x="180" y="18" fill="#edce91">↑ BUG</text>
 <g stroke="#95acbb" fill="#1f3d54">
 <path d="M106 30h148v99h-61v137h15v54h-56v-54h15V129h-61Z"/>
 <path d="M167 129h26v57h-26Z" fill="#3b4d5c"/>
 <path d="M180 129v57M152 266h20m16 0h20"/>
 </g>
 <text x="180" y="51">Bootsdeck</text>
 <path d="M168 82h24m-12-12v24" stroke="#b7dec7" stroke-width="3"/>
 <text x="180" y="116">Sammelpunkt</text>
 ${boat(0)}${boat(1)}
 <text x="80" y="158">Aufgang</text>
 <text x="275" y="158" fill="${closed ? '#ffab95' : '#b7dec7'}">${closed ? 'Rechts gesperrt' : 'Beide Seiten frei'}</text>
 ${closed ? '<path stroke="#ff886d" stroke-width="3" d="m181 136 11 11m0-11-11 11"/>' : ''}
 <text x="80" y="230">Gang · Glocke</text>
 <text x="275" y="230" fill="#a5dbf5">${reading(2)}</text>
 <text x="80" y="296">Kabine · Weste</text>
 <text x="275" y="296" fill="#a5dbf5">${reading(11)}</text>
 ${line}
 ${targetMark}
 <g transform="translate(${x(where.x)} ${y(where.z)}) rotate(${(-yaw * 180) / Math.PI})">
 <path d="M0-11 7 8 0 5-7 8Z" fill="#83f8f1" stroke="#062138" stroke-width="1.6"/></g>
 <text x="180" y="341" fill="#9bdedc">▲ Standort · ${here}</text></svg>
 <p>${targetMark ? '◎ ' : ''}${instruction}</p>`
  return { markup, canGuide }
}
