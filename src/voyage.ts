import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { splash } from './spray.ts'
import { atmosphere, effects } from './atlantic.ts'
import { finish, group, V, half, clamp, dayglass, ports, release, materials, pi, type Tick } from './craft.ts'
import { makeVessel, weatherDeck, B } from './hull.ts'
import { company } from './company.ts'
import { interior } from './rooms.ts'
import { place, outdoor } from './catalog.ts'
import { filmFrame, fadeAt, duration } from './sequence.ts'
import { Floor } from './walk.ts'
import { optics } from './lens.ts'
import { Sound } from './sound.ts'

export const audio = new Sound()
export async function init(canvas: HTMLCanvasElement, onEnd: () => void) {
  await materials()
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const grade = optics(renderer)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.055, 5400)
  const pmrem = new T.PMREMGenerator(renderer),
    studio = new RoomEnvironment()
  scene.environment = pmrem.fromScene(studio, 0.04).texture
  studio.dispose()
  pmrem.dispose()
  const sun = new T.DirectionalLight(0xffe9c6, 3.4),
    fill = new T.HemisphereLight(0xe3f2ff, 0x897664, 1.71)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 0.4, far: 226 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00017
  sun.shadow.normalBias = 0.022
  scene.add(sun, sun.target, fill)
  const waves = splash(scene),
    water = atmosphere(scene),
    fx = effects(scene),
    s = makeVessel(scene),
    shipTicks: Tick[] = []
  const board = group(s.ship),
    who = company(board, shipTicks)
  for (const a of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      who(
        -63 + i * 18,
        a * (i === 2 || i === 3 || i === 4 ? 10.03 : 8.16),
        i % 3 ? 'guest' : 'steward',
        half,
        4,
        B,
      )
    for (let i = 0; i < 6; i++) who(-56 + i * 20, a * 11.85, i % 2 ? 'guest' : 'lady', half, 6, 15.35)
    who(5.18, a * 12.99, 'lady', a > 0 ? -1.91 : -0.99, 0, B)
    who(4.57, a * 11.92, 'guest', 1.03, 0, B)
    who(21, a * 12.86, 'officer', a > 0 ? 0.453 : pi - 0.53, 0, B)
    who(-16, a * 11.97, 'steward', half, 7, B)
  }
  let room = group(scene),
    ticks: Tick[] = []
  const state = {
    nearby: '',
    id: '',
    night: false,
    haze: 0,
    high: true,
    paused: false,
    filmTime: 0,
    time: 0,
    fade: 0,
    orbitDistance: 212,
    keys: new Set<string>(),
    view: { x: 0, z: 0, yaw: 0, pitch: 0 },
    floor: new Floor(1, 1),
    sensitivity: 1,
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, state.high ? 1.65 : 0.84))
    renderer.setSize(innerWidth, Math.max(1, innerHeight), false)
    renderer.shadowMap.enabled = state.high
    camera.aspect = innerWidth / Math.max(innerHeight, 1)
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const aim = new V()
  function start(id: string) {
    state.keys.clear()
    const film = id === 'film',
      inside = !outdoor.has(id) && !film
    const fresh = new T.Group(),
      updates: Tick[] = []
    const floor = inside ? interior(fresh, place(id), updates) : weatherDeck(id)
    release(room)
    room = fresh
    ticks = updates
    scene.add(fresh)
    state.nearby = ''
    state.id = id
    state.floor = floor
    Object.assign(state.view, floor.spawn)
    if (id === 'orbit') {
      state.view.yaw = 0.78
      state.view.pitch = 0.177
      state.orbitDistance = Math.min(435, Math.max(228, 355 / camera.aspect))
    }
    state.filmTime = 0
    state.paused = false
    state.fade = 0
    water.sea.visible = s.ship.visible = !inside
    board.visible = !film
    s.wires.visible = true
    s.wires.rotation.z = 0
    s.wires.position.y = 0
    board.rotation.z = 0
    board.position.y = 0
    s.ship.position.y = 0
    s.ship.rotation.set(0, 0, 0)
    camera.fov = inside ? 68 : 64
    camera.near = inside ? 0.044 : 0.108
    camera.updateProjectionMatrix()
    for (const part of [s.fore, s.aft]) {
      part.rotation.set(0, 0, 0)
      part.position.set(-18, 0, 0)
    }
    for (const mast of s.stacks) {
      mast.rotation.x = 0
      mast.position.y = B + 3
    }
    for (const { g, s: a, x, r } of s.boats) {
      r.add(g)
      g.children[0].visible = false
      g.position.set(x, B + 0.82, a * 11.68)
      g.rotation.set(0, 0, 0)
    }
    fx(0, false, 0)
  }
  function move(dt: number) {
    const { keys: k, view: p, id, floor: f } = state
    const key = (...keys: string[]) => Number(keys.some((s) => k.has(s)))
    const x = key('KeyD') - key('KeyA'),
      z = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown')
    p.yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.68
    p.pitch = clamp(p.pitch + (key('PageUp') - key('PageDown')) * dt, -1.4, 1.4)
    if (id === 'orbit') {
      p.yaw -= x * dt
      p.pitch = clamp(p.pitch, 0.016, 1.46)
      state.orbitDistance = clamp(state.orbitDistance - z * dt * 70, 38, 435)
      const d = state.orbitDistance
      camera.position.set(
        Math.sin(p.yaw) * d * Math.cos(p.pitch),
        12 + Math.sin(p.pitch) * d,
        Math.cos(p.yaw) * d * Math.cos(p.pitch),
      )
      camera.fov = 47
      const centering = Math.min(1, Math.max(0, (d - 112) / 85))
      camera.lookAt(centering * (15900 / d) * Math.sin(p.yaw) * Math.cos(p.pitch), 13, 0)
      camera.updateProjectionMatrix()
      return false
    }
    const speed =
      (dt * (k.has('ShiftLeft') || k.has('ShiftRight') ? 4.63 : 2.24)) / Math.max(1, Math.hypot(x, z))
    const a = Math.sin(p.yaw),
      b = Math.cos(p.yaw)
    const u = p.x,
      v = p.z
    f.move(p, (b * x - a * z) * speed, (-a * x - b * z) * speed)
    const walking = Math.hypot(p.x - u, p.z - v) > 0.0001
    camera.position.set(
      p.x,
      f.height(p.x, p.z) + 1.633 + (walking ? 0.022 * Math.sin(state.time * 14) : 0),
      p.z,
    )
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    return walking
  }
  function direct(t: number) {
    const frame = filmFrame(t)
    state.fade = frame.fade
    for (const [i, part] of [s.fore, s.aft].entries()) {
      const [y, trim, list, x] = i ? frame.stern : frame.bow
      part.position.set(-18 + x, y, 0)
      part.rotation.set((list * pi) / 180, 0, (trim * pi) / 180)
    }
    board.visible = t < 31
    s.wires.visible = t < 54
    s.wires.rotation.z = s.fore.rotation.z
    s.wires.position.y = s.fore.position.y + Math.sin(s.fore.rotation.z) * 18
    board.rotation.z = s.fore.rotation.z
    board.position.y = s.fore.position.y + Math.sin(s.fore.rotation.z) * 18
    s.stacks[0].rotation.x = frame.fall * 1.52
    s.stacks[0].position.y = B + 3 - 7 * frame.fall
    s.ship.updateMatrixWorld(true)
    s.boats.forEach(({ g, x, s: a, r }, i) => {
      const t0 = 21 + ((i * 7) % 16) * 1.27,
        drop = fadeAt(t0 + 1.1, t0 + 5.5, t)
      g.children[0].visible = t > t0 - 2
      if (g.parent !== s.ship) s.ship.add(g)
      const local = new V(x, B + 0.82, a * (11.68 + 5 * fadeAt(t0, t0 + 1.25, t)))
      r.localToWorld(local)
      const away = Math.max(0, t - t0 - 5)
      g.position
        .copy(local)
        .lerp(
          new V(
            x - away * 0.41,
            0.256 + 0.086 * Math.sin(t * 1.857 + i),
            a * (16.68 + away * (0.84 + (i % 3) * 0.29)),
          ),
          drop,
        )
      g.rotation.set(
        0.043 * Math.sin(t + i) * drop,
        Math.sin(away * 0.18 + i) * 0.27 * drop,
        r.parent!.rotation.z * (1 - drop),
      )
    })
    const [x, y, z, ax, ay, az, fov] = frame.lens
    const j =
      fadeAt(11.77, 12.1, t) * (1 - fadeAt(12.36, 16.25, t)) +
      0.59 * fadeAt(54, 55.5, t) * (1 - fadeAt(56, 58, t))
    camera.position.set(x, y + 0.076 * j * Math.sin(54 * t), z)
    camera.lookAt(ax, ay + j * 0.184 * Math.sin(28 * t), az)
    camera.fov = fov
    camera.updateProjectionMatrix()
    return frame
  }
  let last = performance.now()
  function render(now: number) {
    const dt = clamp((now - last) * 0.001, 0, 0.166)
    last = now
    const { id, paused } = state
    if (!id || document.hidden || paused) {
      audio.update(id, state.time, false, true)
      return
    }
    const film = id === 'film',
      inside = !film && !outdoor.has(id),
      night = state.night || film,
      mist = film || inside ? 0 : state.haze
    state.time += dt
    if (film) state.filmTime += dt
    const t = film ? state.filmTime : state.time
    if (film && t >= duration) {
      onEnd()
      return
    }
    const frame = film ? direct(t) : null
    const walking = film ? false : move(dt)
    if (!inside) for (const tick of shipTicks) tick(t, dt)
    for (const tick of ticks) tick(t, dt)
    state.nearby = ''
    if (!film && id !== 'orbit') {
      let distance = 2.82
      for (const person of (inside ? room : board).children) {
        const role = person.userData.role
        if (!role) continue
        const pos = person.position
        const dx = pos.x - camera.position.x,
          dz = pos.z - camera.position.z
        const d = Math.hypot(dx, dz)
        const forward = -Math.sin(state.view.yaw) * dx - Math.cos(state.view.yaw) * dz
        if (d < distance && forward > 0.28 * d && Math.abs(pos.y + 1.64 - camera.position.y) < 1.4) {
          distance = d
          state.nearby = role
        }
      }
    }
    waves(t, film)
    if (!inside) fx(t, film, frame?.ice ?? 0)
    water.sea.material.uniforms.wake.value = film ? 1 - fadeAt(15, 23, t) : 1
    water.update(t, night, mist)
    ;(finish('19') as T.MeshStandardMaterial).emissive
      .setRGB(5.2, 2.37, 0.62)
      .multiplyScalar(night ? (frame?.power ?? 1) : 0)
    ports.emissive.setRGB(2.85, 1.116, 0.177).multiplyScalar(night ? (frame?.power ?? 1) : 0.018)
    dayglass.uniforms.night.value = +night
    dayglass.uniforms.time.value = t
    dayglass.uniforms.mist.value = state.haze
    fill.color.set(inside ? 0xffedcf : night ? 0x99bbee : 0x9dc2ef)
    fill.groundColor.set(inside ? 0x97705a : night ? 0x374967 : 0x978982)
    fill.intensity = inside ? 0.84 : night ? 0.52 : 0.93
    scene.environmentIntensity = inside ? 0.36 : night ? 0.083 : 0.28
    sun.color.set(night ? 0x94bafe : 0xffcb8d)
    sun.intensity = inside ? 0.0 : night ? 0.52 : 4.39 - mist * 1.26
    sun.castShadow = !inside && !film && id !== 'orbit' && state.high
    aim.copy(camera.position)
    aim.y = 10
    sun.target.position.copy(aim)
    sun.position.copy(aim).add(new V(65, 23, 74))
    if (state.high) grade(scene, camera, night)
    else renderer.render(scene, camera)
    audio.update(id, t, walking, false)
  }
  return { state, start, resize, render, renderer }
}
