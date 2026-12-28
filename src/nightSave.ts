import { signalDuration } from './signalTiming.ts'
import { clear, launches, Night, signalTimes } from './night.ts'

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
    letter,
    postscript,
    player: { x, z },
  } = game
  return {
    version: 1,
    signalAge: game.signalAge < signalDuration ? game.signalAge : null,
    letter,
    postscript,
    minutes,
    duration,
    x,
    z,
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
    ...view,
  }
}

export function restoreNight(raw: unknown) {
  if (!raw || typeof raw !== 'object') return
  const {
    version,
    signalAge,
    letter = 'off',
    postscript = 'none',
    minutes,
    duration,
    x,
    z,
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
    yaw,
    pitch,
    lantern,
  } = raw as ReturnType<typeof nightSave>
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
  if (!['none', 'song', 'garden'].includes(postscript)) return
  if (postscript !== 'none' && letter !== 'carried' && letter !== 'delivered') return
  if (!['off', 'desk', 'carried', 'delivered'].includes(letter)) return
  if (letter === 'desk' && (bell || mustered)) return
  if (letter === 'carried' && (!jacket || aboard >= 0)) return
  if (letter === 'delivered' && !mustered) return
  const game = Object.assign(new Night(duration), {
    letter,
    postscript,
    player: { x, z },
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
  })
  game.advanceTo(minutes)
  if (game.ended) return
  game.signalAge =
    typeof signalAge === 'number' && signalAge >= 0 && signalAge < signalDuration && minutes >= signalTimes[0]
      ? signalAge
      : Infinity
  return { game, yaw, pitch, lantern }
}
