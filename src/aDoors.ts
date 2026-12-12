import { lobbyDoor } from './mealDoors.ts'
import { place } from './catalog.ts'
import type { Walker } from './passages.ts'
const half = Math.PI / 2
export const loungeOpening = 4.28,
  smokeOpening = 4.45,
  turnstile = -4.95
export const writingEnd = place('writing').width / 2
export const passageCentre = place('writing').length / 2 + 0.98
export type Frame = { x: number; z: number; yaw: number }
export function insideDoor(frame: Frame, depth: number) {
  return { x: frame.x + Math.sin(frame.yaw) * depth, z: frame.z + Math.cos(frame.yaw) * depth }
}
export function doorOffset(frame: Frame, p: { x: number; z: number }) {
  const x = p.x - frame.x,
    z = p.z - frame.z
  return {
    depth: x * Math.sin(frame.yaw) + z * Math.cos(frame.yaw),
    side: x * Math.cos(frame.yaw) - z * Math.sin(frame.yaw),
  }
}
export function across(from: Frame, to: Frame, p: Walker): Walker {
  const { depth, side } = doorOffset(from, p)
  return {
    x: to.x - side * Math.cos(to.yaw) - depth * Math.sin(to.yaw),
    z: to.z + side * Math.sin(to.yaw) - depth * Math.cos(to.yaw),
    yaw: p.yaw + Math.atan2(Math.sin(to.yaw + Math.PI - from.yaw), Math.cos(to.yaw + Math.PI - from.yaw)),
    pitch: p.pitch,
  }
}
export const openings: Record<string, Frame & { next: string; span: number }> = {
  restaurant: { next: 'paris', x: -place('restaurant').width / 2, z: 0, yaw: half, span: 0.93 },
  paris: { next: 'restaurant', x: place('paris').width / 2, z: 0, yaw: -half, span: 0.93 },
  lounge: { next: 'writing', x: loungeOpening, z: -place('lounge').length / 2, yaw: 0, span: 0.98 },
  writing: { next: 'lounge', x: -writingEnd, z: passageCentre, yaw: half, span: 0.98 },
  smoking: { next: 'veranda', x: turnstile, z: -place('smoking').length / 2, yaw: 0, span: 0.8 },
  veranda: { next: 'smoking', x: turnstile, z: place('veranda').length / 2, yaw: Math.PI, span: 0.8 },
}
export function aExits(id: string): Frame[] {
  if (id === 'restaurant' || id === 'paris')
    return [{ x: 0, z: id === 'paris' ? place('paris').length / 2 : lobbyDoor, yaw: Math.PI }]
  if (id === 'writing') return [{ x: writingEnd, z: passageCentre, yaw: -half }]
  const pair =
    id === 'lounge'
      ? [-loungeOpening, loungeOpening]
      : id === 'smoking'
        ? [smokeOpening, -smokeOpening]
        : id === 'veranda'
          ? [-turnstile]
          : []
  return pair.map((x) => ({ x, z: place(id).length / 2, yaw: Math.PI }))
}
// Apertures are slightly in front of the solid backing of an inactive
// door. Restrict the exceptional collision strip to the reveal itself.
export function inOpening(door: Frame, x: number, z: number) {
  const { depth, side } = doorOffset(door, { x, z })
  return depth > -0.179 && depth < 0.412 && Math.abs(side) < 0.282
}
export function facesOpening(p: Walker, door: Frame, width: number) {
  const { depth, side } = doorOffset(door, p)
  if (depth > 2.15 || Math.abs(side) > width + 0.385 || Math.cos(p.yaw - door.yaw) < 0.37) return
  return { near: depth < 0.807 && Math.abs(side) < width }
}
