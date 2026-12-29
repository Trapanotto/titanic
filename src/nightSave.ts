import { signalDuration } from './signalTiming.ts'
import {
  beatWindow,
  clear,
  launches,
  memories,
  Night,
  signalTimes,
  strokeCount,
  strokeSeconds,
  trailLength,
} from './night.ts'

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
    preferStarboard: game.preferStarboard,
    sketchHunt: game.sketchHunt,
    escort: game.escort,
    trail: game.trail.map(({ x, z }) => ({ x, z })),
    rowing: game.rowing,
    strokes: game.strokes,
    strokeAge: game.strokeAge,
    beatLeft: game.beatLeft,
    onBeat: game.onBeat,
    journal: game.journal.map(({ at, key }) => ({ at, key })),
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
    preferStarboard = false,
    sketchHunt = false,
    escort = 'off',
    trail,
    rowing = false,
    strokes = 0,
    strokeAge = strokeSeconds,
    beatLeft = 0,
    onBeat = 0,
    journal,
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
  if (
    typeof preferStarboard !== 'boolean' ||
    (preferStarboard && (!mustered || aboard === 0 || letter === 'carried'))
  )
    return
  if ((!jacket && (bell || mustered)) || (!bell && alarmAge !== 0)) return
  if (
    aboard >= 0 &&
    (!mustered ||
      (!preferStarboard && minutes < (launches[aboard - 1] ?? 0)) ||
      Math.hypot(x - (aboard === 0 ? -8.85 : 8.85), z + 16) >= 2.1)
  )
    return
  if (!['none', 'song', 'garden'].includes(postscript)) return
  if (postscript !== 'none' && letter !== 'carried' && letter !== 'delivered') return
  if (!['off', 'desk', 'carried', 'delivered'].includes(letter)) return
  if (letter === 'desk' && (bell || mustered)) return
  if (letter === 'carried' && (!jacket || aboard >= 0)) return
  if (letter === 'delivered' && !mustered) return
  if (typeof rowing !== 'boolean' || !Number.isInteger(strokes) || strokes < 0 || strokes > strokeCount)
    return
  if (!Number.isFinite(strokeAge) || strokeAge < 0 || strokeAge > strokeSeconds) return
  if (!Number.isInteger(onBeat) || onBeat < 0 || onBeat > Math.max(0, strokes - 1)) return
  if (!Number.isFinite(beatLeft) || beatLeft < 0 || beatLeft > beatWindow) return
  if (beatLeft && (!strokes || strokes === strokeCount)) return
  if (!strokes && strokeAge !== strokeSeconds) return
  if (strokes && (!rowing || aboard < 0 || minutes < launches[aboard] + 3)) return
  if (strokes === strokeCount && strokeAge === strokeSeconds) return
  if (!['off', 'waiting', 'together', 'reunited'].includes(escort)) return
  if (escort === 'waiting' && mustered) return
  if (escort === 'together' && (!bell || mustered)) return
  if (escort === 'reunited' && (!bell || !mustered)) return
  if (typeof sketchHunt !== 'boolean') return
  const game = Object.assign(new Night(duration), {
    preferStarboard,
    sketchHunt,
    escort,
    rowing,
    letter,
    postscript,
    player: { x, z },
    jacket,
    bell,
    alarmAge,
    mustered,
    aboard,
  })
  // Old checkpoints have no record of when actions happened.
  if (journal !== undefined || minutes > 0) game.journal = []
  if (Array.isArray(journal) && journal.length <= Object.keys(memories).length) {
    for (const entry of journal) {
      if (!entry || typeof entry.key !== 'string' || !Object.hasOwn(memories, entry.key)) continue
      const { at, key } = entry
      if (!Number.isFinite(at) || at < (game.journal.at(-1)?.at ?? 0) || at > minutes) continue
      if (!game.journal.some((item) => item.key === key)) game.journal.push({ at, key })
    }
  }
  if (escort === 'together') {
    game.trail = [{ x, z }]
    if (
      Array.isArray(trail) &&
      trail.length &&
      trail.length <= trailLength &&
      trail.every((point, i) => {
        const next = trail[i + 1] ?? game.player
        return (
          point &&
          Number.isFinite(point.x) &&
          Number.isFinite(point.z) &&
          clear(point.x, point.z, 0) &&
          Math.hypot(next.x - point.x, next.z - point.z) < 0.16
        )
      })
    )
      game.trail = trail.map(({ x, z }) => ({ x, z }))
  }
  game.advanceTo(minutes)
  if (game.ended) return
  game.strokes = strokes
  game.strokeAge = strokeAge
  game.beatLeft = beatLeft
  game.onBeat = onBeat
  if (!game.journal.length) game.remember('resumed')
  game.signalAge =
    typeof signalAge === 'number' && signalAge >= 0 && signalAge < signalDuration && minutes >= signalTimes[0]
      ? signalAge
      : Infinity
  return { game, yaw, pitch, lantern }
}
