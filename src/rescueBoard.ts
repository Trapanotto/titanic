import { clock } from './night.ts'
import { nightMap, rehearseRoute, traceRoute } from './nightMap.ts'
import { rescueStart } from './nightRescue.ts'

const get = (id: string) => document.getElementById(id)!
const button = (id: string) => get(id) as HTMLButtonElement
let { game } = rescueStart(6)
let boosts = 4
let reason = ''
function show() {
  const done = game.aboard >= 0 || !!reason
  const action = traceRoute(game)?.goal.action
  get('clock').textContent = clock(game.minutes)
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
  button('rush').textContent = 'Beeilen · ' + boosts + ' übrig'
  button('act').textContent = done ? 'Noch einmal' : action || 'Zum Ziel'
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
          ? 'Wasser dringt in die Kabine. Du hast noch 15 Minuten.'
          : game.logbook.at(-1)!.text + '.'
  }
}
function step(fast: boolean) {
  if (game.aboard >= 0 || reason) {
    game = rescueStart(6).game
    reason = ''
    boosts = 4
  } else {
    if (fast && !boosts) return
    const result = rehearseRoute(game, game.duration, fast ? 1 : 2.7, 1)
    game = result.end
    reason = result.reason
    if (fast) boosts--
  }
  show()
}
button('act').onclick = () => step(false)
button('rush').onclick = () => step(true)
button('skip').onclick = () => {
  if (game.letter === 'desk') game.letter = 'off'
  else if (game.escort === 'waiting') game.escort = 'off'
  show()
}
show()
