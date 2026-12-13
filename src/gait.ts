import { clamp, pi } from './craft.ts'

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
  const vertical = Math.sqrt((thigh + shin) ** 2 - (span * 0.253 * amount * Math.cos(p * 2 * pi)) ** 2) - 0.0016
  const y = vertical - 0.129 * lift * amount
  const { hip, knee } = pelvis(forward, y)
  const ankle = -hip - knee + Math.sin(2 * t * pi) * lift * 0.221 * amount
  return { height: vertical + 0.083, hip, knee, ankle, swing: Math.cos(2 * pi * p) * amount }
}

function pelvis(forward: number, y: number) {
  const k = clamp((forward ** 2 + y ** 2 - thigh ** 2 - shin ** 2) / (2 * thigh * shin), -1, 1)
  const knee = Math.acos(k)
  const hip = -Math.atan2(forward, y) - Math.atan2(shin * Math.sin(knee), thigh + shin * Math.cos(knee))
  return { hip, knee }
}

type Pose = { x: number; z: number; yaw: number }
type Foot = Pose & { up: number; tilt: number }

// Solve in each leg's own vertical plane. The contact is a deck point,
// so a step to the side or a turn never rotates a planted shoe with the hip.
export function planted(body: Pose, feet: Foot[], scale: number) {
  let height = thigh + shin
  const c = Math.cos(body.yaw),
    s = Math.sin(body.yaw)
  const legs = feet.map((foot, i) => {
    const x = (foot.x - body.x) / scale,
      z = (foot.z - body.z) / scale
    const lateral = x * c - z * s - (i ? 1 : -1) * 0.092,
      forward = x * s + z * c
    const reach = Math.sqrt(Math.max(0, (thigh + shin) ** 2 - forward ** 2 - lateral ** 2))
    height = Math.min(height, reach + foot.up)
    return { lateral, forward, foot }
  })
  height -= 0.0013
  return legs.map(({ lateral, forward, foot }) => {
    const vertical = height - foot.up
    const y = Math.hypot(vertical, lateral)
    const { hip, knee } = pelvis(forward, y)
    return {
      height: height + 0.084,
      hip,
      roll: Math.atan2(lateral, vertical),
      knee,
      ankle: foot.tilt,
      yaw: foot.yaw - body.yaw,
      swing: clamp(forward / 0.243, -1, 1),
    }
  })
}
