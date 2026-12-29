import { rehearseRoute } from './nightMap.ts'
import { rescueStart } from './nightRescue.ts'

type Move = 'rush' | 'act' | 'skip'
export const boardKey = 'titanic.rescueBoard.v1'

// Reconstruct the trip from bounded choices instead of trusting saved coordinates.
export function boardTurns(history: unknown = []) {
  const moves: Move[] = []
  let { game } = rescueStart(6)
  let boosts = 4
  let reason = ''
  function preview(fast: boolean) {
    return rehearseRoute(game, game.duration, fast ? 1 : 2.7, 1)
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

  if (Array.isArray(history)) {
    for (const move of history) {
      if (!['rush', 'act', 'skip'].includes(move) || !apply(move)) break
    }
  }
  return { game, boosts, reason, moves, preview }
}

export function boardDeparture(history: unknown, duration: number) {
  if (!Array.isArray(history) || !history.length || history.length > 9) return
  const { game, moves, reason } = boardTurns(history)
  if (reason || moves.length !== history.length) return
  // The seven-step challenge requires both optional tasks. Short routes
  // continue as a standard late start, preserving completed actions.
  if (moves.includes('skip')) game.journal = game.journal.filter((entry) => entry.key !== 'rescue')
  game.duration = duration
  const { dx, dz } = game.guidance()
  return { game, yaw: game.aboard >= 0 ? 0 : Math.atan2(-dx, -dz), pitch: -0.13, lantern: false }
}
