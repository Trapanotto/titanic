import {
  altitude,
  area,
  clock,
  closedAt,
  depth,
  launches,
  Night,
  type Point,
  pose,
  wadingLimit,
  walkingSpeed,
} from './night.ts'

function copyNight(game: Night) {
  return Object.assign(new Night(), game, {
    player: { ...game.player },
    journal: [...game.journal],
    trail: [...game.trail],
  })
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

// Only compare unobstructed dry-deck walks before the first boat leaves.
// Use the same stopping radius as assisted walking, not the boat centre.
export function boatOptions(game: Night, duration: number) {
  if (!game.canSwitchBoat) return []
  return launches.map((launch, i) => {
    const copy = copyNight(game)
    copy.preferStarboard = i === 1
    const route = traceRoute(copy)
    const seconds = ((launch - game.minutes) * duration * 60) / 160
    const walk = route?.goal.action === 'Ins Boot steigen' ? route.distance / walkingSpeed : Infinity
    return { side: i === 0 ? 'Backbord' : 'Steuerbord', launch, seconds, walk, selected: i === game.boat }
  })
}

// Each flat deck and the sloping stair meet the water plane along a line.
// Clip each section separately to retain both trim and port/starboard list.
export function floodedAreas(minutes: number, threshold = 0) {
  const state = pose(minutes)
  const sections = [
    [9.18, -22.5, -10],
    [1.625, -10, -3],
    [1.625, -3, 7],
    [3.5, 7, 13.75],
    [-1.625, 1.1, 6.85, -7.35],
  ]
  return sections
    .map(([width, start, end, left = -width]) => {
      const corners = [
        { x: left, z: start },
        { x: width, z: start },
        { x: width, z: end },
        { x: left, z: end },
      ]
      const polygon: Point[] = []
      for (let i = 0; i < corners.length; i++) {
        const a = corners[i],
          b = corners[(i + 1) % corners.length]
        const from = altitude(a, state) + threshold,
          to = altitude(b, state) + threshold
        if (from < 0) polygon.push(a)
        if (from < 0 !== to < 0) {
          const t = from / (from - to)
          polygon.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) })
        }
      }
      return polygon
    })
    .filter((polygon) => polygon.length >= 3)
}

// Bow up. Deck coordinates in metres share a single projection so the marker
// crosses both thresholds continuously, even when walking backwards.
export function nightMap(game: Night, yaw: number, custom?: { name: string; path?: Point[] }) {
  const x = (metres: number) => 180 + 8 * metres
  const y = (metres: number) => 210 + 8 * metres
  const closed = game.minutes >= closedAt
  const { player, aboard, minutes, target } = game
  const here = aboard >= 0 ? 'Rettungsboot' : area(player.z, player.x)
  const where = aboard >= 0 ? { x: aboard === 0 ? -11 : 11, z: -16 } : player
  const boat = (i: number) => {
    const side = i === 0 ? 'Backbord' : 'Steuerbord'
    const status = minutes >= launches[i] ? 'abgelegt' : clock(launches[i])
    const cx = x(i === 0 ? -11 : 11)
    return `<g fill="${i === (aboard >= 0 ? aboard : game.boat) ? '#f2cc8b' : '#b2bcc4'}">
   <path d="M${cx} 51q-16 31 0 62q16-31 0-62Z" fill="${minutes >= launches[i] ? 'none' : 'currentColor'}" stroke="currentColor"/>
   <text x="${i === 0 ? 43 : 317}" y="76">${side}<tspan x="${i === 0 ? 43 : 317}" dy="18">${status}</tspan></text></g>`
  }
  const reading = (z: number) => {
    const cm = Math.round(depth({ x: 0, z }, minutes) * 100)
    return cm === 0 ? 'trocken' : cm + ' cm Wasser'
  }
  const water = floodedAreas(minutes)
  const deep = floodedAreas(minutes, wadingLimit)
  const layer = (areas: Point[][], fill: string) =>
    areas
      .map(
        (points) =>
          `<polygon fill="${fill}" points="${points.map((p) => x(p.x).toFixed(1) + ',' + y(p.z).toFixed(1)).join(' ')}"/>`,
      )
      .join('')
  const legend = water.length
    ? '<div class="waterKey">Blau · Wasser' +
      (deep.length ? ' / Schraffiert · über ' + Math.round(wadingLimit * 100) + ' cm' : '') +
      '</div>'
    : ''
  const route = custom ? undefined : traceRoute(game)
  const trail = custom?.path && [player, ...custom.path]
  const destination = route?.goal.action ? route.goal : target
  const canGuide = custom ? !!trail : !!route?.goal.action && route.distance > 0
  const line = trail
    ? `<polyline points="${trail.map((p) => x(p.x) + ',' + y(p.z)).join(' ')}" fill="none" stroke="#81ffee" stroke-width="3" stroke-dasharray="5 3"/>`
    : route && route.points.length > 1
      ? `<polyline points="${route.points.map((p) => x(p.x).toFixed(1) + ',' + y(p.z).toFixed(1)).join(' ')}" fill="none" stroke="${canGuide ? '#ffca66' : '#f8967f'}" stroke-width="2.7" stroke-dasharray="5 3"/>`
      : ''
  const instruction =
    game.ended ||
    (custom
      ? custom.name +
        (trail
          ? ' · ' +
            Math.ceil(
              trail.slice(1).reduce((d, p, i) => d + Math.hypot(p.x - trail[i].x, p.z - trail[i].z), 0),
            ) +
            ' m'
          : ' · Weg blockiert')
      : !route
        ? target.text
        : canGuide
          ? Math.ceil(route.distance) + ' m bis zur Aktion „' + destination.action + '“'
          : route.goal.action || 'Weg derzeit blockiert')
  const targetMark = trail
    ? `<circle cx="${x(trail.at(-1)!.x)}" cy="${y(trail.at(-1)!.z)}" r="7" fill="none" stroke="#81ffee" stroke-width="2"/>`
    : !custom && !game.ended && game.boat >= 0 && aboard < 0
      ? `<circle cx="${x(destination.x)}" cy="${y(destination.z)}" r="9" fill="none" stroke="#ffca66" stroke-width="3"/>`
      : ''
  const nora = game.nora
  const companion = nora
    ? `<circle cx="${x(nora.x)}" cy="${y(nora.z)}" r="4.5" fill="#ffabbc" stroke="#371020"><title>Nora</title></circle>`
    : ''
  const markup = `<svg viewBox="0 0 360 346" role="img" aria-label="Fluchtplan mit Blickrichtung. Standort ${here}. ${instruction}." xmlns="http://www.w3.org/2000/svg" text-anchor="middle" font-size="13" fill="#f5eddb">
 <text x="180" y="18" fill="#edce91">↑ BUG</text>
 <g stroke="#95acbb" fill="#1f3d54">
 <path d="M106 30h148v99h-61v137h15v54h-56v-54h15V129h-61Z"/>
 <path d="M167 237v-18h-46v46h46v-18" />
 <path d="M167 237v10" stroke="#1f3d54" stroke-width="3"/>
 <path d="M167 129h26v57h-26Z" fill="#3b4d5c"/>
 </g>
 <defs><pattern id="deepWater" width="6" height="6" patternUnits="userSpaceOnUse">
 <path d="M-1 1L1-1M0 6L6 0M5 7L7 5" stroke="#ffb197" stroke-width="1.6"/></pattern></defs>
 ${layer(water, '#116ca1')}
 ${layer(deep, 'url(#deepWater)')}
 <path d="M180 129v57M152 266h20m16 0h20" stroke="#95acbb"/>
 <text x="180" y="51">Bootsdeck</text>
 <path d="M168 82h24m-12-12v24" stroke="#b7dec7" stroke-width="3"/>
 <text x="180" y="116">Sammelpunkt</text>
 ${boat(0)}${boat(1)}
 <text x="80" y="158">Aufgang</text>
 <text x="275" y="158" fill="${closed ? '#ffab95' : '#b7dec7'}">${closed ? 'Rechts gesperrt' : 'Beide Seiten frei'}</text>
 ${closed ? '<path stroke="#ff886d" stroke-width="3" d="m181 136 11 11m0-11-11 11"/>' : ''}
 <text x="65" y="204">Gang · Glocke</text>
 <text x="65" y="248">Lesesalon A 22</text>
 <text x="275" y="230" fill="#a5dbf5">${reading(2)}</text>
 <text x="80" y="296">Kabine · Weste</text>
 <text x="275" y="296" fill="#a5dbf5">${reading(11)}</text>
 ${line}
 ${targetMark}
 ${companion}
 <g transform="translate(${x(where.x)} ${y(where.z)}) rotate(${(-yaw * 180) / Math.PI})">
 <path d="M0-11 7 8 0 5-7 8Z" fill="#83f8f1" stroke="#062138" stroke-width="1.6"/></g>
 <text x="180" y="341" fill="#9bdedc">▲ Standort · ${here}</text></svg>
 ${nora ? '<div style="color:#ffabbc">● Nora · ' + area(nora.z, nora.x) + '</div>' : ''}
 ${legend}<p>${targetMark ? '◎ ' : ''}${instruction}</p>`
  return { markup, canGuide }
}

// Follow the same steering, flooding and departure rules as assisted walking.
// Reaction time applies at each stop and excludes pauses.
export function rehearseRoute(game: Night, duration: number, reaction = 1, steps = 10) {
  const copy = copyNight(game)
  copy.duration = duration
  const legs: { start: Night; path: Point[]; action: string; at: number; seconds: number }[] = []
  let seconds = 0
  let reason = ''
  function advance(secondsWanted: number) {
    const left = ((launches[1] - copy.minutes) * duration * 60) / 160
    if (secondsWanted >= left) {
      copy.advanceTo(launches[1], left)
      seconds += left
    } else {
      copy.advance(secondsWanted)
      seconds += secondsWanted
    }
  }
  for (let leg = 0; leg < steps && copy.aboard < 0 && !copy.ended && copy.boat >= 0; leg++) {
    const start = copyNight(copy)
    const path: Point[] = []
    const tick = 0.1
    for (let i = 0; i < 1200 && !copy.target.action && !copy.ended && copy.boat >= 0; i++) {
      advance(tick)
      if (copy.ended || copy.boat < 0) break
      const { dx, dz } = copy.guidance()
      const scale = (walkingSpeed * tick) / ((1 + 2.8 * copy.water) * Math.max(1, Math.hypot(dx, dz)))
      const { x, z } = copy.player
      copy.move(dx * scale, dz * scale)
      if (Math.hypot(copy.player.x - x, copy.player.z - z) < 0.0001) break
      path.push({ ...copy.player })
    }
    const action = copy.target.action
    if (action && !copy.ended) {
      advance(reaction)
      if (action === 'Ins Boot steigen' && copy.boat === 1 && !copy.target.action && !copy.ended) {
        legs.push({
          start,
          path,
          action: 'Backbord verpasst · zu Steuerbord wechseln',
          at: copy.minutes,
          seconds,
        })
        continue
      }
    }
    if (copy.ended || copy.boat < 0 || !action || action !== copy.target.action) {
      reason =
        copy.ended ||
        (copy.boat < 0 ? 'Das letzte Boot hat abgelegt' : action ? 'Ziel hat sich geändert' : 'Weg blockiert')
      legs.push({ start, path, action: reason, at: copy.minutes, seconds })
      break
    }
    legs.push({ start, path, action, at: copy.minutes, seconds })
    copy.act()
  }
  const spare =
    copy.aboard < 0 ? 0 : Math.max(0, ((launches[copy.aboard] - copy.minutes) * duration * 60) / 160)
  return { legs, boat: copy.aboard, seconds, reason, spare, end: copy }
}
