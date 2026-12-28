import { clear, launches, Night } from './night.ts'

type View = { yaw: number; pitch: number; lantern: boolean }
export function nightSave(game: Night, view: View) {
  const {
    minutes,
    duration,
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
    player: { x, z },
  } = game
  return { version: 1, minutes, duration, x, z, jacket, bell, alarmAge, mustered, aboard, ...view }
}

export function restoreNight(raw: unknown) {
  if (!raw || typeof raw !== 'object') return
  const { version, minutes, duration, x, z, jacket, bell, alarmAge, mustered, aboard, yaw, pitch, lantern } =
    raw as ReturnType<typeof nightSave>
  if (version !== 1 || ![10, 30, 60, 160].includes(duration) || ![-1, 0, 1].includes(aboard)) return
  if (
    ![minutes, x, z, alarmAge, yaw, pitch].every(Number.isFinite) ||
    minutes < 0 ||
    minutes >= 160 ||
    Math.abs(pitch) > 1.2 ||
    alarmAge < 0 ||
    alarmAge > 10 ||
    !clear(x, z, minutes)
  )
    return
  if (![jacket, bell, mustered, lantern].every((v) => typeof v === 'boolean')) return
  if ((!jacket && (bell || mustered)) || (!bell && alarmAge !== 0)) return
  if (
    aboard >= 0 &&
    (!mustered ||
      minutes < (launches[aboard - 1] ?? 0) ||
      Math.hypot(x - (aboard === 0 ? -8.85 : 8.85), z + 16) >= 2.1)
  )
    return
  const game = Object.assign(new Night(duration), {
    player: { x, z },
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
  })
  game.advanceTo(minutes)
  if (game.ended) return
  return { game, yaw, pitch, lantern }
}
