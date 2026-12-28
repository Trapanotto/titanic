import type { Role, Duty } from './itinerary.ts'

export type Period = 'day' | 'evening' | 'night'
// Keep the same physical paths and reservations when the light changes.
// A steward stops to inspect a table during service, then makes a quieter
// round after dinner. Officers keep a longer lookout on the night watch.
const duties: Record<Role, Record<Period, Duty[]>> = {
  steward: {
    day: ['wait', 'inspect', 'watch'],
    evening: ['inspect', 'listen', 'inspect'],
    night: ['watch', 'wait', 'inspect'],
  },
  guest: {
    day: ['talk', 'listen', 'lookout'],
    evening: ['watch', 'talk', 'listen'],
    night: ['lookout', 'wait', 'watch'],
  },
  lady: {
    day: ['listen', 'talk', 'lookout'],
    evening: ['talk', 'listen', 'watch'],
    night: ['lookout', 'watch', 'wait'],
  },
  officer: {
    day: ['lookout', 'watch', 'inspect'],
    evening: ['watch', 'lookout', 'inspect'],
    night: ['lookout', 'lookout', 'watch'],
  },
  worker: {
    day: ['inspect', 'watch', 'inspect'],
    evening: ['inspect', 'listen', 'wait'],
    night: ['watch', 'inspect', 'inspect'],
  },
}
export function routine(role: Role, period: Period, id: number, time: number) {
  const list = duties[role][period]
  return list[Math.floor((time + id * 2.3) / (period === 'night' ? 15 : 9)) % list.length]
}
export function dwell(role: Role, period: Period) {
  if (period === 'day') return 1
  if (role === 'steward') return period === 'evening' ? 0.68 : 1.45
  if (role === 'officer' || role === 'worker') return period === 'night' ? 1.55 : 1
  return period === 'night' ? 0.65 : 1.35
}
