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
  const k = clamp((forward * forward + y * y - thigh ** 2 - shin ** 2) / (2 * thigh * shin), -1, 1)
  const knee = Math.acos(k)
  const hip = -Math.atan2(forward, y) - Math.atan2(shin * Math.sin(knee), thigh + shin * Math.cos(knee))
  const ankle = -hip - knee + Math.sin(2 * t * pi) * lift * 0.221 * amount
  return { height: vertical + 0.083, hip, knee, ankle, swing: Math.cos(2 * pi * p) * amount }
}
