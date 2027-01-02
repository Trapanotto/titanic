/** Plan of the way, bow up, 8 units per metre. */
import { area, clock, closedAt, depth, launches, wadingLimit, type Night, type Point } from './night.ts'
import { flooded, trace } from './route.ts'

const HULL = 'M107 129V58Q112 29 180 27Q248 29 253 58V129H194V265H209V320H151V265H166V242H121V218H166V129Z'
const X = (m: number) => 180 + 8 * m, Y = (m: number) => 210 + 8 * m
const points = (p: Point[]) => p.map(q => X(q.x).toFixed(1) + ',' + Y(q.z).toFixed(1)).join(' ')
export function plan(game: Night) {
  const { minutes, aboard, player, nora } = game, closed = minutes >= closedAt, route = trace(game), goal = route?.goal
  const here = aboard >= 0 ? 'Rettungsboot' : area(player.z, player.x), me = aboard >= 0 ? { x: aboard ? 11 : -11, z: -16 } : player
  const wet = flooded(minutes), deep = flooded(minutes, wadingLimit)
  const cm = (z: number) => { const d = Math.round(depth({ x: 0, z }, minutes) * 100); return d ? d + ' cm Wasser' : '' }
  const note = game.ended || (!route || !goal ? game.target.text : !goal.action ? 'Weg derzeit blockiert' : route.distance ? `${Math.ceil(route.distance)} m bis „${goal.action}“` : goal.action)
  const boat = (i: number) => {
    const x = X(i ? 11 : -11), gone = minutes >= launches[i], next = i === (aboard >= 0 ? aboard : game.boat)
    return `<path d="M${x} 50q-15 32 0 64q15-32 0-64Z" fill="${gone ? 'none' : next ? '#f3cf8a' : '#f6f0e4'}" stroke="${next ? '#f3cf8a' : '#f6f0e4'}" stroke-opacity=".6"${gone ? ' stroke-dasharray="3 4"' : ''}/>
<text x="${i ? 322 : 38}" y="78">${i ? 'Steuerbord' : 'Backbord'}</text><text x="${i ? 322 : 38}" y="95" fill="${next ? '#f3cf8a' : 'currentColor'}">${gone ? 'abgelegt' : clock(launches[i])}</text>`
  }
  const text = (x: number, y: number, t: string, more = '') => (t ? `<text x="${x}" y="${y}" ${more}>${t}</text>` : '')
  const blue = 'fill="#8fd6e8"'
  return `<svg viewBox="0 20 360 310" role="img" aria-label="Schiffsplan. Standort ${here}. ${note}." text-anchor="middle" fill="#f6f0e4" fill-opacity=".8">
<defs><pattern id="deep" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#8fd6e8" stroke-width="2"/></pattern><clipPath id="hull"><path d="${HULL}"/></clipPath></defs>
<path d="${HULL}" fill="#f6f0e4" fill-opacity=".07" stroke="#f6f0e4" stroke-opacity=".45" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M167 129V186M180 129V186M193 129V186M167 265H173M187 265H193M166 218V230M166 240V242" stroke="#f6f0e4" stroke-opacity=".45" stroke-width="1.5"/>
<g clip-path="url(#hull)">${wet.map(p => `<polygon points="${points(p)}" fill="#3f9fd0" fill-opacity=".45"/>`).join('')}${deep.map(p => `<polygon points="${points(p)}" fill="url(#deep)" fill-opacity=".7"/>`).join('')}</g>
${boat(0)}${boat(1)}
${text(180, 46, 'Bootsdeck')}${text(180, 101, 'Sammelpunkt')}<circle cx="180" cy="82" r="5" fill="none" stroke="#f6f0e4" stroke-opacity=".7" stroke-width="1.5"/>
${text(104, 160, 'Aufgang')}${closed ? text(262, 160, 'rechts gesperrt', 'fill="#ff9d84"') + '<path d="M181 172l11 11m0-11l-11 11" stroke="#ff9d84" stroke-width="2.5"/>' : ''}
${text(104, 205, 'Gang')}${text(256, 205, cm(2), blue)}${text(72, 234, 'Lesesalon')}${text(112, 298, 'Kabine')}${text(264, 298, cm(11), blue)}
${route && route.points.length > 1 ? `<polyline points="${points(route.points)}" fill="none" stroke="${goal?.action ? '#f3cf8a' : '#ff9d84'}" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>` : ''}
${goal && !game.ended ? `<circle cx="${X(goal.x)}" cy="${Y(goal.z)}" r="9" fill="none" stroke="#f3cf8a" stroke-width="2.5"/>` : ''}
${nora ? `<circle cx="${X(nora.x)}" cy="${Y(nora.z)}" r="4.5" fill="#ffabbc" stroke="#0b1420"/>${text(X(nora.x) + (game.escort === 'reunited' ? 24 : -24), Y(nora.z) + (game.escort === 'reunited' ? -5 : 13), 'Nora', 'fill="#ffabbc"')}` : ''}
<circle cx="${X(me.x)}" cy="${Y(me.z)}" r="6" fill="#f6f0e4" fill-opacity="1" stroke="#0b1420" stroke-width="2"/></svg>`
}
