import { windowViews } from './throughGlass.ts'
import { returnGate, watchStops } from './watch.ts'
import { navigationRoom } from './wheelhousePlan.ts'
import { illuminateWindows } from './deckWindows.ts'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { climb, ladderAt } from './catwalk.ts'
import { splash } from './spray.ts'
import { atmosphere, effects } from './atlantic.ts'
import {
  deckSun,
  shadowSpan,
  saveSun,
  stablePCF,
  cabinLamps,
  auxiliaryShadow,
  deckShadow,
} from './stableShadow.ts'
import { FrameBudget } from './frameBudget.ts'
import { filmDetail } from './filmDetail.ts'
import { passageSun, windowSun } from './daylight.ts'
import { group, half, clamp, dayglass, ports, release, materials, pi, type Tick } from './craft.ts'
import { makeVessel, weatherDeck, B } from './hull.ts'
import { liftAt, type lifts } from './lifts.ts'
import { aSuite } from './aDeck.ts'
import { doorView } from './doorView.ts'
import { hearthSound } from './smokingSound.ts'
import { gateFrames, nearGate, type Gateway } from './gateways.ts'
import { openings, insideDoor, across, doorOffset, type Frame } from './aDoors.ts'
import { letterAt } from './writingLetter.ts'
import { menuAt } from './menuCard.ts'
import { crossWell, wellY } from './landings.ts'
import { landingPictures } from './foyer.ts'
import { company, moveAmong } from './company.ts'
import { deckReaders } from './readers.ts'
import { connected, connection } from './saloonDoors.ts'
import { buildSalons } from './dDeck.ts'
import { bathLadders } from './swimmingWater.ts'
import { bathAction } from './baths.ts'
import { interior } from './rooms.ts'
import { levels, place, outdoor } from './catalog.ts'
import { filmFrame, fadeAt, duration } from './sequence.ts'
import { Floor } from './walk.ts'
import { lookingGlass } from './glass.ts'
import { optics, simpleOutput } from './lens.ts'
import { Sound } from './sound.ts'

import { fittings } from './lodging.ts'
import { roomSide } from './fitout.ts'
import { localRoom, passage, crossing, type Walker } from './passages.ts'
import { windowAt } from './sashes.ts'
import { suiteView } from './parlours.ts'
import { tankTop } from './tank.ts'
import { isMachinery } from './stokeholds.ts'
import { scotchAction, scotchUse } from './scotch.ts'
import { rooms, hallDeck, hallId, roomByKey, type Room } from './manifest.ts'
import { approach, exposed, type Action } from './pilot.ts'
import { Stride } from './stride.ts'
import { Handheld } from './handheld.ts'
import { Swim } from './swim.ts'
import { approachAtSea } from './arrival.ts'
import { speakerScore } from './attention.ts'
export const audio = new Sound()
// Three also multiplies the matrices of invisible descendants. In this
// scene each pass hides whole decks or rooms. Let the parent recompute
// the branch fully on its first visible frame, including the skinned pose.
function suspendHidden(root: T.Object3D) {
  const update = root.updateMatrixWorld
  let dirty = false
  root.updateMatrixWorld = function (force) {
    if (!this.visible) {
      dirty = true
      return
    }
    update.call(this, force || dirty)
    dirty = false
  }
}
export async function init(
  canvas: HTMLCanvasElement,
  onEnd: () => void,
  report?: (value: number, stage: string) => void,
) {
  let loaded = 0
  const decoded = () => report?.(6 + ++loaded * 6, 'Materialien und Himmel')
  const [panorama, paintings] = await Promise.all([
    new HDRLoader().loadAsync('./horizon.hdr').then((hdr) => {
      decoded()
      return hdr
    }),
    landingPictures(),
    materials(decoded),
  ])
  report?.(63, 'Licht und Atlantik')
  if (report) await new Promise(requestAnimationFrame)
  panorama.wrapS = T.RepeatWrapping
  panorama.generateMipmaps = true
  panorama.minFilter = T.LinearMipMapLinearFilter
  dayglass.uniforms.marine.value = panorama
  // The scene is multisampled in the HDR target. The canvas only presents
  // a full-screen triangle, so multisampling it a second time has no effect.
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    antialias: false,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  for (const texture of paintings) renderer.initTexture(texture)
  stablePCF()
  cabinLamps()
  const grade = optics(renderer)
  const simple = simpleOutput(renderer)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.055, 5400)
  const pmrem = new T.PMREMGenerator(renderer),
    studio = new RoomEnvironment()
  scene.environment = pmrem.fromScene(studio, 0.04).texture
  studio.dispose()
  pmrem.dispose()
  const reflect = lookingGlass(renderer, scene)
  const door = doorView(renderer, scene)
  const sun = new T.DirectionalLight(0xffe9c6, 3.4),
    fill = new T.HemisphereLight(0xe3f2ff, 0x897664, 1.71)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -32,
    right: 32,
    top: 32,
    bottom: -32,
    near: 0.4,
    far: 226,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00017
  sun.shadow.normalBias = 0.022
  const doorShadow = auxiliaryShadow(sun)
  const refreshDeckShadow = deckShadow(sun)
  const budget = new FrameBudget()
  scene.add(sun, sun.target, fill)
  report?.(68, 'Schiff und Decks')
  if (report) await new Promise(requestAnimationFrame)
  const waves = splash(scene),
    water = atmosphere(scene, panorama),
    fx = effects(scene),
    s = makeVessel(scene),
    shipTicks: Tick[] = []
  dayglass.uniforms.normalSampler.value = water.sea.material.uniforms.normalSampler.value
  report?.(72, 'Passagiere und Besatzung')
  if (report) await new Promise(requestAnimationFrame)
  const board = group(s.ship),
    who = company(board, shipTicks, camera.position, 'weather')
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
  deckReaders(board, shipTicks, camera.position)
  const filmLayers = filmDetail(s.ship, board, camera)
  suspendHidden(s.ship)
  for (const person of board.children) suspendHidden(person)
  let room = group(scene),
    ticks: Tick[] = []
  let building = room,
    salons: ReturnType<typeof buildSalons> | ReturnType<typeof aSuite> | undefined
  let doorway: { x: number; z: number; next?: { x: number; z: number } } | undefined
  let network: ReturnType<typeof passage> | undefined
  const off = new Set<string>(),
    opened = new Set<string>(),
    taps = new Set<string>(),
    extra = new Set<string>()
  const windows = windowViews(renderer, scene, { off, taps, extra }, s.ship, sun, fill)
  let lastGate: Room | undefined, swim: Swim | undefined, seat: Walker | undefined
  let climbing: ReturnType<typeof climb> | undefined
  let pool = false
  const stride = new Stride()
  const handheld = new Handheld()
  const state = {
    stride,
    current: undefined as Room | undefined,
    compartment: undefined as Room | undefined,
    action: undefined as Action | undefined,
    reflecting: false,
    climbing: false,
    swimming: false,
    splash: 0,
    nearby: '',
    id: '',
    night: false,
    haze: 0,
    high: true,
    adaptive: true,
    loadLevel: 0,
    exposure: 0,
    movement: 1,
    sharpness: 0.64,
    lens: 1,
    vignette: 0.26,
    shafts: true,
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
  // Keep both sides of the current doorway resident. All halls share the
  // same passage instance when returning via another stair or landing.
  function prepare(id: string, gate?: Room) {
    const inside = !outdoor.has(id) && id !== 'film'
    const fresh = new T.Group(),
      updates: Tick[] = []
    const d = hallDeck(id)
    const network = d < 0 ? undefined : passage(fresh, d, off, opened, taps, extra)
    const nextSalons = connected(id)
      ? buildSalons(fresh, updates)
      : openings[id]
        ? aSuite(fresh, updates, id)
        : undefined
    const tank = isMachinery(id) ? tankTop(fresh, updates, id, gate) : undefined
    const floor =
      tank?.current.floor ??
      network?.initial ??
      nextSalons?.rooms[id].floor ??
      (inside ? interior(fresh, place(id), updates) : weatherDeck(id))
    const compartment = tank?.current.compartment
    const area = {
      id,
      root: fresh,
      network,
      salons: nextSalons,
      floor,
      updates,
      compartment,
      tank,
    }
    if (network) {
      const people = company(fresh, updates, camera.position, () => area.floor)
      // Keep the outer lane free in front of the promenade doors. The two
      // aft patrols now share the inboard lane, so separate their turn points.
      const posts = d < 2 ? [-57, -16, -40, 51] : [-56, -16, -44, 51]
      for (const side of [-1, 1])
        for (const [i, x] of posts.entries()) {
          const type = d >= 7 ? 'worker' : i % 2 ? 'steward' : d < 5 ? 'guest' : 'lady'
          const z = side * (d < 2 ? 5.32 : 6.35)
          people(x, z, type, half, 6, network.initial.height(x, z))
          const person = fresh.children.at(-1)!
          const walk = updates.pop()!
          updates.push((t, dt) => {
            walk(t, dt)
            person.position.y = area.floor.height(person.position.x, person.position.z)
          })
        }
    }
    fresh.visible = false
    suspendHidden(fresh)
    scene.add(fresh)
    return area
  }
  type Area = ReturnType<typeof prepare>
  let active: Area, other: Area | undefined, lastSide: Frame | undefined
  let speaker: T.Object3D | undefined
  function showDeck(id: string, x: number, z: number) {
    const deck = id === 'boat' || id === 'hall0' ? 0 : id === 'promenade' || id === 'hall1' ? 1 : -1
    const side = deck < 0 || x < -69 || x > 64 ? 0 : Math.sign(z)
    s.visibleDeck(deck, side)
    for (const person of board.children) {
      if (!person.userData.role) continue
      const pos = person.position
      person.visible =
        !(state.id === 'film' && person.userData.reader) &&
        (deck < 0 || (Math.abs(pos.y - levels[deck]) < 1 && (!side || pos.z * side >= 0)))
    }
  }
  function activate(area: Area, id: string, floor: Floor) {
    building.visible = false
    active = area
    state.compartment = area.compartment
    area.floor = floor
    network = area.network
    salons = area.salons
    ticks = area.updates
    building = area.root
    building.visible = true
    room = area.tank?.current.node ?? salons?.rooms[id].node ?? building
    state.nearby = ''
    state.id = id
    state.floor = floor
    state.action = state.current = doorway = undefined
  }
  function destination({ to, gate }: Gateway) {
    if (other?.tank && isMachinery(to)) {
      const found = other.tank.focus(to, gate)
      other.compartment = found.compartment
      other.floor = found.floor
      other.id = to
    } else if (
      !other ||
      !(other.id === to || other.salons?.rooms[to] || (other.network && hallDeck(to) >= 0))
    ) {
      if (other) retire(other.root)
      other = acquire(to, gate)
    }
    const f = other.network?.floor(gate.deck) ?? other.salons?.rooms[to]?.floor ?? other.floor
    other.floor = f.well?.get(gate.deck - 1) ?? f
    return other
  }
  function entrance(sight = false) {
    if (seat || swim || climbing || (state.current && state.current !== navigationRoom)) return
    return nearGate(state.id, state.floor, state.view, lastGate, lastSide, sight)
  }
  function transit(link: Gateway) {
    const to = destination(link)
    const p = state.view
    other = active
    other.floor.threshold = undefined
    lastGate = link.gate
    lastSide = link.fromHall ? link.there : link.here
    Object.assign(p, across(link.here, link.there, p))
    to.floor.threshold = link.there
    activate(to, link.to, to.floor)
    water.sea.visible = s.ship.visible = outdoor.has(link.to)
    audio.samples?.play('door-01', 0.29)
  }
  function start(id: string, gate?: Room) {
    filmLayers(false)
    showDeck('', 0, 0)
    if (state.id && state.id !== 'orbit') windows.clear()
    stride.reset()
    handheld.reset()
    camera.clearViewOffset()
    state.keys.clear()
    lastGate = undefined
    if (id === 'suite') {
      id = hallId(2)
      gate = rooms.find((c) => c.deck === 2 && c.number === 51)!
    }
    if (seat) room.userData.piano?.(undefined, audio)
    state.current = state.action = swim = seat = undefined
    state.splash = 0
    climbing = undefined
    state.climbing = false
    state.swimming = pool = false
    const film = id === 'film',
      inside = !outdoor.has(id) && !film
    const area = acquire(id, gate)
    let floor = area.floor
    if (floor.well) floor = floor.well.get(gate?.target === 'stairs' ? gate.deck - 1 : 0)!
    lastGate = area.compartment ?? gate
    let spawn = floor.spawn
    if (area.network && gate)
      spawn = gate.area
        ? suiteView(gate)
        : {
            x: gate.x,
            z: gate.side * 6,
            yaw: gate.dir === 1 ? pi : 0,
            pitch: -0.03,
          }
    retire(building)
    if (other) retire(other.root)
    other = lastSide = undefined
    activate(area, id, floor)
    Object.assign(state.view, spawn)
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
    s.wires.rotation.set(0, 0, 0)
    s.wires.position.set(0, 0, 0)
    board.rotation.set(0, 0, 0)
    board.position.set(0, 0, 0)
    s.ship.position.y = 0
    s.ship.rotation.set(0, 0, 0)
    camera.fov = field(inside)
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
    s.animate(null)
    fx(0, false, 0)
  }
  function jump() {
    if (
      swim ||
      seat ||
      climbing ||
      state.id === 'orbit' ||
      state.id === 'film' ||
      state.paused ||
      !state.id ||
      stride.airborne ||
      state.keys.has('KeyC') ||
      stride.crawl > 0.1
    )
      return false
    if (!exposed(state.id, state.view)) return stride.leap()
    stride.reset()
    swim = new Swim(state.view, state.floor.height(state.view.x, state.view.z))
    state.swimming = true
    camera.near = 0.035
    camera.updateProjectionMatrix()
    audio.tone(170, 70, 0.19, 0.26, true)
    return true
  }
  function takeLift(deck: number) {
    const a = state.action
    if (state.id !== 'stairs' || a?.kind !== 'lift' || state.climbing) return
    const journey = room.userData.lifts as ReturnType<typeof lifts>
    climbing = journey(Number(a.target), state.floor, deck, { ...state.view }, audio)
    if (climbing) {
      state.action = undefined
      state.keys.clear()
      state.climbing = true
    }
  }
  function walkGate(link: Gateway) {
    const next = insideDoor(link.here, -0.139)
    const { side } = doorOffset(link.here, state.view)
    doorway = Math.abs(side) < 0.28 ? next : { ...insideDoor(link.here, 0.285), next }
  }
  function use() {
    const a = state.action
    if (!a) return
    const p = state.view
    if (state.id === 'cabin' && (a.kind === 'tap' || a.kind === 'berth')) {
      room.userData[a.kind] = !room.userData[a.kind]
      room.userData.refresh()
      audio.samples?.play(a.kind === 'tap' ? 'dip' : 'door-02', 0.26)
      state.action = undefined
      return
    }
    if (state.id === 'bridge' && room.userData.bridgeUse?.(a, audio)) {
      state.action = undefined
      return
    }
    switch (a.kind) {
      case 'enter': {
        const c = roomByKey.get(a.target!)!
        if (c) {
          const next = { x: c.x, z: c.z + c.dir * 0.75 }
          doorway = Math.abs(c.x - p.x) < 0.28 ? next : { x: c.x, z: c.z - c.dir * 0.49, next }
        }
        break
      }
      case 'ladder': {
        climbing = climb(state.floor, a.ladder!, { ...p })
        state.climbing = true
        audio.samples?.play('door-02', 0.126, 0, 0.892, 0.02, 0.21)
        break
      }
      case 'through': {
        const link = entrance()
        if (link && link.gate.key === a.target) walkGate(link)
        break
      }
      case 'passage': {
        const link = entrance()
        if (link && link.to === a.target) {
          walkGate(link)
        } else if (salons && openings[state.id]?.next === a.target) {
          doorway = insideDoor(openings[state.id], -0.14)
        } else if (salons && connected(a.target!)) {
          const arch = connection(state.id, a.target!, state.floor.tier)!
          doorway = {
            x: arch.sign === 1 ? arch.x || clamp(p.x, -3.64, 3.64) : Math.sign(p.x) * arch.x,
            z: arch.sign * (place(state.id).length / 2 + 0.117),
          }
        }
        break
      }
      case 'dispatch':
        room.userData.dispatch?.()
        break
      case 'fountain':
        room.userData.fountain()
        audio.samples?.play('dip', 0.23)
        break
      case 'berth': {
        const key = state.current!.key
        if (network?.extra.has(key)) network.extra.delete(key)
        else network?.extra.add(key)
        audio.samples?.play('door-02', 0.24, 0, 0.71)
        break
      }
      case 'tap': {
        const key = state.current!.key
        if (network?.taps.has(key)) network.taps.delete(key)
        else {
          network?.taps.add(key)
          audio.samples?.play('dip', 0.375, 0.1, 1.38)
        }
        break
      }
      case 'window': {
        const key = a.target!
        if (opened.has(key)) opened.delete(key)
        else opened.add(key)
        audio.samples?.play('door-02', 0.19, 0, 0.825, 0, 0.46)
        break
      }
      case 'light': {
        const key = state.current!.key
        if (off.has(key)) off.delete(key)
        else off.add(key)
        audio.tone(2617, 167, 0.21, 0.106, true)
        break
      }
      case 'jump':
        jump()
        break
      case 'return':
        if (swim) {
          Object.assign(p, swim.shore)
          swim = undefined
          state.swimming = false
          state.splash = 0
          camera.near = 0.108
          camera.updateProjectionMatrix()
        }
        break
      case 'helm':
        room.userData.angle = (room.userData.angle || 0) + pi * 0.64
        audio.tone(731, 189, 0.217, 0.73, true)
        break
      case 'furnace': {
        const open = scotchUse(room, a)
        audio.furnace(open)
        break
      }
      case 'bell':
        room.userData.order?.(p.x, p.z, p.yaw)
        audio.tone(903, 894, 0.49, 1.84)
        audio.tone(1409, 1405, 0.22, 1.29)
        break
      case 'sit':
      case 'pool':
        seat = { ...p }
        pool = a.kind === 'pool'
        if (a.seat) {
          Object.assign(p, a.seat)
          room.userData.piano?.(a.seat, audio)
          room.userData.read?.(a.seat)
          room.userData.dine?.(a.seat)
        }
        if (pool) {
          Object.assign(p, ladderView(p, true))
          audio.samples?.play('splash', 0.924)
        }
        break
      case 'rise':
        if (seat) {
          const rise = pool ? ladderView(p, false) : seat
          Object.assign(p, state.floor.clear(rise.x, rise.z) ? rise : seat)
          seat = undefined
          room.userData.piano?.(undefined, audio)
          room.userData.read?.()
          room.userData.dine?.()
          pool = false
        }
        break
    }
    state.action = undefined
  }
  function ladderView(p: { x: number; z: number }, enter: boolean) {
    const score = (i: number) => Math.hypot(p.x - bathLadders[i].x, p.z - bathLadders[i].sign * 4.572)
    const { x, sign } = bathLadders[score(0) <= score(1) ? 0 : 1]
    return {
      x,
      z: sign * (enter ? 3.69 : 5.206),
      yaw: sign > 0 === enter ? 0 : pi,
      pitch: enter ? 0 : -0.102,
    }
  }
  function field(inside: boolean) {
    return (inside ? 68 : 64) + (state.high ? 8 * state.lens : 0)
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
    if (climbing) {
      stride.reset()
      const step = climbing(p, dt)
      camera.position.set(p.x, step.height + 1.633, p.z)
      camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
      if (step.floor) {
        state.floor = step.floor
        climbing = undefined
        state.climbing = false
      }
      return true
    }
    const low = active.tank && !f.tier ? active.tank.headroom(p) : 0
    if (seat || swim) stride.reset()
    else if (stride.update(dt, k.has('KeyC'))) {
      if (outdoor.has(id)) audio.samples?.play('wood', 0.88, 0, 0.91, 0.12, 0.365)
      else audio.samples?.play('step2', 2.87, 0, 0.916)
    }
    const run = k.has('ShiftLeft') || k.has('ShiftRight')
    const speed =
      (dt * (1 - low * 1.03 * (1 - stride.crouch)) * (swim ? (run ? 4.63 : 2.24) : stride.speed(run))) /
      Math.max(1, Math.hypot(x, z))
    const a = Math.sin(p.yaw),
      b = Math.cos(p.yaw)
    const u = p.x,
      v = p.z
    let dx = (b * x - a * z) * speed,
      dz = (-a * x - b * z) * speed
    if (swim) {
      state.splash = swim.update(p, dt, state.time, dx, dz, state.night, audio)
      camera.position.set(p.x, swim.height, p.z)
      camera.rotation.set(p.pitch, p.yaw, 0.028 * Math.sin(state.time * 1.33), 'YXZ')
      return false
    }
    if (doorway) {
      if (x || z) doorway = undefined
      else {
        const distance = Math.hypot(doorway.x - p.x, doorway.z - p.z)
        const ratio = Math.min(1, (dt * 2.41) / Math.max(distance, 0.001))
        dx = (doorway.x - p.x) * ratio
        dz = (doorway.z - p.z) * ratio
      }
    }
    const link = entrance()
    f.threshold = link?.here
    if (pool) {
      p.x = clamp(p.x + dx * 0.5, -1.66, 1.66)
      p.z = clamp(p.z + dz * 0.5, -4.13, 4.13)
    } else if (!seat) {
      moveAmong(
        f,
        p,
        dx,
        dz,
        network ||
          [
            'reception',
            'dining',
            'restaurant',
            'berths',
            'steerage',
            'wireless',
            'purser',
            'mail',
            'store',
            'paris',
            'second',
            'third',
            'writing',
            'veranda',
            'library',
            'lounge',
            'smoking',
            'bridge',
            'road',
          ].includes(id)
          ? room
          : id === 'boat' || id === 'promenade'
            ? board
            : undefined,
      )
      if (link) door.constrain(link, p, u, v, f)
      if (f.well) state.floor = crossWell(f, p)
    }
    if (network) {
      const d = hallDeck(id)
      const next = crossing(p.x, p.z, d)
      if (next !== d) {
        state.id = hallId(next)
        state.floor = network.floor(next)
      }
    }
    const distance = Math.hypot(p.x - u, p.z - v)
    const walking = distance > 0.0001
    handheld.update(
      dt,
      state.time,
      !pool && !seat && !stride.airborne ? distance : 0,
      x,
      stride.crouch,
      pool || seat ? 0 : state.movement,
    )
    if (doorway && dt > 0) {
      if (Math.hypot(doorway.x - p.x, doorway.z - p.z) < 0.001) doorway = doorway.next
      else if (!walking) doorway = undefined
    }
    if (link) {
      const { depth, side } = doorOffset(link.here, p)
      if (depth <= 0 && Math.abs(side) < 0.282 && depth < doorOffset(link.here, { x: u, z: v }).depth)
        transit(link)
    }
    if (active.tank && state.id === id) {
      const target = active.tank.cross(state.floor, p)
      if (target) {
        lastGate = target.plan.gate
        lastSide = undefined
        active.id = target.id
        active.compartment = target.compartment
        activate(active, target.id, target.floor)
      }
    }
    if (salons && !seat && state.id === id) {
      const crossing = salons.cross(id, state.floor, p)
      if (crossing) {
        state.id = crossing.id
        state.floor = crossing.floor
        room = crossing.node
        state.action = undefined
        doorway = undefined
      }
    }
    camera.position.set(
      p.x,
      state.floor.height(p.x, p.z) +
        (pool
          ? 0.106 + 0.035 * Math.sin(state.time * 2.61)
          : seat
            ? 1.162
            : stride.eye(!state.floor.tier ? (active.tank?.headroom(p) ?? 0) : 0)) +
        handheld.height +
        (pool && walking ? 0.014 * state.movement * Math.sin(state.time * 13.07) : 0),
      p.z,
    )
    camera.rotation.set(
      p.pitch + handheld.pitch,
      p.yaw + handheld.yaw,
      pool && walking ? 0.022 * state.movement * Math.sin(state.time * 6.535) : handheld.roll,
      'YXZ',
    )
    if (id === 'gym') room.userData.gymRide?.(seat ? state.view : undefined, camera, audio)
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
    s.animate(t, frame, board)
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
  function arrival(t: number, reducedMotion = false) {
    renderer.toneMappingExposure = 1.08
    if (state.id !== 'orbit') start('orbit')
    approachAtSea(camera, reducedMotion ? 0 : t)
    for (const tick of shipTicks) tick(t, 0.0333)
    fx(t, false, 0)
    waves(t, false)
    water.update(t, true, 0, null, true)
    water.sea.material.uniforms.wake.value = 1
    ports.emissive.setRGB(5.1, 2.07, 0.47)
    illuminateWindows(1.3, true)
    dayglass.uniforms.night.value = 1
    dayglass.uniforms.t.value = t
    fill.color.setHex(0xb4d0fc)
    fill.groundColor.setHex(0x4e5371)
    fill.intensity = 0.754
    scene.environmentIntensity = 0.113
    sun.castShadow = false
    sun.color.setHex(0xffc389)
    sun.intensity = 1.517
    sun.target.position.set(0, 12, 0)
    sun.position.set(-79, 28, 23)
    door.hide()
    if (state.high) grade(scene, camera, true)
    else simple(scene, camera)
  }
  let last = performance.now()
  function render(now: number, preview = false) {
    const dt = preview ? 0 : clamp((now - last) * 0.001, 0, 0.166)
    last = now
    let { id, paused } = state
    if (!id || document.hidden || (paused && !preview)) {
      audio.update(id, state.time, false, true)
      return
    }
    const film = id === 'film',
      night = state.night || film
    if (!preview) state.loadLevel = budget.update(now, state.high && state.adaptive && id !== 'orbit')
    state.time += dt
    if (film) state.filmTime += dt
    const t = film ? state.filmTime : state.time
    if (film && t >= duration) {
      onEnd()
      return
    }
    const frame = film ? direct(t) : null
    dayglass.uniforms.night.value = +night
    const walking = film ? false : move(dt)
    id = state.id
    const inside = !film && !outdoor.has(id),
      mist = film || inside ? 0 : state.haze
    if (!film && id !== 'orbit' && !swim) {
      const fov = field(inside)
      const near = inside ? 0.044 : 0.108
      if (camera.fov !== fov || camera.near !== near) {
        camera.fov = preview ? fov : camera.fov + clamp(fov - camera.fov, -dt * 6, dt * 6)
        camera.near = near
        camera.updateProjectionMatrix()
      }
    }
    if (!inside && board.visible) for (const tick of shipTicks) tick(t, dt)
    if (film) filmLayers(state.adaptive || !state.high, Math.abs(camera.position.z) > 80)
    showDeck(swim ? '' : id, state.view.x, state.view.z)
    for (const tick of ticks) tick(t, dt)
    state.nearby = ''
    if (!film && id !== 'orbit') {
      let best = Infinity
      let next: T.Object3D | undefined
      const hidden = !!(network && localRoom(hallDeck(state.id), state.view))
      for (const person of (inside ? room : board).children) {
        const role = person.userData.role
        if (!role || !person.visible) continue
        const pos = person.position
        const dx = pos.x - camera.position.x,
          dz = pos.z - camera.position.z
        const dy = pos.y + 1.641 * person.scale.y - camera.position.y
        person.userData.watch(dx, hidden ? 10 : dy, dz, dt)
        if (hidden) continue
        const score = speakerScore(
          state.view,
          dx,
          dy - (person.userData.reader ? 0.43 : 0),
          dz,
          state.floor.blocks,
          person === speaker,
        )
        if (score < best) {
          best = score
          next = person
          state.nearby = person.userData.reader ? 'reader' : role
        }
      }
      speaker = next
    }
    if (!film && id !== 'orbit') {
      const p = state.view
      const context = network?.update(hallDeck(state.id), p, dt)
      if (context?.current !== state.current && !(context?.current?.area && state.current?.area))
        audio.samples?.play(context?.current ? 'door-01' : 'door-02', 0.46)
      state.current = context?.current
      let a: Action | undefined =
        (id === 'dining'
          ? menuAt(p)
          : id === 'writing'
            ? letterAt(p)
            : id === 'bath'
              ? bathAction(p, !!room.userData.tap)
              : undefined) ??
        (state.floor.well ? (liftAt(p, state.floor.tier) as Action | undefined) : undefined) ??
        ladderAt(state.floor, p) ??
        (id === 'boilers' && !state.floor.tier ? scotchAction(p, room) : undefined) ??
        (!state.floor.tier || state.floor.well
          ? approach(state.id, p, state.current, context?.front, off, lastGate?.key ?? '', state.floor.tier)
          : undefined)
      if (id === 'bridge' && room.userData.bridgeAction && (!a || a.kind === 'helm' || a.kind === 'bell'))
        a = room.userData.bridgeAction(p)
      if (network && state.current && ['class1', 'officers'].includes(state.current.kind)) {
        const c = state.current
        const depth = (p.z - c.z) * c.dir
        const facing = Math.sin(p.yaw) * c.dir * roomSide(c)
        const features = fittings(c)
        const open = network.extra.has(c.key)
        if (depth < 1.58 && facing > 0.45)
          a = {
            kind: 'tap',
            label: 'Wasserhahn ' + (network.taps.has(c.key) ? 'zudrehen' : 'aufdrehen'),
          }
        else if (depth > 1.35 && features.pullman && facing > 0.42)
          a = {
            kind: 'berth',
            label: 'Oberkoje ' + (open ? 'einklappen' : 'ausklappen'),
          }
        else if (depth > 1.62 && features.sofa && facing < -0.45)
          a = {
            kind: 'berth',
            label: open ? 'Sofa zurückbauen' : 'Schlafsofa vorbereiten',
          }
      }
      if (state.id === 'cabin') {
        const depth = place('cabin').length / 2 - p.z
        if (depth < 1.56 && Math.sin(p.yaw) > 0.45)
          a = {
            kind: 'tap',
            label: 'Wasserhahn ' + (room.userData.tap ? 'zudrehen' : 'aufdrehen'),
          }
        if (depth > 1.62 && Math.sin(p.yaw) < -0.45)
          a = {
            kind: 'berth',
            label: room.userData.berth ? 'Sofa zurückbauen' : 'Schlafsofa vorbereiten',
          }
      }
      if (state.current?.area === 'gallery') {
        const id = windowAt(p)
        if (id)
          a = {
            kind: 'window',
            target: id,
            label: 'Fenster ' + (opened.has(id) ? 'schließen' : 'öffnen'),
          }
      }
      if (network && state.current?.area === 'bath' && p.x < 13.52 && Math.sin(p.yaw) > 0.48) {
        a = {
          kind: 'tap',
          label: 'Wasserhahn ' + (network.taps.has(state.current.key) ? 'zudrehen' : 'aufdrehen'),
        }
      }
      if (
        network &&
        state.current &&
        (state.current.kind === 'wash' || state.current.title === 'Privatbad des Kapitäns')
      ) {
        const c = state.current
        const sink = c.kind === 'wash' ? 1.44 : 2.85
        if (Math.abs((p.z - c.z) * c.dir - sink) < 0.91 && Math.sin(p.yaw) * c.dir > 0.467)
          a = {
            kind: 'tap',
            label: 'Wasserhahn ' + (network.taps.has(c.key) ? 'zudrehen' : 'aufdrehen'),
          }
      }
      if ((!a || (a.kind === 'light' && p.pitch < -0.26)) && !seat && !swim) {
        const chair = state.floor.seatAt(p)
        if (chair)
          a = {
            kind: 'sit',
            label: room.userData.gymLabel?.(chair) ?? 'Platz nehmen',
            seat: chair,
          }
      }
      if (swim) {
        state.nearby = ''
        a = swim.impact < 0 ? undefined : { kind: 'return', label: 'Zurück an Bord' }
      } else if (seat) {
        state.nearby = ''
        a = {
          kind: 'rise',
          label: pool ? 'Aus dem Becken steigen' : 'Aufstehen',
        }
      } else if (state.nearby && (!a || ['sit', 'jump'].includes(a.kind))) a = undefined
      if (climbing) {
        state.nearby = ''
        a = undefined
      }
      state.action = a
      if (doorway || stride.airborne) state.action = undefined
      if (a?.near && a.kind === 'ladder' && (state.keys.has('KeyW') || state.keys.has('ArrowUp'))) {
        use()
        return
      }
    }
    waves(t, film)
    if (!inside) fx(t, film, frame?.ice ?? 0)
    water.sea.material.uniforms.wake.value = film ? 1 - fadeAt(15, 23, t) : 1
    water.update(t, night, mist, frame)
    illuminateWindows(night ? (frame?.power ?? 1) : 0)
    ports.emissive.setRGB(2.85, 1.116, 0.177).multiplyScalar(night ? (frame?.power ?? 1) : 0.018)
    dayglass.uniforms.t.value = t
    dayglass.uniforms.haze.value = state.haze / 2
    dayglass.uniforms.heightOffset.value = network ? 0 : connected(id) ? levels[6] : levels[place(id).deck]
    const tour = !film && id !== 'orbit'
    const interiorLight = inside && state.high && !network && !active.tank
    fill.color.set(inside ? (interiorLight || network ? 0xb8d5ff : 0xffedcf) : night ? 0x99bbee : 0x9dc2ef)
    fill.groundColor.set(inside ? 0x97705a : night ? 0x374967 : 0x978982)
    fill.intensity = network
      ? state.high
        ? night
          ? 0.23
          : 0.37
        : 0.84
      : inside
        ? interiorLight
          ? 0.41
          : 0.84
        : night
          ? 0.52
          : tour
            ? 0.68
            : 0.93
    scene.environmentIntensity = inside
      ? state.high
        ? network
          ? night
            ? 0.079
            : 0.132
          : 0.136
        : 0.36
      : night
        ? 0.083
        : tour
          ? 0.165
          : 0.28
    if (active.tank) {
      fill.color.set(0xe2efff)
      fill.groundColor.set(0x885437)
      fill.intensity = id === 'boilers' ? 0.536 : 0.763
      scene.environmentIntensity = id === 'boilers' ? 0.232 : 0.315
    }
    deckSun(sun, camera.position, night, mist, !inside && tour && state.high)
    if (inside) sun.intensity = 0
    const roomRadius =
      !night && state.high && network
        ? passageSun(sun, hallDeck(id), state.view, network.furnished, state.haze)
        : interiorLight && !night
          ? windowSun(id, room, sun, state.haze)
          : 0
    const radius = roomRadius || 32
    const shaftLight = !!roomRadius
    renderer.toneMappingExposure = tour
      ? 1.08 *
        2 ** state.exposure *
        (network && state.high ? 0.88 : interiorLight ? (shaftLight ? 0.68 : 0.86) : 1)
      : 1.08
    shadowSpan(sun, radius)
    dayglass.uniforms.solar.value.subVectors(sun.position, sun.target.position).normalize()
    active.floor = state.floor
    door.hide()
    windows.hide()
    const eyeHeight = camera.position.y - state.floor.height(state.view.x, state.view.z)
    active.tank?.present(camera, dt)
    if (salons?.present(id, camera, dt)) audio.samples?.play('door-01', 0.21)
    if (inside) sun.shadow.autoUpdate = true
    state.reflecting =
      inside &&
      reflect(
        room,
        camera,
        camera.rotation.y,
        state.view.pitch,
        t,
        state.high,
        walking && !stride.airborne,
        !!seat,
        stride.crouch,
      )
    if (id === 'pool') room.userData.poolMotion?.(pool ? state.view : undefined, state.view)
    if (id === 'smoking') hearthSound(audio, state.view)
    if (!film) {
      const link = entrance(true)
      if (
        link &&
        door.aperture(link, state.view, dt) &&
        door.visible(link, room, state.floor.height(link.here.x, link.here.z), camera)
      ) {
        const next = destination(link)
        const { to, there } = link
        const mapped = across(link.here, there, state.view)
        next.network?.update(
          link.gate.deck,
          { ...mapped, ...insideDoor(there, 0.59) },
          dt,
          door.closedPorthole(link),
        )
        const h = next.floor.height(there.x, there.z)
        const node = next.tank?.current.node ?? next.salons?.rooms[to]?.node ?? next.root
        const remote = door.camera
        remote.copy(camera, false)
        remote.position.set(mapped.x, h + eyeHeight, mapped.z)
        remote.rotation.set(mapped.pitch + handheld.pitch, mapped.yaw + handheld.yaw, handheld.roll, 'YXZ')
        const sea = outdoor.has(to)
        const oldHeight = dayglass.uniforms.heightOffset.value,
          oldFill = fill.intensity
        const restoreSun = saveSun(sun)
        const oldEnv = scene.environmentIntensity
        const sky = fill.color.getHex(),
          ground = fill.groundColor.getHex()
        try {
          building.visible = false
          next.root.visible = true
          dayglass.uniforms.heightOffset.value = next.network
            ? 0
            : connected(to)
              ? levels[6]
              : levels[place(to).deck]
          water.sea.visible = s.ship.visible = sea
          fill.intensity = next.network ? 1.12 : sea ? (night ? 0.52 : 0.93) : 0.84
          if (sea || !inside || shaftLight) {
            fill.color.set(sea ? (night ? 0x99bbee : 0x9dc2ef) : 0xffedcf)
            fill.groundColor.set(sea ? (night ? 0x374967 : 0x978982) : 0x97705a)
            scene.environmentIntensity = sea ? (night ? 0.083 : 0.165) : 0.21
            sun.intensity = 0
            sun.castShadow = false
            if (sea) {
              deckSun(sun, remote.position, night, state.haze, state.high)
              shadowSpan(sun, 32)
              fill.intensity = night ? 0.52 : 0.68
            } else if (next.network && state.high) {
              fill.color.set(0xb8d5ff)
              fill.intensity = night ? 0.23 : 0.37
              scene.environmentIntensity = night ? 0.079 : 0.132
              if (!night)
                shadowSpan(
                  sun,
                  passageSun(sun, link.gate.deck, mapped, next.network.furnished, state.haze) || 32,
                )
            } else if (state.high && !night && !next.network && !next.tank) {
              // The view through an open door needs the same daylight and
              // the same shader variants as the room beyond the threshold.
              shadowSpan(sun, windowSun(to, node, sun, state.haze) || 32)
            }
            water.update(t, night, sea ? state.haze : 0)
            if (sea) for (const tick of shipTicks) tick(t, dt)
          }
          for (const tick of next.updates) tick(t, dt)
          next.tank?.present(remote, 0)
          next.salons?.present(to, remote, 0)
          const undo = doorShadow(link.gate.key, t, door.moving())
          try {
            door.paint(link, room, state.floor.height(link.here.x, link.here.z), node, h, t, night)
          } finally {
            undo()
          }
        } finally {
          water.sea.visible = s.ship.visible = !inside
          if (sea || !inside || shaftLight) {
            water.update(t, night, mist)
            fill.color.setHex(sky)
            fill.groundColor.setHex(ground)
            scene.environmentIntensity = oldEnv
            restoreSun()
          }
          fill.intensity = oldFill
          dayglass.uniforms.heightOffset.value = oldHeight
          next.root.visible = false
          building.visible = true
        }
      }
    }
    windows.draw(id, camera, t, dt, state.high, network?.furnished, () => {
      for (const tick of shipTicks) tick(t, dt)
    })
    // At high refresh rates two successive frames can share a sun map.
    // Keep full resolution, redraw on any swing and on every 60 Hz frame.
    refreshDeckShadow(id, t, !inside && tour && !door.moving(), state.loadLevel ? 0.031 : 0.011)
    if (state.high) grade(scene, camera, night, tour ? state : undefined, sun, shaftLight, state.loadLevel)
    else simple(scene, camera)
    if (preview) return
    audio.update(id, t, walking && !pool && !stride.airborne, false, {
      ...state.view,
      wet: !!swim,
      submerged: state.splash,
      running: stride.crouch < 0.3 && (state.keys.has('ShiftLeft') || state.keys.has('ShiftRight')),
      crawl: stride.crouch > 0.5,
      tap: !!(
        room.userData.tap ||
        room.userData.showering ||
        (state.current && network?.taps.has(state.current.key))
      ),
      cabin: !!state.current,
      gallery: state.current?.area === 'gallery',
      fire: room.userData.fireboxes?.selected,
      listenerY: camera.position.y,
      section: active.tank?.current.plan.n,
      breeze: Math.max(network?.breeze ?? 0, door.draught(id)),
      pool,
    })
  }
  // Keep the upper passage (also shared by all its outdoor entrances) ready.
  // The first request for the carved wall material, the ship and its glass
  // shaders otherwise happens during the first door swing.
  report?.(75, 'Gänge und Türen')
  if (report) await new Promise(requestAnimationFrame)
  const halls = prepare(hallId(1))
  const upper = halls.network!
  // The stair, reception, dining hall and baths are a single connected model.
  // Keep one copy behind all of their entrances, including the return journey.
  const publicRooms = prepare('stairs')
  const bridge = prepare('bridge')
  function acquire(id: string, gate?: Room) {
    if (id === 'bridge') {
      bridge.floor.threshold = undefined
      return bridge
    }
    if (connected(id)) {
      publicRooms.id = id
      publicRooms.floor = publicRooms.salons!.rooms[id].floor
      publicRooms.floor.threshold = undefined
      return publicRooms
    }
    const d = hallDeck(id)
    if (d !== 0 && d !== 1) return prepare(id, gate)
    halls.id = id
    halls.floor = upper.floor(d)
    halls.floor.threshold = undefined
    return halls
  }
  function retire(node: T.Group) {
    if (node === halls.root || node === publicRooms.root || node === bridge.root) node.visible = false
    else release(node)
  }
  // Real first draws complement asynchronous compilation on drivers that
  // defer pipeline creation. Only use offscreen targets during the load.
  async function preparePassages() {
    const stage = async (progress: number, name: string) => {
      if (!report) return
      report(progress, name)
      await new Promise(requestAnimationFrame)
    }
    const scratch = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType })
    const previous = renderer.getRenderTarget()
    const restore = saveSun(sun)
    const vessel = s.ship.visible
    const ocean = water.sea.visible
    const eye = camera.clone()
    const originalEye = camera.position.clone()
    eye.aspect = 2.65
    eye.fov = 94
    eye.updateProjectionMatrix()
    try {
      renderer.setRenderTarget(scratch)
      const opening = weatherDeck('boat').spawn
      upper.floor(0)
      upper.update(0, { ...opening, z: 6 }, 0)
      const submit = (root: T.Object3D, low = true) => {
        // Both character detail levels need the light configuration of
        // each side of the door. The far group is hidden until its first
        // animation tick, so a visible-only traversal misses its shaders.
        const batch = new T.Group()
        const seen = new Set<string>()
        root.traverse((node) => {
          if (!(node instanceof T.Mesh) || Array.isArray(node.material)) return
          const key =
            node.material.uuid +
            node.type +
            (node instanceof T.InstancedMesh ? 'I' : '') +
            (node.geometry.attributes.color ? 'C' + node.geometry.attributes.color.itemSize : '') +
            (node.geometry.morphAttributes.position?.length ?? 0)
          if (seen.has(key)) return
          seen.add(key)
          batch.children.push(node)
        })
        const oldShadow = renderer.shadowMap.enabled
        try {
          void renderer.compileAsync(batch, camera, scene)
          if (!low) return
          // The low setting drops the directional shadow, while the same
          // cabin spotlight is still present in the scene's light list.
          sun.castShadow = false
          renderer.shadowMap.enabled = false
          void renderer.compileAsync(batch, camera, scene)
        } finally {
          sun.castShadow = true
          renderer.shadowMap.enabled = oldShadow
        }
      }
      sun.castShadow = true
      await stage(78, 'Decks und Takelage')
      submit(s.ship)
      door.prime(eye)
      await stage(80, 'Fenster und Treppenabsätze')
      windows.primePassage(0)
      windows.primePassage(1)
      // Drivers may defer native pipeline creation until a real draw. A
      // small render at eye height also uploads the deck and the close crew.
      await stage(83, 'Ausblick vom Bootsdeck')
      for (const x of [57, 52, 43, 33]) {
        eye.position.set(x, B + 1.61, 8.91)
        eye.lookAt(x - 16, B + 1.25, 9)
        deckSun(sun, eye.position, false, 0, true)
        // Company selects detail from the tour eye, independently of
        // which portal camera is currently rendering.
        camera.position.copy(eye.position)
        for (const tick of shipTicks) tick(0, 0)
        windows.draw('boat', eye, 0, 0, true, undefined, () => {})
        renderer.render(scene, eye)
      }
      windows.hide()
      await stage(85, 'Licht in den Gängen')
      water.sea.visible = s.ship.visible = false
      halls.root.visible = true
      submit(halls.root)
      door.prime(camera)
      // compileAsync cannot upload the first corridor's vertex buffers or
      // prime shadow depth programs. Draw it into the tiny scratch target with
      // exactly the lights active in a door view, before boarding.
      eye.position.set(58, levels[0] + 1.61, 6)
      eye.lookAt(46, levels[0] + 1.1, 5.32)
      camera.position.copy(eye.position)
      for (const tick of halls.updates) tick(0, 0)
      shadowSpan(sun, passageSun(sun, 0, eye.position, undefined, 0))
      const reset = doorShadow('prepare', 0)
      try {
        grade.preparePassage(scene, eye, sun)
        renderer.setRenderTarget(scratch)
        // As a deck door starts to swing the landing and its lower flight
        // become visible together. Upload their instanced buffers now,
        // including the shadow pass looking in from the transverse passage.
        const { hall } = gateFrames(returnGate)
        const entry = { ...insideDoor(hall, 0.59), yaw: 0, pitch: 0 }
        upper.update(0, entry, 0)
        eye.position.set(entry.x, B + 1.61, entry.z)
        eye.lookAt(entry.x, B, 4)
        shadowSpan(sun, passageSun(sun, 0, eye.position, undefined, 0))
        sun.shadow.needsUpdate = true
        renderer.render(scene, eye)
        await stage(87, 'Kabineneinrichtung und Spiegel')
        // Cabin materials and mirrors are installed on demand. Start with
        // the actual joinery, then restore the doors to their closed state.
        for (const { goal: c, id } of watchStops) {
          if (id !== 'hall0') continue
          const view = { x: c.x, z: c.z + c.dir * 0.81, yaw: c.dir > 0 ? pi : 0, pitch: 0 }
          upper.update(0, view, 0)
          eye.position.set(c.x, B + 1.61, view.z)
          eye.lookAt(c.x, B + 1.2, c.z + c.dir * 2)
          reflect(halls.root, eye, view.yaw, 0, 0, true, false, false)
          if (c === watchStops[1].goal) {
            // This is the first interior view of a sunlit deck. It needs
            // the portal shader, the crew and the exterior shadow pass.
            windows.draw('hall0', eye, 0, 0, true, c, () => {
              for (const tick of shipTicks) tick(0, 0)
            })
          }
          renderer.render(scene, eye)
          windows.hide()
        }
        upper.update(0, { ...opening, z: 6 }, 0.6)
      } finally {
        reset()
      }
      // Looking back from the wheel brings all the officers and the rear
      // fittings into view together. Compile the whole rig, including
      // off-camera faces, with precisely this room's active lights.
      halls.root.visible = false
      await stage(89, 'Kommandobrücke und Ruderhaus')
      bridge.root.visible = true
      submit(bridge.root, false)
      door.prime(eye, 'salon')
      eye.position.set(0, 1.61, -1.6)
      eye.lookAt(0, 1.24, 1.8)
      for (const tick of bridge.updates) tick(0, 0)
      renderer.render(scene, eye)
      // Warm both shadow directions at a threshold. Three renders depth
      // before replacing the preceding camera's light list. A single draw
      // of each area therefore misses variants needed on the way back.
      const facing = new T.PerspectiveCamera(84, 2.4, 0.044, 140)
      facing.position.set(navigationRoom.x, B + 1.61, navigationRoom.z + 1.5)
      facing.rotation.y = -half
      const passageView = (area: Area) => {
        area.root.visible = false
        halls.root.visible = true
        shadowSpan(sun, passageSun(sun, 0, facing.position, undefined, 0))
        renderer.render(scene, facing)
        halls.root.visible = false
        area.root.visible = true
      }
      passageView(bridge)
      shadowSpan(sun, windowSun('bridge', bridge.root, sun, 0))
      eye.position.set(3.56, 1.61, place('bridge').length / 2 + 2.52)
      eye.lookAt(0, 1.2, 0)
      renderer.render(scene, eye)
      bridge.root.visible = false
      await stage(91, 'Große Freitreppe')
      publicRooms.root.visible = true
      eye.position.set(0, wellY(0) + 1.61, place('stairs').length / 2 - 0.23)
      publicRooms.salons!.present('stairs', eye, 0)
      const stairs = publicRooms.salons!.rooms.stairs.node
      submit(stairs, false)
      door.prime(eye, 'salon')
      shadowSpan(sun, windowSun('stairs', stairs, sun, 0))
      eye.lookAt(stairs.position.x, eye.position.y - 0.67, stairs.position.z)
      camera.position.copy(eye.position)
      for (const tick of publicRooms.updates) tick(0, 0)
      renderer.render(scene, eye)
      passageView(publicRooms)
      shadowSpan(sun, windowSun('stairs', stairs, sun, 0))
      renderer.render(scene, eye)
      // The D- and F-deck rooms share this root. Prepare their light and
      // depth variants too, including the people beyond the next landing.
      await stage(93, 'Empfang und Bäder')
      for (const d of [4, 6]) {
        eye.position.set(0, wellY(d) + 1.61, place('stairs').length / 2 - 1)
        publicRooms.salons!.present('stairs', eye, 0)
        eye.rotation.set(0, pi, 0)
        camera.position.copy(eye.position)
        for (const tick of publicRooms.updates) tick(0, 0)
        renderer.render(scene, eye)
      }
      eye.position.set(0, wellY(0) + 1.61, 5.83)
      publicRooms.salons!.present('stairs', eye, 0)
      eye.rotation.set(-0.35, 0, 0)
      renderer.render(scene, eye)
    } finally {
      camera.position.copy(originalEye)
      water.sea.visible = ocean
      s.ship.visible = vessel
      halls.root.visible = false
      bridge.root.visible = publicRooms.root.visible = false
      renderer.setRenderTarget(previous)
      restore()
      scratch.dispose()
    }
  }
  await preparePassages()
  last = performance.now()
  return {
    state,
    start,
    resize,
    render,
    arrival,
    renderer,
    use,
    jump,
    takeLift,
    morse: (message: string) => room.userData.morse?.(message),
  }
}
