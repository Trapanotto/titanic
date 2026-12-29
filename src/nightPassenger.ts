import * as T from 'three'
import { Craft } from './craft.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clear, floor, clamp, type Night } from './night.ts'

// Keep each articulated segment to one draw call.
export function nightPassenger() {
  const wool = 0x284458,
    trim = 0x192837,
    boots = 0x281b18,
    skin = 0xe2ad80
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  const pieces: T.BufferGeometry[] = []
  function part(g: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const c = new T.Color(color)
    const attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
    pieces.push(g.setAttribute('color', attr).translate(x, y, z))
  }
  function round(color: number, x: number, y: number, z: number, a: number, b: number, c: number) {
    part(new T.SphereGeometry(1, 16, 10).scale(a, b, c), color, x, y, z)
  }
  function finish() {
    return new T.Mesh(mergeGeometries(pieces.splice(0)), material)
  }
  part(new T.CylinderGeometry(0.21, 0.185, 0.5, 20).scale(1, 1, 0.7), wool, 0, 1.17, 0)
  round(wool, 0, 1.39, 0, 0.245, 0.104, 0.142)
  part(new T.CylinderGeometry(0.175, 0.237, 0.32, 20).scale(1, 1, 0.7), wool, 0, 0.91, 0)
  part(new T.CylinderGeometry(0.19, 0.195, 0.06, 20).scale(1, 1, 0.74), trim, 0, 1.04, 0)
  round(skin, 0, 1.613, 0, 0.101, 0.146, 0.119)
  round(0x4b2e20, 0, 1.652, 0.028, 0.109, 0.129, 0.111)
  round(0x4b2e20, 0, 1.59, 0.114, 0.078, 0.071, 0.061)
  round(0x962f36, 0, 1.49, 0, 0.136, 0.064, 0.136)
  round(trim, 0, 1.728, 0, 0.212, 0.022, 0.197)
  round(wool, 0, 1.779, 0, 0.131, 0.08, 0.127)
  part(new T.CylinderGeometry(0.127, 0.134, 0.036, 24), 0x962f36, 0, 1.758, 0)
  const body = finish()
  const shadow = new T.Group()
  const shade = new Craft()
  shade.shade(0, 0, 0.92, 0.75, 0.025)
  shade.bake(shadow)
  body.add(shadow)
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++)
      part(new T.BoxGeometry(0.076, 0.361, 0.08), 0xe6cf9f, i * 0.08, 1.247, s * 0.165)
    for (const y of [1.14, 1.36]) part(new T.BoxGeometry(0.412, 0.033, 0.021), 0x765333, 0, y, s * 0.211)
  }
  const jacket = finish()
  body.add(jacket)
  const limbs = [-1, 1].map((side) => {
    round(wool, 0, -0.15, 0, 0.071, 0.216, 0.079)
    round(wool, 0, -0.43, -0.044, 0.061, 0.176, 0.074)
    round(skin, 0, -0.61, -0.083, 0.048, 0.09, 0.052)
    const arm = finish()
    arm.position.set(side * 0.247, 1.4, 0)
    round(trim, 0, -0.21, 0, 0.096, 0.267, 0.099)
    const thigh = finish()
    thigh.position.set(side * 0.106, 0.91, 0)
    round(trim, 0, -0.171, 0, 0.076, 0.235, 0.081)
    round(boots, 0, -0.375, -0.045, 0.074, 0.073, 0.146)
    const shin = finish()
    shin.position.y = -0.45
    thigh.add(shin)
    body.add(arm, thigh)
    return { arm, thigh, shin, side }
  })
  const handle = new T.Mesh(
    new T.CylinderGeometry(0.046, 0.038, 0.22, 12),
    new T.MeshStandardMaterial({ color: 0x966435, metalness: 0.5 }),
  )
  handle.position.set(0, -0.61, -0.08)
  const lens = new T.Mesh(
    new T.CylinderGeometry(0.06, 0.045, 0.06, 12),
    new T.MeshBasicMaterial({ color: 0xffda8a }),
  )
  lens.position.y = -0.13
  handle.add(lens)
  limbs[1].arm.add(handle)
  let previous = 0,
    energy = 0,
    lastTime = -1,
    boom = 0
  let forward = 1,
    lateral = 0
  const last = new T.Vector2()
  function follow(
    game: Night,
    yaw: number,
    pitch: number,
    step: number,
    camera: T.Camera,
    ship: T.Group,
    time: number,
    lantern: boolean,
    reduced: boolean,
  ) {
    const { x, z } = game.player
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    let room = 0
    for (let d = 0.05; d <= 2.65; d += 0.05) {
      if (!clear(x + d * dx, z + d * dz, game.minutes)) break
      room = d
    }
    // Contract immediately near walls. Ease out into open space so the
    // camera does not jump backwards at each door jamb.
    const dt = time - lastTime
    const reset = dt <= 0 || dt > 0.25 || lastTime < 0
    lastTime = time
    if (reset || reduced) boom = room
    else boom = Math.min(room, boom + (room - boom) * (1 - Math.exp(-6 * dt)))
    const distance = boom
    const vx = x - last.x,
      vz = z - last.y,
      travel = Math.hypot(vx, vz)
    last.set(x, z)
    const blend = reset ? 1 : 1 - Math.exp(-14 * dt)
    const moving = !reset && travel > 0.00001 && step !== previous
    if (moving) {
      forward += (-(vx * dx + vz * dz) / travel - forward) * blend
      lateral += ((vx * dz - vz * dx) / travel - lateral) * blend
    }
    energy += (Number(moving) - energy) * blend
    previous = step
    if (distance < 0.8 || pitch > 0.62 || pitch < -0.92) return
    body.visible = true
    jacket.visible = game.jacket
    handle.visible = lantern
    body.position.set(x, floor(z) + 0.028 * energy * Math.abs(Math.sin(step)), z)
    shadow.visible = game.water < 0.02 && (z >= -3 || z <= -10)
    shadow.position.y = floor(z) - body.position.y
    body.rotation.y = yaw
    for (const { arm, thigh, shin, side } of limbs) {
      const swing = side * Math.sin(step) * energy
      arm.rotation.x = lantern && side === 1 ? 1.27 + pitch * 0.38 : -0.34 * swing * forward
      arm.rotation.z = lantern && side === 1 ? 0.17 : -0.18 * swing * lateral
      thigh.rotation.x = 0.47 * swing * forward
      thigh.rotation.z = 0.32 * swing * lateral
      shin.rotation.x = -0.53 * Math.max(0, side * Math.cos(step)) * energy
    }
    const cx = x + distance * dx,
      cz = z + distance * dz
    const height = clamp(
      floor(z) + 1.72 - distance * 0.65 * Math.sin(pitch),
      floor(cz) + 1.35,
      floor(cz) + 2.39,
    )
    camera.position.set(cx, height, cz).applyMatrix4(ship.matrixWorld)
  }
  return { body, follow, lens }
}
