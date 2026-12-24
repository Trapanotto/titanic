import * as T from 'three'
import { light, ports } from './craft.ts'
import { cast } from './cast.ts'
import { filmBatches } from './filmBatches.ts'

// In the two long shots before the evacuation an adult is only 6–12
// pixels tall. Instance the silhouettes together, following the actual
// passengers' positions, turns, height and clothing colours.
function distantPassengers(board: T.Group) {
  const people = board.children.filter((n) => n.userData.role && !n.userData.reader)
  const figures = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial(),
    Math.max(1, people.length * 8),
  )
  figures.visible = figures.frustumCulled = false
  figures.layers.set(3)
  figures.instanceMatrix.setUsage(T.DynamicDrawUsage)
  board.add(figures)
  const local = new T.Matrix4(),
    world = new T.Matrix4(),
    tint = new T.Color()
  let coloured = false
  return (active: boolean) => {
    figures.visible = active && people.length > 0
    if (!figures.visible) return
    let i = 0
    for (const person of people) {
      const member = cast[person.userData.identity]
      const coat = member.jacket ?? [0x44302a, 0xe0ceb6, 0xf4ebd8, 0x16223a, 0x8e7661, 0x75503b][member.coat]
      const lower = member.lower ?? (member.coat === 1 ? 0x632a35 : 0x1d2330)
      person.updateMatrix()
      const part = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
        local.makeScale(w, h, d).setPosition(x, y, z)
        figures.setMatrixAt(i, world.multiplyMatrices(person.matrix, local))
        if (!coloured) figures.setColorAt(i, tint.setHex(color))
        i++
      }
      const gait = (person.userData.stridePhase ?? 0) * 0.107
      part(coat, 0, 1.147, 0, 0.22, 0.439, 0.162)
      part(0xb18d76, 0, 1.656, 0, 0.114, 0.145, 0.122)
      part(member.hatTone ?? member.hair, 0, 1.788, 0, 0.149, 0.067, 0.148)
      for (const side of [-1, 1]) {
        part(coat, side * 0.226, 1.173, -side * gait * 0.63, 0.072, 0.389, 0.084)
        part(lower, side * 0.108, 0.468, side * gait, 0.1, 0.503, 0.125)
      }
      if (member.coat === 1) part(lower, 0, 0.49, 0, 0.26, 0.543, 0.195)
    }
    figures.count = i
    figures.instanceMatrix.needsUpdate = true
    coloured = true
  }
}

// The water uses its own camera on layer 0. Keep the hull, deckhouses,
// illuminated windows, lifeboats, funnels and flooding in that reflection.
// Layer 1 holds detail seen by the movie camera. Layer 2 holds fine
// hardware which falls below a pixel in the wide tracking shots.
export function filmDetail(
  ship: T.Group,
  passengers: T.Group,
  camera: T.PerspectiveCamera,
  still: T.Object3D[] = [],
) {
  const parts: [T.Mesh, number, number][] = []
  const m = new T.Matrix4()
  function trim(mesh: T.InstancedMesh) {
    if (mesh.material === ports || mesh.material === light) return 0
    const g = mesh.geometry
    if (g instanceof T.ExtrudeGeometry || (g instanceof T.PlaneGeometry && g.attributes.position.count > 128))
      return 1
    if (!(g instanceof T.CylinderGeometry || g instanceof T.SphereGeometry || g instanceof T.TorusGeometry))
      return 0
    let radial = 0,
      longest = 0
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const e = m.elements
      const r = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]))
      radial = Math.max(radial, r)
      longest = Math.max(longest, m.getMaxScaleOnAxis())
    }
    if (
      longest <= 0.06 ||
      (g instanceof T.TorusGeometry && longest < 0.29) ||
      (g instanceof T.CylinderGeometry && radial < 0.027 && longest < 1.4)
    )
      return 2
    if (longest < 0.52 || (g instanceof T.CylinderGeometry && radial < 0.065)) return 1
    return 0
  }
  ship.traverse((node) => {
    if (!(node instanceof T.InstancedMesh)) return
    const layer = trim(node)
    if (layer) parts.push([node, node.layers.mask, 1 << layer])
  })
  for (const person of passengers.children)
    person.traverse((node) => {
      // The shadows at their feet are repeated pieces as well.
      if (node instanceof T.Mesh && node.layers.mask === 1)
        parts.push([node, node.layers.mask, person.userData.role ? 4 : 2])
    })
  const film = new Map(parts.map(([mesh, , mask]) => [mesh, mask]))
  const swaps = still.map((parent) => filmBatches(parent, (mesh) => film.get(mesh) ?? mesh.layers.mask))
  const showPeople = distantPassengers(passengers)
  let active = false
  const original = camera.layers.mask
  // An adult is drawn as a silhouette below a fiftieth of the picture's height.
  const people = passengers.children.filter((n) => n.userData.role)
  const eye = new T.Vector3(),
    at = new T.Vector3()
  function distant() {
    if (!passengers.visible) return false
    passengers.updateWorldMatrix(true, false)
    eye.copy(camera.position)
    passengers.worldToLocal(eye)
    let near = Infinity
    for (const { position } of people) near = Math.min(near, at.copy(position).distanceToSquared(eye))
    return 1.75 / (Math.sqrt(near) * 2 * Math.tan((camera.fov * Math.PI) / 360)) < 0.02
  }
  const layers = (enabled: boolean, silhouettes = false) => {
    const far = enabled && silhouettes && distant()
    if (enabled !== active) {
      for (const [mesh, saved, film] of parts) mesh.layers.mask = enabled ? film : saved
      for (const swap of swaps) swap(enabled)
      active = enabled
    }
    showPeople(far)
    camera.layers.mask = enabled ? original | (far ? 10 : 6) : original
    return far
  }
  // The view of the whole ship keeps every fitting. Only its passengers become
  // silhouettes as long as they are as small as in the film.
  layers.crowd = () => {
    const far = distant()
    showPeople(far)
    camera.layers.mask = far ? original | 8 : original
    if (far) for (const person of people) person.visible = false
    return far
  }
  return layers
}
