/** The board game: every turn walks to the next action, calmly or in a hurry. Rebuilt from the list of turns, never from saved coordinates. */
import { Night } from './night.ts'
import { rehearse } from './route.ts'

export type Move = 'rush' | 'act' | 'skip'
export function boardTurns(history: unknown = []) {
  const moves: Move[] = []
  let game = new Night(6), boosts = 4, reason = ''
  const preview = (fast: boolean) => rehearse(game, fast ? 1 : 2.7)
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
      game = result.end; reason = result.reason
      if (fast) boosts--
    }
    moves.push(move)
    return true
  }
  if (Array.isArray(history)) for (const move of history) if (!['rush', 'act', 'skip'].includes(move) || !apply(move)) break
  return { game, boosts, reason, moves, preview }
}
