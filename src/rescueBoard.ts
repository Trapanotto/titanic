import { clock, launches } from './night.ts'
import { nightMap, rehearseRoute, traceRoute } from './nightMap.ts'
import { rescueStart } from './nightRescue.ts'

const get = (id: string) => document.getElementById(id)!
const button = (id: string) => get(id) as HTMLButtonElement
type Move = 'rush' | 'act' | 'skip'
const key = 'titanic.rescueBoard.v1'
const moves: Move[] = []
let { game } = rescueStart(6)
let boosts = 4
let reason = ''
function precise(at: number) {
  const seconds = Math.floor(at * 60 + 1e-7)
  return clock(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function preview(fast: boolean) {
  return rehearseRoute(game, game.duration, fast ? 1 : 2.7, 1)
}
function arrival(fast: boolean) {
  const result = preview(fast)
  return result.reason ? 'zu spät' : precise(result.end.minutes)
}
function show() {
  try {
    sessionStorage.setItem(key, JSON.stringify(moves))
  } catch {
    // In-memory undo works even when storage is unavailable.
  }
  button('undo').disabled = !moves.length
  get('timeLeft').textContent = doneLabel()
  get('timeLeft').hidden = game.aboard >= 0 || !!reason
  const done = game.aboard >= 0 || !!reason
  const action = done ? '' : traceRoute(game)?.goal.action
  get('clock').textContent = precise(game.minutes)
  get('clock').setAttribute('datetime', precise(game.minutes))
  get('map').innerHTML = nightMap(game, 0).markup
  get('journal').replaceChildren(
    ...game.logbook.map((row) => {
      const p = document.createElement('p')
      p.textContent = clock(row.at) + ' · ' + row.text
      return p
    }),
  )
  const letter = game.jacket && game.letter === 'desk'
  const nora = game.bell && game.escort === 'waiting'
  button('skip').hidden = done || !(letter || nora)
  button('skip').textContent = letter ? 'Brief zurücklassen' : 'Ohne Nora weiter'
  button('rush').hidden = done || boosts === 0
  if (!button('rush').hidden) button('rush').textContent = 'Beeilen (' + boosts + ') · ' + arrival(true)
  button('act').textContent = done ? 'Noch einmal' : (action || 'Zum Ziel') + ' · ' + arrival(false)
  if (done) {
    get('story').textContent =
      reason ||
      'Du bist im Boot. ' +
        (game.escort === 'reunited' ? 'Nora ist bei ihrem Bruder. ' : '') +
        (game.letter === 'delivered' ? 'Claras Brief ist beim Steward.' : '')
  } else {
    get('story').textContent = letter
      ? 'Claras Brief liegt auf dem Tisch. Der Umweg führt später zum Steward an Backbord.'
      : nora
        ? 'Nora wartet vor A 20. Bringst du sie zu ihrem Bruder?'
        : !game.jacket
          ? 'Der rechte Aufgang ist gesperrt. Die Weste liegt am Bett.'
          : game.logbook.at(-1)!.text + '.'
  }
}
function doneLabel() {
  const remaining = launches[1] * 60 - Math.floor(game.minutes * 60 + 1e-7)
  return 'Bis 02:05 Uhr · ' + Math.floor(remaining / 60) + ' min ' + (remaining % 60) + ' s'
}
function apply(move: Move) {
  if (game.aboard >= 0 || reason || moves.length >= 9) return false
  if (move === 'skip') {
    if (game.jacket && game.letter === 'desk') game.letter = 'off'
    else if (game.bell && game.escort === 'waiting') game.escort = 'off'
    else return false
  } else {
    const fast = move === 'rush'
    if (fast && boosts === 0) return false
    const result = preview(fast)
    game = result.end
    reason = result.reason
    if (fast) boosts--
  }
  moves.push(move)
  return true
}
// Rebuild only from valid choices, keeping the main 3D saves independent.
function restore(history: unknown) {
  moves.length = 0
  game = rescueStart(6).game
  boosts = 4
  reason = ''
  if (Array.isArray(history))
    for (const move of history) {
      if (!['rush', 'act', 'skip'].includes(move) || !apply(move)) break
    }
}
for (const move of ['act', 'rush', 'skip'] as const)
  button(move).onclick = () => {
    if (move === 'act' && (game.aboard >= 0 || reason)) restore([])
    else apply(move)
    show()
  }
button('undo').onclick = () => {
  restore(moves.slice(0, -1))
  show()
}
try {
  restore(JSON.parse(sessionStorage.getItem(key) ?? '[]'))
} catch {
  restore([])
}
show()
