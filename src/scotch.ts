import * as T from 'three'
import { Craft, pi, sides, type Tick } from './craft.ts'
import type { Walker } from './passages.ts'
import type { Action } from './pilot.ts'

import { vessel, apertureY, boilerLength, firePitch, needles } from './scotchShell.ts'
import { hinges } from './scotchDoors.ts'
import { forge } from './scotchFire.ts'
export { boilerDiameter, axisY, boilerLength, firePitch } from './scotchShell.ts'
type Gate = { key: string; x: number; y: number; z: number; side: number; phase: number; base: T.Matrix4 }
type Battery = {
  mouths: Gate[]
  selected?: Gate
  add: (gate: Gate) => void
  gauge: (x: number, z: number, side: number, index: number) => void
}
function battery(root: T.Group): Battery | undefined {
  return root.userData.fireboxes
}
export function scotchAction(p: Walker, room: T.Group): Action | undefined {
  const unit = battery(room)
  if (!unit) return
  let best = 1.13,
    match: Gate | undefined
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw)
  for (const gate of unit.mouths) {
    const dx = p.x - gate.x,
      dz = p.z - gate.z,
      along = dx * s + dz * c
    if (dz * gate.side < 0.017 || along < 0.105 || along > 2.18 || gate.side * c < 0.273) continue
    const off = Math.abs(dx * c - dz * s)
    const elevation = Math.abs(Math.atan2(gate.y - 1.633, along) - p.pitch)
    if (off > 0.565 || elevation > 0.553) continue
    const score = off + 0.137 * along + 0.492 * elevation
    if (score < best) {
      best = score
      match = gate
    }
  }
  if (!match) return
  return {
    kind: 'furnace',
    furnaceOpen: match === unit.selected,
    label: match === unit.selected ? 'Feuertür schließen' : 'Feuertür öffnen',
    target: match.key,
    near: true,
  }
}
export function scotchUse(room: T.Group, action: Action) {
  const unit = battery(room)
  if (!unit || action.kind !== 'furnace') return false
  const gate = unit.mouths.find((q) => q.key === action.target)
  if (!gate) return false
  unit.selected = gate === unit.selected ? undefined : gate
  return !!unit.selected
}
function create(root: T.Group, ticks: Tick[]): Battery {
  const set = hinges(root),
    light = forge(root),
    gauge = needles(root, ticks)
  const unit: Battery = {
    mouths: [],
    gauge,
    add(gate) {
      set(unit.mouths.length, gate.base, 0)
      unit.mouths.push(gate)
    },
  }
  root.userData.fireboxes = unit
  let moving: Gate | undefined
  ticks.push((t, dt) => {
    // One fire at a time for the visitor. Never show opposed furnace mouths open.
    moving ??= unit.selected
    if (!moving) {
      light(t, 0)
      return
    }
    const old = moving.phase
    moving.phase = T.MathUtils.clamp(old + dt * (moving === unit.selected ? 1.364 : -1.828), 0, 1)
    if (old !== moving.phase) set(unit.mouths.indexOf(moving), moving.base, moving.phase)
    light(t, root.userData.cold ? 0 : T.MathUtils.smoothstep(moving.phase, 0.141, 0.854), moving.base)
    if (moving.phase === 0) moving = undefined
  })
  return unit
}
export function scotch(k: Craft, root: T.Group, ticks: Tick[], x: number, single: boolean, index: number) {
  const unit = battery(root) ?? create(root, ticks)
  const L = boilerLength(single) / 2
  vessel(k, x, single, index)
  for (const side of single ? [1] : sides) {
    unit.gauge(x, L * side, side, index)
    for (let j = -1; j <= 1; j++) {
      const X = x + side * j * firePitch,
        y = apertureY(j),
        z = side * (L + 0.17)
      const base = new T.Matrix4().makeRotationY(side > 0 ? 0 : pi).setPosition(X, y, z)
      unit.add({ x: X, y, z, side, phase: 0, key: index + '/' + side + '/' + j, base })
    }
  }
}
