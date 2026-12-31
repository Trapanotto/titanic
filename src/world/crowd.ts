/** Fills the ship for the free walk. Import lazily together with the rooms; the last night casts its own people. */
import type { Ctx } from '../core/world.ts'
import { DECK } from '../core/plan.ts'
import type { Person, PersonOpts } from './people.ts'
import * as stair from './stair.ts'
import * as bridge from './bridge.ts'
import * as radio from './radio.ts'
import * as lounge from './lounge.ts'
import * as dining from './dining.ts'
import * as boiler from './boiler.ts'

const HP = Math.PI / 2, BD = DECK.boat, AD = DECK.a
type Path = [number, number][]
const stroll = (kind: PersonOpts['kind'], y: number, path: Path, seed: number, speed = 0.95): PersonOpts => ({ kind, x: path[0][0], y, z: path[0][1], yaw: Math.atan2(path[1][1] - path[0][1], path[1][0] - path[0][0]), path: [path[1], path[0]], speed, seed })

/** Most important first: weaker devices take the head of each list. */
const DECKS: PersonOpts[] = [
  // A couple takes the air on the starboard boat deck.
  stroll('gentleman', BD, [[25, 9.15], [51.5, 9.15]], 3), stroll('lady', BD, [[25, 8.5], [51.5, 8.5]], 12),
  { kind: 'officer', x: 41.2, y: BD, z: -12.9, yaw: -HP, pose: 'stand', seed: 24 },
  stroll('lady', AD, [[24, 12.3], [58, 12.3]], 7), stroll('gentleman', AD, [[24, 12.95], [58, 12.95]], 9),
  { kind: 'girl', x: 30.75, y: BD, z: 12.5, yaw: HP - 0.3, pose: 'stand', seed: 5 }, { kind: 'lady', x: 31.3, y: BD, z: 11.75, yaw: HP + 0.35, pose: 'stand', seed: 2 },
  { kind: 'gentleman', x: 15.45, y: BD, z: 9.85, yaw: HP, pose: 'sit', seed: 14 }, { kind: 'lady', x: 16.2, y: BD, z: 9.85, yaw: HP - 0.1, pose: 'sit', seed: 9 },
  stroll('gentleman', BD, [[57, -9.1], [20, -9.1]], 18, 1.15),
  { kind: 'sailor', x: 51.3, y: BD, z: -11.6, yaw: 0.2, pose: 'work', seed: 33 },
  { kind: 'gentleman', x: 12.6, y: BD, z: 11.6, yaw: HP - 0.5, pose: 'sit', seat: 0.34, seed: 27 },
  { kind: 'steward', x: 45, y: AD, z: -11.4, yaw: Math.PI, path: [[8, -11.4], [45, -11.4]], speed: 1.3, seed: 4 },
  { kind: 'gentleman', x: 47.5, y: AD, z: 13.35, yaw: HP, pose: 'stand', seed: 31 },
  { kind: 'lady', x: 33.6, y: AD, z: -12.6, yaw: -HP - 0.5, pose: 'stand', seed: 19 }, { kind: 'gentleman', x: 32.8, y: AD, z: -12.9, yaw: -0.6, pose: 'stand', seed: 21 },
  { kind: 'lady', x: 13.8, y: BD, z: 11.6, yaw: HP - 0.55, pose: 'sit', seat: 0.34, seed: 22 },
  { kind: 'gentleman', x: 41.4, y: BD, z: 12.7, yaw: HP, pose: 'stand', seed: 38 },
]
const STAIR: PersonOpts[] = [
  { kind: 'gentleman', x: 39.6, y: AD, z: 1.05, path: [[36.4, 1.05], [32.7, 1.05], [32.7, 3.1], [37, 3.1], [39.3, 3.6]], speed: 0.85, seed: 41 },
  { kind: 'lady', x: 39.4, y: AD, z: -3.3, yaw: 0.9, pose: 'stand', seed: 43 }, { kind: 'gentleman', x: 40.1, y: AD, z: -2.6, yaw: -2.4, pose: 'stand', seed: 44 },
  { kind: 'steward', x: 39.6, y: AD, z: 5.6, yaw: -1.9, pose: 'stand', seed: 45 },
  { kind: 'lady', x: 36.4, y: AD, z: 6.6, yaw: -HP, pose: 'sit', seed: 47 }, { kind: 'gentleman', x: 35.6, y: AD, z: -6.6, yaw: HP, pose: 'sit', seed: 48 },
  { kind: 'lady', x: 38.9, y: BD, z: -4.4, yaw: 2.6, pose: 'stand', seed: 49 },
]

let folk: Person[] = []
/** Walk mode: call once after all zones are built. Figures themselves are built one per frame, nearest first. */
export function populate(ctx: Ctx) {
  if (folk.length) return
  const t = ctx.q.tier
  const take = (list: readonly PersonOpts[] | undefined, n: number[]) => {
    for (const o of (list ?? []).slice(0, n[t])) {
      const g = ctx.physics.ground(o.x, o.z, o.y + 0.2)
      if (!g || Math.abs(g.y - o.y) > 0.4) continue
      const p = ctx.people.add({ ...o, y: g.y, pose: o.kind === 'operator' && o.pose === 'sit' ? 'work' : o.pose })
      p.attentive = !o.path && (o.pose ?? 'stand') === 'stand' && o.kind !== 'stoker'
      folk.push(p)
    }
  }
  const of = (m: object) => (m as { PEOPLE?: PersonOpts[] }).PEOPLE
  take(DECKS, [7, 9, 12, 14]); take(STAIR, [3, 4, 5, 5]); take(of(stair), [2, 3, 3, 3])
  take(of(bridge), [4, 5, 5, 5]); take(of(radio), [1, 1, 2, 2]); take(of(lounge), [3, 4, 5, 5]); take(of(boiler), [3, 4, 4, 4])
  // The saloon list ends with musician and stewards: keep them on every device.
  const d = of(dining) ?? [], seats = d.filter(o => o.pose === 'sit' && o.kind !== 'musician'), staff = d.filter(o => !seats.includes(o))
  take(seats, [3, 4, 6, 7]); take(staff.map(o => o.kind === 'musician' ? { ...o, pose: 'work' as const } : o), [2, 2, 3, 3])
}
export function depopulate() { for (const p of folk) p.remove(); folk = [] }
