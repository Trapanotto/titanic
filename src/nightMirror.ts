import { clamp } from './night.ts'

// Two long, soft signals give way to a steady light. Leave time to
// recognise the answer before the steamer closes the remaining distance.
export function bridgeReply(age: number, reduced: boolean) {
  if (age < 0) return { light: 0, approach: 0 }
  if (reduced) return { light: 0.85, approach: 0 }
  const ramp = clamp((age - 2.8) / 14)
  const pulse = age < 2.8 ? Math.sin((Math.PI * age) / 1.4) ** 2 : 0
  return { light: 0.38 + 0.62 * pulse, approach: ramp * ramp * (3 - 2 * ramp) }
}
