import type { Group } from 'three'
import type { Sound } from './sound.ts'
import type { Action } from './pilot.ts'

type View = { x: number; z: number; yaw: number }
export type Station = {
  x: number
  z: number
  reach: number
  kind: string
  prompt: () => string
  engage: (sound: Sound) => void
}

// Measure horizontal sight as well as reach. A glance down at the chart
// must not operate a telegraph behind the observer.
export function selection(stations: Station[], p: View) {
  const sx = Math.sin(p.yaw),
    sz = Math.cos(p.yaw)
  let score = Infinity,
    best = -1
  for (let i = 0; i < stations.length; i++) {
    const { x, z, reach } = stations[i]
    const u = p.x - x,
      v = p.z - z,
      d = Math.hypot(u, v)
    const forward = u * sx + v * sz
    if (d > reach || forward < 0.4 * d) continue
    const cost = d + 1.6 * (d - forward)
    if (cost < score) {
      score = cost
      best = i
    }
  }
  return best
}

export function watch(root: Group, stations: Station[]) {
  const turns = [0, 12, 24, 12, 0, -12, -24, -12]
  let turn = 0
  stations.push({
    kind: 'helm',
    x: 0,
    z: -0.141,
    reach: 1.61,
    prompt: () => {
      const n = turns[(turn + 1) % turns.length]
      if (!n) return 'Ruder mittschiffs legen'
      return 'Ruder ' + Math.abs(n) + '° ' + (n > 0 ? 'Backbord' : 'Steuerbord')
    },
    engage(audio) {
      turn = (turn + 1) % turns.length
      const angle = turns[turn]
      root.userData.angle = (angle * Math.PI) / 18
      audio.tone(731, 189, 0.217, 0.73, true)
    },
  })
  root.userData.bridgeAction = (p: View): Action | undefined => {
    const i = selection(stations, p)
    if (i < 0) return
    return { kind: stations[i].kind, label: stations[i].prompt(), target: String(i) }
  }
  root.userData.bridgeUse = (a: Action, audio: Sound) => {
    const station = stations[Number(a.target)]
    if (!station || station.kind !== a.kind) return false
    station.engage(audio)
    return true
  }
}
