import { seaSearch } from './seaSearch.ts'
import { clock, launches } from './night.ts'
import { nightMap, traceRoute } from './nightMap.ts'
import { boardKey, boardTurns } from './rescueTurns.ts'

const get = (id: string) => document.getElementById(id)!
const button = (id: string) => get(id) as HTMLButtonElement
const offlineGame = document.getElementById('offlineGame')
if (offlineGame && import.meta.env.PROD) offlineGame.hidden = false
let board = boardTurns()
function precise(at: number) {
  const seconds = Math.floor(at * 60 + 1e-7)
  return clock(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function arrival(fast: boolean) {
  const result = board.preview(fast)
  return result.reason ? 'zu spät' : precise(result.end.minutes)
}
function show() {
  const { moves, game, boosts, reason } = board
  let stored = false
  try {
    sessionStorage.setItem(boardKey, JSON.stringify(moves))
    stored = true
  } catch {
    // In-memory undo works even when storage is unavailable.
  }
  button('undo').disabled = !moves.length
  get('timeLeft').textContent = doneLabel()
  get('timeLeft').hidden = game.aboard >= 0 || !!reason
  const done = game.aboard >= 0 || !!reason
  button('launchSearch').hidden = game.aboard < 0 || !!reason
  get('toNight').hidden = !moves.length || !!reason || !stored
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
  const { game } = board
  const remaining = launches[1] * 60 - Math.floor(game.minutes * 60 + 1e-7)
  return 'Bis 02:05 Uhr · ' + Math.floor(remaining / 60) + ' min ' + (remaining % 60) + ' s'
}
for (const move of ['act', 'rush', 'skip'] as const)
  button(move).onclick = () => {
    if (board.game.aboard >= 0) resetSearch()
    board = boardTurns(
      move === 'act' && (board.game.aboard >= 0 || board.reason) ? [] : [...board.moves, move],
    )
    show()
  }
button('undo').onclick = () => {
  if (board.game.aboard >= 0) resetSearch()
  board = boardTurns(board.moves.slice(0, -1))
  show()
}
try {
  board = boardTurns(JSON.parse(sessionStorage.getItem(boardKey) ?? '[]'))
} catch {
  // The map remains playable without session storage.
}
show()
const resetSearch = seaSearch(button('launchSearch'))
