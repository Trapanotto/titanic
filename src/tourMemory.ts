import { TravelRoute, roles, type Travels } from './travel.ts'
import { Assignment, assignments } from './assignments.ts'
import { RadioDrill, lessons } from './radioDrill.ts'
import { ProvisionRound, orders } from './provisions.ts'
import { MailRound, mailStops } from './mailRound.ts'
import { BathRound, bathRoundStops } from './bathRound.ts'
import { GymRound, exercises } from './gymRound.ts'
import { FireRound, fireStops } from './fireRound.ts'
import { BridgeDrill, drillSteps } from './bridgeDrill.ts'
import { CustomTour } from './customTour.ts'
import { destinationId, restorePlan } from './directory.ts'
import { nameOf } from './manifest.ts'
import { Navigator, type Mark } from './navigator.ts'
import { tourStops } from './tourStops.ts'
import { WatchRoute, watchStops } from './watch.ts'

// Only reference a pin still present in the separate list. Removing one
// must never redirect a saved walk to the next pin at the same list index.
const pinKey = (m: Mark) => JSON.stringify([m.id, m.tier, m.goal.key, m.room, m.x, m.z, !!m.precise])

export function rememberTour(route?: Navigator, pins: readonly Mark[] = []) {
  if (route instanceof TravelRoute) return { kind: 'travel', role: route.role.id }
  if (route instanceof Assignment) return { kind: route.story, index: route.index }
  if (route instanceof CustomTour)
    return { kind: 'custom', index: route.index, stops: route.stops.map(destinationId) }
  if (route instanceof BridgeDrill) return { kind: 'drill', index: route.index }
  if (route instanceof WatchRoute) return { kind: 'bridge', index: route.index }
  if (route instanceof RadioDrill) return { kind: 'radioDrill', index: route.index }
  if (route instanceof ProvisionRound) return { kind: 'provisions', index: route.index }
  if (route instanceof MailRound) return { kind: 'mail', index: route.index }
  if (route instanceof BathRound) return { kind: 'bath', index: route.index }
  if (route instanceof GymRound) return { kind: 'gym', index: route.index }
  if (route instanceof FireRound) return { kind: 'fire', index: route.index }
  if (!route) return
  const { goal, mark } = route
  if (mark && pins.includes(mark)) return { kind: 'pin', target: pinKey(mark) }
  // Session markers and telegram tasks can resemble catalogue points.
  // Only persist the actual catalogue object, never arbitrary coordinates.
  const point = mark && tourStops.find((stop) => stop === mark && stop.goal === goal)
  if (mark && !point) return
  return { kind: 'destination', target: destinationId({ goal, point, name: point?.name ?? nameOf(goal) }) }
}

export function restoreTour(view: unknown, pins: readonly Mark[] = [], travels: Travels = {}) {
  if (!view || typeof view !== 'object' || !('tour' in view)) return
  const { tour } = view
  if (!tour || typeof tour !== 'object') return
  const { kind, index, stops, target } = tour as Record<string, unknown>
  if (kind === 'travel') {
    const role = roles.find((r) => r.id === (tour as { role?: unknown }).role)
    const entry = role && travels[role.id]
    if (role && entry && entry.choices.length > 0 && entry.choices.length < 7)
      return new TravelRoute(role, entry)
    return
  }
  if (kind === 'pin') {
    const mark = pins.find((m) => pinKey(m) === target)
    return mark && new Navigator(mark.goal, mark)
  }
  if (kind === 'destination') {
    const [stop] = restorePlan([target])
    return stop && new Navigator(stop.goal, stop.point)
  }
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) return
  const assignment = assignments.find((m) => m.id === kind)
  if (assignment && index < assignment.count) return new assignment.route(index)
  if (kind === 'radioDrill' && index < lessons.length) return new RadioDrill(index)
  if (kind === 'provisions' && index < orders.length) return new ProvisionRound(index)
  if (kind === 'mail' && index < mailStops.length) return new MailRound(index)
  if (kind === 'bath' && index < bathRoundStops.length) return new BathRound(index)
  if (kind === 'gym' && index < exercises.length) return new GymRound(index)
  if (kind === 'fire' && index < fireStops.length) return new FireRound(index)
  if (kind === 'drill' && index < drillSteps.length) return new BridgeDrill(index)
  if (kind === 'bridge' && index < watchStops.length) return new WatchRoute(index)
  if (kind === 'custom') {
    const plan = restorePlan(stops)
    if (index < plan.length) return new CustomTour(plan, index)
  }
}
