import { clamp, pi } from './craft.ts'
import { contact } from './cobbler.ts'

// Coordinates in metres. The foot remains at a fixed point on the deck
// during stance, then follows a cubic swing with heel lift and toe release.
const thigh = 0.421,
  shin = 0.394
export function stride(phase: number, span: number, amount: number, side: number) {
  const p = (phase + (side < 0 ? 0.5 : 0)) % 1
  const t = clamp(2 * p - 1)
  const swing = 2 * t - 1
  const u = t * t * (3 - 2 * t)
  const lift = Math.sin(t * pi) ** 2
  const forward = span * (p < 0.5 ? 0.25 - p : 0.25 * (2 * u - 1) + 0.5 * t * (1 - t) * swing) * amount
  const vertical =
    Math.sqrt((thigh + shin) ** 2 - (span * 0.253 * amount * Math.cos(p * 2 * pi)) ** 2) - 0.0016
  const y = vertical - 0.129 * lift * amount
  const { hip, knee } = pelvis(forward, y)
  const ankle = -hip - knee + Math.sin(2 * t * pi) * lift * 0.221 * amount
  return {
    height: vertical + 0.083,
    hip,
    knee,
    ankle,
    swing: Math.cos(2 * pi * p) * amount,
  }
}

function pelvis(forward: number, y: number) {
  const k = clamp((forward ** 2 + y ** 2 - thigh ** 2 - shin ** 2) / (2 * thigh * shin), -1, 1)
  const knee = Math.acos(k)
  const hip = -Math.atan2(forward, y) - Math.atan2(shin * Math.sin(knee), thigh + shin * Math.cos(knee))
  return { hip, knee }
}

type Pose = { x: number; z: number; yaw: number }
type Foot = Pose & { up: number; tilt: number }

// The sole is anchored to the deck. At toe-off the heel lifts around
// the ball of the shoe, and at heel strike the toes rise around the heel.
// These offsets follow the shoe last in cobbler.ts, in model metres.
const { sole } = contact
export function planted(body: Pose, feet: Foot[], scale: number, counter = 0, cushion = 0) {
  const c = Math.cos(body.yaw),
    s = Math.sin(body.yaw)
  const ankles = feet.map((foot) => {
    const x = (foot.x - body.x) / scale,
      z = (foot.z - body.z) / scale
    const yaw = foot.yaw - body.yaw
    const pivot = foot.tilt > 0 ? contact.toe : contact.heel
    const sin = Math.sin(foot.tilt),
      cos = Math.cos(foot.tilt)
    const arc = sole * sin + pivot * (1 - cos)
    return {
      x: x * c - z * s + arc * Math.sin(yaw),
      z: x * s + z * c + arc * Math.cos(yaw),
      y: foot.up + sole * cos + pivot * sin,
      yaw,
      tilt: foot.tilt,
    }
  })

  // Advance the hip on the leading side and carry the pelvis over
  // the loaded leg. The free hip drops a little during single support.
  const twist = clamp((ankles[0].z - ankles[1].z) * 0.21, -0.13, 0.13)
  const shift = -counter * 0.031
  let center = Infinity
  const legs = ankles.map((ankle, i) => {
    const side = i ? 1 : -1
    const hipX = shift + side * 0.092 * Math.cos(twist)
    const hipZ = -side * 0.092 * Math.sin(twist)
    const drop = side * 0.006 * counter
    const lateral = ankle.x - hipX,
      forward = ankle.z - hipZ
    const reach = Math.sqrt(Math.max(0, (thigh + shin) ** 2 - forward ** 2 - lateral ** 2))
    center = Math.min(center, reach + ankle.y + drop)
    return { hipX, hipZ, drop, lateral, forward, ankle }
  })
  // Follow a continuous vertical arc as weight moves from one leg to
  // the other. Blend into the reach limit without snapping a knee straight.
  const target = sole + thigh + shin - cushion
  const blend = Math.max(0, 0.008 - Math.abs(center - target))
  center = Math.min(target, center) - blend ** 2 / 0.032 - 0.0018
  return legs.map(({ hipX, hipZ, drop, lateral, forward, ankle }) => {
    const height = center - drop
    const vertical = height - ankle.y
    const y = Math.hypot(vertical, lateral)
    const { hip, knee } = pelvis(forward, y)
    return {
      hipX,
      hipZ,
      height,
      center,
      shift,
      twist,
      hip,
      roll: Math.atan2(lateral, vertical),
      knee,
      ankle: ankle.tilt,
      yaw: ankle.yaw,
      swing: clamp(forward / 0.243, -1, 1),
    }
  })
}
