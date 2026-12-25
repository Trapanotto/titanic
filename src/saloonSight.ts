import * as T from 'three'
import { openingOnScreen } from './openings.ts'

// The dining saloon, the reception room and the great staircase are one model.
// Seen from one of them, the next begins behind a wall with one or two openings
// in it. What no opening shows is left out of the picture.
export type Opening = { x: number; z: number; half: number; base: number; height: number }
type Room = { node: T.Object3D; people?: T.Object3D[]; pieces?: T.Object3D[] }
// The largest groups without a lamp in them. Lamps stay lit: their light falls
// through the opening, and another number of them would need other programs.
export function unlit(node: T.Object3D, out: T.Object3D[] = []) {
  const start = out.length
  let lit = (node as T.Light).isLight === true
  for (const child of node.children) if (unlit(child, out)) lit = true
  if (!lit) {
    out.length = start
    out.push(node)
  }
  return lit
}
// Closer to an opening than this, everything beyond counts as in sight.
const threshold = 0.8
const margin = 0.12

const corners = [0, 1, 2, 3].map(() => new T.Vector4())
// The part of the screen that each opening covers.
function cuts(openings: Opening[], view: T.Matrix4) {
  const found: T.Vector4[] = []
  for (const { x, z, half, base, height } of openings) {
    for (const [i, side, y] of [
      [0, -1, -margin],
      [1, 1, -margin],
      [2, 1, height],
      [3, -1, height],
    ])
      corners[i].set(x + side * (half + margin), base + y, z, 1).applyMatrix4(view)
    const crop = new T.Vector4()
    if (openingOnScreen(corners, crop)) found.push(crop)
  }
  return found
}
// One opening seen through another.
export function overlap(a: T.Vector4, b: T.Vector4) {
  const x = Math.max(a.x, b.x),
    y = Math.max(a.y, b.y),
    w = Math.min(a.x + a.z, b.x + b.z) - x,
    h = Math.min(a.y + a.w, b.y + b.w) - y
  return w > 0 && h > 0 ? new T.Vector4(x, y, w, h) : undefined
}
const zoom = new T.Matrix4()
function frustumOf({ x, y, z: w, w: h }: T.Vector4, view: T.Matrix4) {
  // Stretch the cut-out to the whole screen. Its borders then bound the view.
  zoom.set(1 / w, 0, 0, -(2 * x + w - 1) / w, 0, 1 / h, 0, -(2 * y + h - 1) / h, 0, 0, 1, 0, 0, 0, 0, 1)
  return new T.Frustum().setFromProjectionMatrix(zoom.multiply(view))
}

export function saloonSight(
  rooms: Record<'dining' | 'reception' | 'stairs', Room>,
  doors: Opening[],
  arch: Opening,
) {
  const view = new T.Matrix4(),
    body = new T.Sphere(new T.Vector3(), 1.3),
    hidden: T.Object3D[] = []
  let counted = -Infinity
  function hide(node: T.Object3D) {
    if (!node.visible) return
    node.visible = false
    hidden.push(node)
  }
  function limit(room: Room, cut: T.Vector4[] | undefined) {
    if (!cut || !room.node.visible) return
    if (!cut.length) return room.pieces?.forEach(hide)
    const views = cut.map((c) => frustumOf(c, view))
    for (const person of room.people ?? []) {
      body.center.setFromMatrixPosition(person.matrixWorld).y += 0.9
      if (!views.some((v) => v.intersectsSphere(body))) hide(person)
    }
  }
  // Leaves out what cannot be seen, until `restore` is called.
  function narrow(id: string, camera: T.PerspectiveCamera) {
    if (id !== 'dining' && id !== 'reception' && id !== 'stairs') return
    const now = performance.now()
    if (now - counted > 2000 || now < counted) {
      counted = now
      for (const room of Object.values(rooms)) {
        room.people = []
        room.node.traverse((o) => o.userData.role && room.people!.push(o))
        unlit(room.node, (room.pieces = []))
      }
    }
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const eye = camera.position
    const near = (o: Opening) =>
      Math.abs(eye.z - o.z) < threshold && Math.abs(eye.x - o.x) < o.half + threshold
    const toDoors = doors.some(near) ? undefined : cuts(doors, view),
      toArch = near(arch) ? undefined : cuts([arch], view)
    const both =
      toDoors &&
      toArch &&
      toDoors.flatMap((a) => toArch.map((b) => overlap(a, b)).filter((c) => c !== undefined))
    if (id === 'dining') {
      limit(rooms.reception, toDoors)
      limit(rooms.stairs, both)
    } else if (id === 'stairs') {
      limit(rooms.reception, toArch)
      limit(rooms.dining, both)
    } else {
      limit(rooms.dining, toDoors)
      limit(rooms.stairs, toArch)
    }
  }
  function restore() {
    for (const node of hidden) node.visible = true
    hidden.length = 0
  }
  return { narrow, restore }
}
