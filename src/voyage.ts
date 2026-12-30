import { byDesk, deskLabel } from './keepsakes.ts'
import { windowViews } from './throughGlass.ts'
import { returnGate, watchStops } from './watch.ts'
import { navigationRoom } from './wheelhousePlan.ts'
import { illuminateWindows } from './deckWindows.ts'
import { boardedDusk } from './waterView.ts'
import * as T from 'three'
import { carveAhead } from './boiserie.ts'
import { airy, drawAhead, floorLight } from './ceilings.ts'
import { freezeAhead } from './iceberg.ts'
import { modelAhead } from './torch.ts'
import { unpackSky } from './unpackSky.ts'
import { onPhone, skyPicture, watchDownload } from './assets.ts'
import { likenesses } from './likeness.ts'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { climb, ladderAt } from './catwalk.ts'
import { Lookout, aloft, nest } from './crowsNest.ts'
import { band } from './band.ts'
import { PhotoCamera } from './photo.ts'
import { deckOnStairs } from './landings.ts'
import { splash } from './spray.ts'
import { aside } from './aside.ts'
import { atmosphere, effects } from './atlantic.ts'
import {
  deckSun,
  shadowSpan,
  saveSun,
  stablePCF,
  cabinLamps,
  auxiliaryShadow,
  deckShadow,
  daylight,
} from './stableShadow.ts'
import { FrameBudget } from './frameBudget.ts'
import { filmDetail } from './filmDetail.ts'
import { passageSun, windowSun } from './daylight.ts'
import { group, half, clamp, dayglass, ports, release, materials, refineMaterials, pi, type Tick } from './craft.ts'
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
import { filmFrame, fadeAt, duration, shots } from './sequence.ts'
import { filmLight, lamps } from './filmLight.ts'
import { deckHeight } from './plates.ts'
import { deckLamps } from './deckLamps.ts'
import { programsReady, submitOnly, submitPicture } from './shaderQueue.ts'
import { Floor } from './walk.ts'
import { lookingGlass } from './glass.ts'
import { squeeze } from './squeeze.ts'
import { roomShade } from './roomShade.ts'
import { foresee } from './foresight.ts'
import { evenLamps } from './evenLamps.ts'
import { doorkeeper } from './doorkeeper.ts'
import { optics, simpleOutput } from './lens.ts'
import { seatDetail } from './diners.ts'
import { pixelRatio } from './sharpness.ts'
import { sceneRatio } from './renderLimits.ts'
import { universalSurfaces } from './surfaces.ts'
import { thinOut } from './thinning.ts'
import { lightProbes } from './probes.ts'
import { shipHalves } from './temporal.ts'
import { audio } from './shipAudio.ts'

import { fittings } from './lodging.ts'
import { roomSide } from './fitout.ts'
import { localRoom, passage, crossing, type Walker } from './passages.ts'
import { windowAt } from './sashes.ts'
import { suiteView } from './parlours.ts'
import { tankTop } from './tank.ts'
import { stillLife } from './stillLife.ts'
import { programOrder } from './programOrder.ts'
import { lampList } from './lampList.ts'
import { isMachinery } from './stokeholds.ts'
import { scotchAction, scotchUse } from './scotch.ts'
import { rooms, hallDeck, hallId, roomByKey, type Room } from './manifest.ts'
import { approach, exposed, type Action } from './pilot.ts'
import { children } from './cast.ts'
import { animalAt, cat, dog, type Animal } from './animals.ts'
import { promenaders } from './promenaders.ts'
import { spinningTop } from './spinningTop.ts'
import { Stride } from './stride.ts'
import { Handheld } from './handheld.ts'
import { Swim } from './swim.ts'
import { approachAtSea } from './arrival.ts'
import { speakerScore } from './attention.ts'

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
// Indoor starts need neither the hull nor the passengers on the open decks.
// Build both together when a deck, its windows or the film first needs them.
function buildExterior(
  scene: T.Scene,
  air: T.Group,
  ship: T.Group,
  board: T.Group,
  shipTicks: Tick[],
  camera: T.PerspectiveCamera,
) {
  const fx = effects(air)
  fx(0, false, 0)
  const s = makeVessel(scene, ship)
  const phone = onPhone()
  ship.add(board)
  const who = company(board, shipTicks, camera.position, 'weather', 'clean')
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
    for (let i = 0; i < 6; i++) who(-46 + i * 20, a * 11.85, i % 2 ? 'guest' : 'lady', half, 6, 15.35)
    who(5.18, a * 12.99, 'lady', a > 0 ? -1.91 : -0.99, 0, B)
    who(4.57, a * 11.92, 'guest', 1.03, 0, B)
    who(21, a * 12.86, 'officer', a > 0 ? 0.453 : pi - 0.53, 0, B)
    who(-16, a * 11.97, 'steward', half, 7, B)
  }
  for (const [x, z, role, yaw, stance, child] of promenaders)
    if (!phone || child !== undefined)
      who(x, z, role, yaw, 0, 15.35, stance, child === undefined ? undefined : children[child])
  // Steerage passengers on the poop, and hands about the forecastle.
  const steerage = company(board, shipTicks, camera.position, weatherDeck('stern'), 'plain'),
    hands = company(board, shipTicks, camera.position, weatherDeck('fore'), 'clean')
  for (const [x, z, role, yaw, walk, stance, height] of [
    [-116.4, 2.3, 'worker', -2.3, 0],
    [-117.3, 1.5, 'lady', 0.7, 0],
    [-114.9, -7.9, 'guest', 0.25, 0],
    [-122.4, -3.1, 'worker', half, 3],
    [-109.6, -2.2, 'lady', half, 2.6],
    // At the rail, looking back at the wake or talking with the wind behind them.
    [-129.1, 1.6, 'guest', -half, 0, 'behind'],
    [-128.6, 2.7, 'lady', -1.1, 0, 'folded'],
    [-111.8, 9.3, 'guest', 0.15, 0, 'crossed'],
    [-110.7, 9.35, 'worker', -0.5, 0, 'behind'],
    [-118.9, -8.1, 'lady', pi - 0.2, 0, 'bundle'],
    [-119.9, -7.6, 'lady', 1.9, 0, 'folded'],
    [-105.9, 1.2, 'guest', -1.4, 0, 'paper'],
    [106.6, -2.9, 'officer', -0.9, 0],
    [105.7, -3.7, 'worker', 2.3, 0],
    [116.4, 4.6, 'worker', half, 2],
    // The lookout in the crow's nest.
    [nest.x + 0.08, -0.66, 'worker', half, 0, 'folded', nest.y],
  ] as const) {
    const add = x < 0 ? steerage : hands
    add(x, z, role, yaw, walk, height ?? deckHeight(x, z), stance)
    const person = board.children.at(-1)!
    if (walk)
      shipTicks.push(() => void (person.position.y = deckHeight(person.position.x, person.position.z)))
  }
  deckReaders(board, shipTicks, camera.position)
  // An Airedale taking the air with its owner on the port promenade.
  const airedale = dog(board, shipTicks, camera.position)
  airedale.object.position.set(6.95, 15.35, -12.98)
  airedale.object.rotation.y = 0.55
  const top = spinningTop(board, shipTicks, camera.position)
  top.object.position.set(4.42, 15.35, 12.98)
  const filmLayers = filmDetail(s.ship, board, camera, s.still)
  suspendHidden(s.ship)
  for (const person of board.children) suspendHidden(person)
  const halves = shipHalves([s.fore, s.aft])
  const launched = [...s.boats, ...s.collapsibles].map((b) => b.g)
  return { ...s, fx, filmLayers, airedale, top, halves, launched }
}

export async function init(
  canvas: HTMLCanvasElement,
  onEnd: () => void,
  report?: (value: number, stage: string, detail?: string) => void,
  initialQuality = () => true,
  onTitle?: () => void,
  // Set as soon as the visitor asks for the film. It shows no rooms, so it does
  // not wait for them. They follow when somebody wants to walk.
  haste: { film: boolean; recovering?: boolean; lazyRooms?: boolean; compact?: boolean; dining?: boolean } = { film: false },
) {
  const mb = (bytes: number) => (bytes / 1e6).toFixed(1).replace('.', ',')
  watchDownload((share, bytes, total) =>
    report?.(2 + share * 38, 'Bilder und Himmel', mb(bytes) + ' von ' + mb(total) + ' MB'),
  )
  // Cabin windows need the sea normals before the first room. Queue them
  // ahead of the slower ceiling and statue work on the same worker.
  const ripples = aside<{ data: Uint8Array<ArrayBuffer> }>('ripples')
  const compact = haste.compact || onPhone()
  const wood = carveAhead(compact),
    bronze = modelAhead()
  const required = Promise.all([skyPicture(compact ? 'mobile' : 'small'), materials(compact)])
  // Start the shared textures before measuring the GPU. Only the head
  // geometry and later stages depend on the selected quality.
  const high = initialQuality()
  // The compact cast already has textured portraits. Skip the optional
  // sculpted heads on the light preset, keeping desktop input independent.
  const fast = compact && !high
  // Defer unseen rooms even if a laptop user selected full textures.
  const lazyRooms = fast || haste.lazyRooms
  // Only the two dining rooms use the ornate ceiling. Keep it off the
  // initial staircase and film paths until the visitor approaches deck B.
  let ceilingPending = lazyRooms && !haste.dining
  const carved = Promise.all([wood, bronze, ceilingPending ? undefined : drawAhead()])
  if (!lazyRooms || haste.film) void freezeAhead()
  const faces = fast ? undefined : likenesses(!high || compact, required)
  const [[small]] = await Promise.all([required, faces]).finally(() => watchDownload(undefined))
  // The rest is not in the title picture and must not hold it up.
  const landing = lazyRooms ? [] : landingPictures()
  let fullSky: ImageBitmap | undefined
  let skyRequested = false
  report?.(41, 'Licht und Atlantik')
  if (report) await new Promise(requestAnimationFrame)
  // The scene is multisampled in the HDR target. The canvas only presents
  // a full-screen triangle, so multisampling it a second time has no effect.
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    antialias: false,
  })
  // Reading the driver's log of every program costs seconds at the start.
  // Tests keep the logs, and with them a report of any shader error.
  renderer.debug.checkShaderErrors = import.meta.env.DEV && new URLSearchParams(location.search).has('test')
  const packing = squeeze(renderer)
  if (report) {
    const tell = report
    // Packing at every step keeps the peak low while the ship is loading.
    report = (value, stage, detail) => {
      packing.work()
      tell(value, stage, detail)
    }
  }
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const skyTarget = unpackSky(renderer, small),
    panorama = skyTarget.texture
  // No background timer. A completed walking frame releases one detail job.
  // Hold the queue through menus, door fitting, photography and tab changes.
  const networkInfo = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  let releaseDetail: (() => void) | undefined
  let nextDetail = 0
  let refined = false
  const turn = () =>
    new Promise<void>((resolve) => {
      releaseDetail = resolve
    })
  function refine(now: number) {
    if (
      !compact || haste.recovering || refined || now < nextDetail ||
      fitting || submitting || door.moving() || networkInfo?.saveData ||
      (!state.adaptive && !state.high)
    ) return
    if (!nextDetail) {
      nextDetail = now + 2200
      void refineMaterials(turn).then(() => {
        refined = true
      })
      return
    }
    if (!releaseDetail || renderer.getContext().isContextLost()) return
    nextDetail = now + (state.loadLevel >= 2 ? 450 : state.loadLevel ? 200 : 100)
    const resume = releaseDetail
    releaseDetail = undefined
    resume()
  }
  function clearSky() {
    // A menu or a cabin does not need a second panorama. Wait until the
    // visitor actually goes outside or watches the film in high quality.
    const detailed = state.high || (refined && state.adaptive && state.loadLevel < 2 &&
      !networkInfo?.saveData && !state.paused && !fitting && !document.hidden && state.id !== 'orbit')
    if (!skyRequested && !submitting && detailed && (state.id === 'film' || outdoor.has(state.id))) {
      skyRequested = true
      skyPicture(compact ? 'small' : 'full').then(
        (image) => void (fullSky = image),
        () => {},
      )
    }
    if (!fullSky || submitting) return
    const image = fullSky
    fullSky = undefined
    unpackSky(renderer, image, skyTarget)
  }
  dayglass.uniforms.marine.value = panorama
  universalSurfaces(renderer)
  stablePCF()
  cabinLamps()
  const grade = optics(renderer)
  // Avoid a second multisampled HDR surface on memory-constrained phones.
  const phone = onPhone()
  if (phone) lampList(renderer)
  const simple = simpleOutput(renderer, fast ? 0 : phone ? 4 : 2)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.055, 5400)
  evenLamps(renderer, scene)
  const studio = new RoomEnvironment()
  const probes = lightProbes(renderer, scene, studio, fast)
  studio.dispose()
  scene.environment = probes.live
  // Views through a doorway bring light of their own.
  let doorwayLight = false
  const shade = roomShade(renderer, scene, () => !doorwayLight && scene.environment === probes.live)
  const reflect = lookingGlass(renderer, scene)
  const door = doorView(renderer, scene, () => share())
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
  report?.(45, lazyRooms && !onTitle && !haste.film ? 'Innenbeleuchtung' : 'Schiff und Decks')
  if (report) await new Promise(requestAnimationFrame)
  const waves = splash(scene),
    water = atmosphere(scene, panorama, lazyRooms, (await ripples)?.data),
    air = group(scene),
    ship = group(scene),
    board = new T.Group(),
    shipTicks: Tick[] = []
  dayglass.uniforms.normalSampler.value = water.sea.material.uniforms.normalSampler.value
  // Smoke, signals and ice move in world space. Keep them with the sea
  // for visibility, including temporary exterior views through doorways.
  function showExterior(visible: boolean) {
    air.visible = water.sea.visible = ship.visible = visible
  }
  air.visible = water.sea.visible
  let exterior: ReturnType<typeof buildExterior> | undefined
  function ensureExterior() {
    if (!exterior) {
      water.prepareSea()
      probes.paint(panorama, daylight, lazyRooms && !high)
      exterior = buildExterior(scene, air, ship, board, shipTicks, camera)
    }
    return exterior
  }
  if (!lazyRooms || onTitle || haste.film) {
    ensureExterior()
    report?.(50, 'Passagiere und Besatzung')
    if (report) await new Promise(requestAnimationFrame)
  }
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
  const windows = windowViews(renderer, scene, { off, taps, extra }, ship, sun, fill, probes)
  let lastGate: Room | undefined, swim: Swim | undefined, seat: Walker | undefined
  let climbing: ReturnType<typeof climb> | undefined
  const watch = new Lookout()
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
    watch: 'clear' as Lookout['stage'],
    swimming: false,
    splash: 0,
    nearby: '',
    id: '',
    night: false,
    // The hour before: sunset, with the lamps lit.
    evening: false,
    haze: 0,
    high,
    adaptive: true,
    tier: 2,
    rate: 0,
    loadLevel: 0,
    exposure: 0,
    movement: 1,
    sharpness: 0.64,
    lens: 1,
    vignette: 0.26,
    shafts: true,
    motionBlur: 0.4,
    paused: false,
    // The free camera of the photo mode. Everything else stands still.
    photo: undefined as PhotoCamera | undefined,
    filmTime: 0,
    time: 0,
    fade: 0,
    orbitDistance: 212,
    keys: new Set<string>(),
    stick: { x: 0, y: 0, run: false, crawl: false },
    view: { x: 0, z: 0, yaw: 0, pitch: 0 },
    floor: new Floor(1, 1),
    sensitivity: 1,
  }
  // Under load a dense screen gets fewer pixels, behind a door as well.
  function share(level = state.loadLevel) {
    if (state.high || state.photo) return 1
    const ratio = renderer.getPixelRatio()
    renderer.getSize(canvasSize)
    return sceneRatio(ratio, canvasSize.x, canvasSize.y, phone, level) / ratio
  }
  // A canvas of a new size starts out black. When the quality changes, it waits
  // for the new programs together with the last picture.
  let dressed = '',
    resizing = false
  const dress = () => `${state.night}/${state.high}`
  // Ultra draws the shadows twice as fine.
  function shadows() {
    const side = state.high && state.tier > 2 ? 4096 : state.high && state.tier < 2 ? 1536 : 2048
    if (sun.shadow.mapSize.x === side) return
    sun.shadow.mapSize.set(side, side)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    sun.shadow.needsUpdate = true
  }
  const canvasSize = new T.Vector2()
  function resize() {
    // Release the inactive picture before allocating the new canvas size.
    if (state.high) simple.release()
    else grade.release()
    renderer.shadowMap.enabled = state.high
    shadows()
    seatDetail(state.high)
    resizing = !!state.id && !!dressed && dress() !== dressed && !document.hidden
    if (resizing) return
    const width = Math.max(1, innerWidth)
    const height = Math.max(1, innerHeight)
    const ratio = haste.recovering ? 1 : pixelRatio(devicePixelRatio, state.high, phone, state.tier)
    renderer.getSize(canvasSize)
    // Writing either canvas dimension clears the image, even at the same
    // size. Set the new ratio and logical dimensions in a single pass.
    if (canvasSize.x !== width || canvasSize.y !== height || renderer.getPixelRatio() !== ratio) {
      renderer.setDrawingBufferSize(width, height, ratio)
      state.photo?.invalidate()
    }
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  resize()
  programOrder(renderer)
  const pieces = stillLife()
  canvas.addEventListener('webglcontextrestored', pieces.renew)
  pieces.update([], !high)
  // Keep both sides of the current doorway resident. All halls share the
  // same passage instance when returning via another stair or landing.
  function prepare(id: string, gate?: Room) {
    const inside = !outdoor.has(id) && id !== 'film'
    const fresh = new T.Group(),
      updates: Tick[] = []
    const d = hallDeck(id)
    if (!inside || d === 0 || d === 1) ensureExterior()
    const network = d < 0 ? undefined : passage(fresh, d, off, opened, taps, extra)
    const nextSalons = connected(id)
      ? buildSalons(fresh, updates, lazyRooms)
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
      // The last one is met soon after leaving the forward staircase.
      // On B deck the private parlour suites lie across the way at 20.
      const posts = d < 2 ? [-57, -16, -40, 51, 20] : [-56, -16, -44, 51, d === 2 ? 37 : 20]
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
    if (id === 'mail') {
      // Asleep on the sorting counter, where the lamp warms it.
      const mouser = cat(fresh, updates, camera.position)
      mouser.object.position.set(place('mail').width / 2 - 0.62, 0.95, 3.1)
      mouser.object.rotation.y = -1.9
      fresh.userData.animals = [mouser]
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
    if (!exterior) return
    exterior.visibleDeck(deck, side)
    exterior.airedale.object.visible = id === 'promenade' && side <= 0 && state.id !== 'film'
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
    const sea = outdoor.has(link.to)
    if (sea !== outdoor.has(state.id)) probes.enter(sea, state.night, state.night && state.evening)
    other = active
    other.floor.threshold = undefined
    lastGate = link.gate
    lastSide = link.fromHall ? link.there : link.here
    Object.assign(p, across(link.here, link.there, p))
    to.floor.threshold = link.there
    activate(to, link.to, to.floor)
    showExterior(outdoor.has(link.to))
    audio.samples?.play('door-01', 0.29)
  }
  function start(id: string, gate?: Room) {
    if (state.id === 'film') pieces.release(board)
    exterior?.filmLayers(false)
    showDeck('', 0, 0)
    if (state.id && state.id !== 'orbit') windows.clear()
    stride.reset()
    handheld.reset()
    camera.clearViewOffset()
    state.keys.clear()
    doorkeeper.leave()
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
    // A map jump between cabins on the current deck can use the same
    // corridor, including its occupants, collision map and furniture cache.
    // Walking down stairs may have changed the deck since this area was built.
    const sameDeck = network && state.id === id
    const area = sameDeck ? active : acquire(id, gate)
    if (sameDeck) {
      area.id = id
      area.floor = state.floor
      area.floor.threshold = undefined
    }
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
    if (building !== area.root) retire(building)
    if (other) retire(other.root)
    other = lastSide = undefined
    activate(area, id, floor)
    Object.assign(state.view, spawn)
    if (id === 'orbit') {
      state.view.yaw = 0.78
      state.view.pitch = 0.177
      state.orbitDistance = Math.min(435, Math.max(228, 355 / camera.aspect))
    }
    probes.enter(!inside, film || state.night, !film && state.night && state.evening)
    state.filmTime = 0
    state.paused = false
    fitting = 'submit'
    state.fade = film ? 1 : 0
    showExterior(!inside)
    board.visible = !film
    board.rotation.set(0, 0, 0)
    board.position.set(0, 0, 0)
    ship.position.y = 0
    ship.rotation.set(0, 0, 0)
    camera.fov = field(inside)
    camera.near = inside ? 0.044 : 0.108
    camera.updateProjectionMatrix()
    if (exterior) resetExterior(exterior)
    if (!film) lamps()
    // The film has batches of its own.
    if (film) for (const root of [ship, board]) pieces.release(root)
    exterior?.fx(0, false, 0)
  }
  function resetExterior(s: ReturnType<typeof buildExterior>) {
    s.wires.visible = true
    s.wires.rotation.set(0, 0, 0)
    s.wires.position.set(0, 0, 0)
    for (const part of [s.fore, s.aft]) {
      part.rotation.set(0, 0, 0)
      part.position.set(-18, 0, 0)
    }
    for (const mast of s.stacks) {
      mast.rotation.x = 0
      mast.position.x = mast.userData.x
      mast.position.y = B + 3
    }
    for (const { g, s: a, x, r } of s.boats) {
      r.add(g)
      g.children[0].visible = false
      g.position.set(x, B + 0.82, a * 11.68)
      g.rotation.set(0, 0, 0)
    }
    s.animate(null)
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
      state.stick.crawl ||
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
    if (state.id !== 'stairs' || a?.kind !== 'lift' || state.climbing || state.photo) return false
    const journey = room.userData.lifts as ReturnType<typeof lifts>
    climbing = journey(Number(a.target), state.floor, deck, { ...state.view }, audio)
    if (!climbing) return false
    state.action = undefined
    state.keys.clear()
    state.climbing = true
    return true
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
    if (['enter', 'through', 'passage', 'door'].includes(a.kind)) {
      const shut = doorkeeper.ahead(p, 3)
      if (shut) {
        doorkeeper.ask(shut.id)
        audio.samples?.play('door-02', 0.3)
      }
    }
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
      case 'strike':
        audio.bell(watch.stage === 'ahead' ? 3 : 1)
        watch.strike()
        break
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
      case 'spin':
      case 'pet': {
        const animal =
          a.target === 'dog'
            ? exterior?.airedale
            : a.target === 'top'
              ? exterior?.top
              : room.userData.animals?.[0]
        animal?.pet()
        audio.creature(a.target as Animal['kind'])
        break
      }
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
    return (inside ? 68 : 64) + (state.high ? 5 * state.lens : 0)
  }
  // Freezes the moment and hands over the camera, or puts everything back.
  // Rooms are fitted out between two frames with this very camera, so the pose
  // of the last picture is kept apart.
  const shown = new T.PerspectiveCamera()
  function photograph(on: boolean) {
    if (!on) {
      state.photo = undefined
      grade.restart()
      return
    }
    const { id } = state
    const film = id === 'film' || id === 'orbit'
    const open = film || outdoor.has(id)
    band.hush()
    heard = false
    state.photo = new PhotoCamera(
      shown,
      open ? undefined : state.floor,
      !!network,
      film ? 0 : -dayglass.uniforms.heightOffset.value,
      film ? 260 : open ? 42 : 7,
    )
  }
  function fly(photo: PhotoCamera, dt: number) {
    const { keys: k, stick } = state
    const key = (...keys: string[]) => Number(keys.some((s) => k.has(s)))
    photo.look((key('ArrowRight') - key('ArrowLeft')) * dt, (key('ArrowDown') - key('ArrowUp')) * dt)
    photo.fly(
      dt,
      stick.x || key('KeyD') - key('KeyA'),
      stick.y || key('KeyW') - key('KeyS'),
      photo.lift || key('KeyE') - key('KeyQ'),
      stick.run || !!key('ShiftLeft', 'ShiftRight'),
    )
    photo.apply(camera)
  }
  function move(dt: number) {
    const { keys: k, view: p, id, floor: f } = state
    const key = (...keys: string[]) => Number(keys.some((s) => k.has(s)))
    const { stick } = state
    const x = stick.x || key('KeyD') - key('KeyA'),
      z = stick.y || key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown')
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
      // Held upright, a phone needs a wider view to show the whole ship.
      camera.fov = camera.aspect < 1.2 ? Math.min(82, (2 * Math.atan(0.52 / camera.aspect) * 180) / pi) : 47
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
    else if (stride.update(dt, stick.crawl || k.has('KeyC'))) {
      if (outdoor.has(id)) audio.samples?.play('wood', 0.88, 0, 0.91, 0.12, 0.365)
      else audio.samples?.play('step2', 2.87, 0, 0.916)
    }
    const run = !stick.crawl && (stick.run || k.has('ShiftLeft') || k.has('ShiftRight'))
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
    f.shut = (from, x, z) => doorkeeper.blocks(from, x, z)
    if (pool) {
      p.x = clamp(p.x + dx * 0.5, -1.66, 1.66)
      p.z = clamp(p.z + dz * 0.5, -4.13, 4.13)
    } else if (!seat) {
      moveAmong(
        f,
        p,
        dx,
        dz,
        // People are solid wherever the visitor walks. On the open decks they
        // belong to the ship itself.
        id === 'boat' || id === 'promenade' ? board : room,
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
      else if (!walking && !doorkeeper.opening) doorway = undefined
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
    if (id === 'squash') room.userData.match?.(p, audio)
    music(p, dt)
    if (id === 'gym') room.userData.gymRide?.(seat ? state.view : undefined, camera, audio)
    return walking
  }
  // The trio plays in the after corner of the reception room. From the staircase
  // and the dining saloon it is only heard through the doors.
  let heard = false
  function music(p: Walker, dt: number) {
    const id = state.id
    const near = id === 'reception',
      door = near
        ? 0
        : id === 'dining'
          ? Math.max(0, 1 - (place('dining').length / 2 + p.z) / 14) * 0.2
          : id === 'stairs' && deckOnStairs(state.floor.tier) === 4
            ? 0.16
            : 0
    // Whoever sits down at the piano has the floor.
    const solo = near && !!seat && seat.x < -11 && seat.z < -4 && seat.z > -6.5
    if ((!near && !door) || solo) {
      if (heard) band.hush()
      heard = false
      if (near) band.time = Math.max(band.time, 0)
      return
    }
    heard = true
    const dx = -10 - p.x,
      dz = -5.9 - p.z,
      d = Math.hypot(dx, dz)
    if (near)
      band.update(
        dt,
        audio,
        0.75 / (1 + (d / 4.6) ** 2) + 0.05,
        clamp(1.1 - d / 24, 0.35, 1),
        ((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / Math.max(1.5, d)) * 0.7,
      )
    else band.update(dt, audio, door, 0.12)
  }
  function direct(t: number) {
    const frame = filmFrame(t)
    // Panes lie millimetres in front of the plating. From a hundred metres away
    // the depth buffer can only tell them apart with a far nearer limit.
    camera.near = 1.2
    state.fade = frame.fade
    const s = ensureExterior()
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
  // The sea's mirror image and the picture show the same moment, so every
  // position in the scene is worked out once for both.
  let mirrorTurn = 0
  function onePose(draw: () => void) {
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false
    try {
      // Broken up by the waves, nobody could make out a passenger in it.
      const aboard = board.visible
      if (state.id === 'orbit') board.visible = false
      try {
        water.reflectAhead(renderer, camera, !state.high && !submitting && !!(++mirrorTurn % 2))
      } finally {
        board.visible = aboard
      }
      if (!state.high && state.id === 'pool') room.userData.mirrorAhead?.(renderer, scene, camera)
      draw()
    } finally {
      scene.matrixWorldAutoUpdate = true
    }
  }
  // From afar the crew and passengers take a step every fourth picture.
  let afar = false,
    owed = 0,
    pictures = 0
  function moveCrowd(t: number, dt: number) {
    owed += dt
    if (afar && ++pictures % 4) return
    for (const tick of shipTicks) tick(t, Math.min(owed, 0.166))
    owed = 0
  }
  function arrival(t: number, reducedMotion = false) {
    packing.work()
    renderer.toneMappingExposure = 1.08
    if (state.id !== 'orbit') start('orbit')
    approachAtSea(camera, reducedMotion ? 0 : t)
    moveCrowd(t, 0.0333)
    for (const person of board.children) if (person.userData.role) person.visible = true
    const view = ensureExterior()
    afar = view.filmLayers.crowd()
    view.fx(t, false, 0)
    waves(t, false)
    water.update(t, true, 0, null, true)
    water.sea.material.uniforms.wake.value = 1
    ports.emissive.setRGB(5.1, 2.07, 0.47)
    illuminateWindows(1.3, 1)
    dayglass.uniforms.night.value = 1
    dayglass.uniforms.t.value = t
    fill.color.setHex(0xb4d0fc)
    fill.groundColor.setHex(0x4e5371)
    fill.intensity = 0.754
    deckLamps(ensureExterior().fore.children[0], 5)
    if (!submitting) probes.update(camera.position, 'arrival', 0, 0, 0, true, probes.room)
    scene.environmentIntensity = 0.8
    sun.castShadow = false
    sun.color.setHex(0xffc389)
    sun.intensity = 1.517
    sun.target.position.set(0, 12, 0)
    sun.position.set(-79, 28, 23)
    door.hide()
    onePose(() => {
      if (state.high) grade(scene, camera, true)
      else simple(scene, camera, share(0))
    })
  }
  let last = performance.now()
  let shadowPlace = '',
    shadowTurn = 0
  // A room that has never been shown needs up to forty new programs. Linking
  // them one after another would freeze the picture for seconds. They are all
  // submitted at once instead: the last picture stays until they are finished,
  // and a door on foot stays shut that long.
  let fitting: (() => boolean) | 'submit' | undefined,
    submitting = false
  // The film cuts from one view of the ship to the next, and the graphics
  // driver would first set up each of them right after its cut. Every shot is
  // therefore drawn once, unseen, before the film begins.
  const looks = shots.flatMap(([from], i) => {
    const to = shots[i + 1]?.[0] ?? duration
    return [0.02, 0.5, 0.97].map((share) => from + (to - from) * share)
  })
  const rehearsed = new Set<boolean>()
  let queue: number[] = []
  function rehearse(now: number, moment: number) {
    const { filmTime, fade } = state
    const before = submitting
    submitting = true
    grade.rehearse(true)
    simple.rehearse(true)
    try {
      state.filmTime = moment
      render(now, true)
    } finally {
      submitting = before
      grade.rehearse(false)
      simple.rehearse(false)
      state.filmTime = filmTime
      state.fade = fade
    }
  }
  function present(now: number, preview = false) {
    // Night and the picture quality need programs of their own.
    if (state.id && dress() !== dressed) {
      if (dressed) fitting ??= 'submit'
      dressed = dress()
    }
    if (!fitting || !state.id || document.hidden) return render(now, preview, !preview && !fitting)
    if (fitting === 'submit') {
      const film = state.id === 'film' && !rehearsed.has(state.high)
      queue = film ? [...looks] : []
      submitting = true
      pieces.update([], !state.high)
      if (state.id !== 'film') {
        // Which rooms and people are in sight only shows after a first step.
        const draw = renderer.render
        renderer.render = () => {}
        try {
          render(now, true)
        } finally {
          renderer.render = draw
        }
        for (const root of scene.children) if (root.visible) pieces.fit(root)
      }
      try {
        fitting = submitPicture(
          renderer,
          () => building,
          () => {
            if (film) for (const moment of looks) rehearse(now, moment)
            render(now, true)
          },
        )
      } finally {
        submitting = false
        shadowPlace = ''
        // Nothing was drawn, so no window has a picture yet.
        windows.clear()
        grade.restart()
      }
    }
    last = now
    if (!fitting()) return
    if (queue.length) {
      rehearse(now, queue.shift()!)
      if (!queue.length) rehearsed.add(state.high)
      return
    }
    fitting = undefined
    if (resizing) resize()
    grade.restart()
    render(now, preview)
  }
  const fitted = new WeakMap<T.Object3D, Map<string, () => boolean>>()
  // Undefined: nothing submitted yet.
  // The room beyond is still being joined for the simple picture.
  const joining = () => false
  function doorFitted(link: Gateway) {
    if (!other || (other.id !== link.to && !other.salons?.rooms[link.to] && !other.network)) return
    const { root } = other
    if (
      !lazyRooms &&
      !state.night &&
      (root === halls.root || root === bridge.root || (root === publicRooms.root && link.to === 'stairs'))
    )
      return true
    return fitted.get(root)?.get(link.to + state.night + state.high)?.()
  }
  // Draws at once, whatever is still missing.
  function render(now: number, preview = false, allowIdle = false) {
    packing.work()
    clearSky()
    const { photo } = state
    const step = preview ? 0 : clamp((now - last) * 0.001, 0, 0.166),
      dt = photo ? 0 : step
    last = now
    let { id } = state
    const paused = state.paused && !photo
    if (!id || document.hidden || (paused && !preview)) {
      audio.update(id, state.time, false, true)
      return
    }
    const film = id === 'film',
      night = state.night || film,
      dusk = night && state.evening && !film
    if (photo) {
      fly(photo, step)
      // Explicit renders (especially the shutter before toBlob) always draw.
      if (allowIdle && !photo.needsFrame(now, state.high, state.loadLevel)) {
        budget.idle(now)
        return
      }
    }
    // Choosing the full picture again gives it a fresh chance.
    if (!state.high) budget.overtaxed = false
    if (!preview) {
      const middle = state.high && !state.adaptive && state.tier < 2
      state.loadLevel = budget.update(now, !state.high || state.adaptive || middle, state.rate === 30 ? 2 : 1)
      // Mittel does without the costliest effects from the start.
      if (middle) state.loadLevel = Math.max(1, state.loadLevel)
    }
    state.time += dt
    if (film) state.filmTime += dt
    const t = film ? state.filmTime : state.time
    if (film && t >= duration) {
      onEnd()
      return
    }
    const frame = film ? direct(t) : null
    dayglass.uniforms.night.value = +night
    const walking = film || photo ? false : move(dt)
    id = state.id
    const inside = !film && !outdoor.has(id),
      mist = film || inside ? 0 : state.haze
    if (!film && !photo && id !== 'orbit' && !swim) {
      const fov = field(inside)
      const near = inside ? 0.044 : 0.108
      if (camera.fov !== fov || camera.near !== near) {
        camera.fov = preview ? fov : camera.fov + clamp(fov - camera.fov, -dt * 6, dt * 6)
        camera.near = near
        camera.updateProjectionMatrix()
      }
    }
    shown.position.copy(camera.position)
    shown.rotation.copy(camera.rotation)
    shown.fov = camera.fov
    let silhouettes = false
    if (id !== 'orbit') afar = false
    if (!inside && board.visible) moveCrowd(t, dt)
    if (film) {
      silhouettes = ensureExterior().filmLayers(true, state.adaptive || !state.high)
      // The crowd lives on layer 1 at every setting, out of sight of the water's mirror.
      camera.layers.enable(1)
    }
    showDeck(swim ? '' : id, state.view.x, state.view.z)
    if (id === 'orbit') afar = ensureExterior().filmLayers.crowd()
    // Nobody sees the joints of a silhouette.
    if (film && silhouettes)
      for (const person of board.children) if (person.userData.role) person.visible = false
    const period = dusk ? 'evening' : night ? 'night' : 'day'
    for (const tick of ticks) tick(t, dt, period)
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
    const lookout = id === 'fore' && aloft(state.floor)
    watch.update(dt, lookout, state.night && !state.evening)
    state.watch = watch.stage
    audio.aloft += ((lookout ? 1 : 0) - audio.aloft) * Math.min(1, dt * 1.5)
    if (!film && id !== 'orbit') {
      const p = state.view
      doorkeeper.begin()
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
      if (id === 'fore' && aloft(state.floor)) a ??= watch.action(p)
      if (id === 'bridge' && room.userData.bridgeAction && (!a || a.kind === 'helm' || a.kind === 'bell'))
        a = room.userData.bridgeAction(p)
      if (network && state.current && ['class1', 'officers'].includes(state.current.kind)) {
        const c = state.current
        const depth = (p.z - c.z) * c.dir
        const facing = Math.sin(p.yaw) * c.dir * roomSide(c)
        const features = fittings(c)
        const open = network.extra.has(c.key)
        if (byDesk(c, p)) a = { kind: 'keepsake', label: deskLabel(c) }
        else if (depth < 1.58 && facing > 0.45)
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
      if (!a || a.kind === 'light' || a.kind === 'tap') {
        const shut = doorkeeper.ahead(p)
        if (shut) a = { kind: 'door', target: shut.id, label: 'Tür öffnen' }
      }
      if ((!a || (a.kind === 'light' && p.pitch < -0.26)) && !seat && !swim) {
        const chair = state.floor.seatAt(p)
        if (chair) {
          const machine = room.userData.gymMachine?.(chair)
          a = {
            kind: 'sit',
            label:
              machine?.label ??
              (room.userData.pianoStool?.(chair) ? 'Am Flügel Platz nehmen' : 'Platz nehmen'),
            target: machine?.kind ?? (room.userData.pianoStool?.(chair) ? 'piano' : undefined),
            seat: chair,
          }
        }
      }
      if (swim) {
        state.nearby = ''
        a = swim.impact < 0 ? undefined : { kind: 'return', label: 'Zurück an Bord' }
      } else if (seat) {
        state.nearby = ''
        a = {
          kind: 'rise',
          target: pool ? 'pool' : room.userData.gymKind?.(p),
          label: pool ? 'Aus dem Becken steigen' : 'Aufstehen',
        }
      } else if (state.nearby && (!a || ['sit', 'jump'].includes(a.kind))) a = undefined
      if (!seat && !swim && !climbing && (!state.nearby || p.pitch < -0.3)) {
        const animal = animalAt(
          inside ? (room.userData.animals ?? []) : [ensureExterior().airedale, ensureExterior().top],
          p.x,
          p.z,
          p.yaw,
          camera.position.y - 0.9,
        )
        if (animal) {
          state.nearby = ''
          a = {
            kind: animal.kind === 'top' ? 'spin' : 'pet',
            target: animal.kind,
            label: { dog: 'Hund streicheln', cat: 'Katze streicheln', top: 'Kreisel drehen' }[animal.kind],
          }
        }
      }
      if (climbing) {
        state.nearby = ''
        a = undefined
      }
      state.action = a
      if (doorway || stride.airborne) state.action = undefined
      if (
        a?.near &&
        a.kind === 'ladder' &&
        (state.stick.y > 0.4 || state.keys.has('KeyW') || state.keys.has('ArrowUp'))
      ) {
        use()
        return
      }
    }
    pieces.update(film ? [board] : scene.children, !state.high)
    waves(t, film, film ? ensureExterior().fore.children[0].matrixWorld : undefined)
    if (!inside) ensureExterior().fx(t, film, frame?.ice ?? watch.ice ?? 0, frame ? frame.iceZ : 9, dusk)
    water.sea.material.uniforms.wake.value = film ? 1 - fadeAt(15, 23, t) : 1
    water.update(t, night, mist, frame, false, dusk)
    // Seen from the water, the windows have to hold their own against the sunset.
    const lit = !night ? 0 : (frame?.power ?? 1) * (dusk && id === 'orbit' ? 3.2 : 1)
    illuminateWindows(lit, dusk ? boardedDusk : 0)
    ports.emissive.setRGB(2.85, 1.116, 0.177).multiplyScalar(night ? lit : 0.018)
    dayglass.uniforms.t.value = t
    dayglass.uniforms.haze.value = state.haze / 2
    dayglass.uniforms.heightOffset.value = network ? 0 : connected(id) ? levels[6] : levels[place(id).deck]
    const tour = !film && id !== 'orbit'
    const interiorLight = inside && state.high && !network && !active.tank
    fill.color.set(inside ? (interiorLight || network ? 0xb8d5ff : 0xffedcf) : night ? 0x99bbee : 0x9dc2ef)
    fill.groundColor.set(inside ? 0x97705a : night ? 0x374967 : 0x978982)
    if (interiorLight) fill.groundColor.set(0x927a62).multiplyScalar(floorLight(id))
    const [wide, open] = interiorLight ? airy(id) : [1, 1]
    if (wide > 1) fill.color.set(0xf3ecdf)
    fill.intensity = network
      ? state.high
        ? night
          ? 0.23
          : 0.37
        : 0.84
      : inside
        ? interiorLight
          ? 0.41 * wide
          : 0.84
        : night
          ? 0.52
          : tour
            ? 0.68
            : 0.93
    // The probes hold the light that is really there, so their scale is one.
    // The hemisphere only stands in for what bounces a second and third time.
    scene.environmentIntensity = inside
      ? state.high
        ? 1.1
        : 2.6
      : film
        ? 1.15
        : dusk
          ? 1.3
          : night
            ? 0.5
            : 1.35
    // Under the promenade's roof most daylight arrives by way of the planking.
    const roofed = id === 'promenade' && !night
    fill.intensity *= inside ? 1.25 : night ? 1.35 : roofed ? 1.1 : 0.62
    if (roofed) {
      fill.color.set(0xc0d1da)
      fill.groundColor.set(0xb3a68d)
    } else if (dusk && !inside) {
      fill.color.set(0x9a9cc4)
      fill.groundColor.set(0x7d5a48)
      fill.intensity *= 1.8
    } else if (night && !inside) fill.color.set(0x88b6e6)
    if (active.tank) {
      fill.color.set(0xdcd9d3)
      fill.groundColor.set(0x885437)
      fill.intensity = id === 'boilers' ? 0.62 : 0.98
    }
    deckSun(sun, camera.position, night, mist, !inside && tour && state.high, dusk)
    if (inside) sun.intensity = 0
    deckLamps(
      exterior?.fore.children[0] ?? ship,
      // Lamps are weak against an evening sky.
      frame ? 7 * frame.power : dusk && !inside ? 2.8 : night && !inside ? 7 : 0,
      film ? exterior?.launched : undefined,
      camera.position,
    )
    if (frame) filmLight(sun, fill, frame, t, state.high, state.loadLevel ? 0.045 : 0.02)
    const roomRadius =
      !night && state.high && network
        ? passageSun(sun, hallDeck(id), state.view, network.furnished, state.haze)
        : interiorLight && !night
          ? windowSun(id, room, sun, state.haze)
          : 0
    const radius = roomRadius || 32
    const shaftLight = !!roomRadius
    renderer.toneMappingExposure =
      2 ** (photo?.exposure ?? 0) *
      (tour
        ? 1.08 *
          2 ** state.exposure *
          (network && state.high ? 0.88 : interiorLight ? (shaftLight ? 0.68 : 0.86) * open : 1)
        : film
          ? 1.5
          : 1.08)
    if (!film) shadowSpan(sun, radius)
    dayglass.uniforms.solar.value.subVectors(sun.position, sun.target.position).normalize()
    active.floor = state.floor
    door.hide()
    windows.hide()
    const eyeHeight = camera.position.y - state.floor.height(state.view.x, state.view.z)
    active.tank?.present(camera, dt)
    if (ceilingPending) {
      const stairs = id === 'stairs'
      const deck = stairs ? deckOnStairs(state.floor.tier) : -1
      if (id === 'hall2' || deck === 2 || deck === 3 || (stairs && state.climbing)) {
        ceilingPending = false
        void drawAhead()
      }
    }
    if (salons?.present(id, camera, dt)) audio.samples?.play('door-01', 0.21)
    // A mirror shows the shadows of the previous picture, one frame old. Under
    // load the main view renews them every other frame.
    const spot = id + (state.current?.key ?? '') + night + dusk
    const renew = spot !== shadowPlace || !sun.shadow.map || !state.loadLevel || !(++shadowTurn % 2)
    if (inside) sun.shadow.autoUpdate = spot !== shadowPlace
    shadowPlace = spot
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
    if (inside) sun.shadow.autoUpdate = renew
    if (id === 'pool') room.userData.poolMotion?.(pool ? state.view : undefined, state.view)
    if (id === 'smoking') hearthSound(audio, state.view)
    if (!film) {
      const link = entrance(true)
      const near = entrance()
      if (near)
        doorkeeper.report(
          { ...near.here, id: near.gate.key, half: 0.55 },
          near.gate === link?.gate ? door.ajar(near) : 0,
        )
      if (
        link &&
        door.aperture(link, state.view, doorFitted(link) === false ? 0 : dt) &&
        door.visible(link, room, state.floor.height(link.here.x, link.here.z), camera)
      ) {
        const next = destination(link)
        const { to, there } = link
        doorkeeper.elsewhere = true
        const ready = submitting || doorFitted(link)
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
          showExterior(sea)
          fill.intensity = next.network ? 1.12 : sea ? (night ? 0.52 : 0.93) : 0.84
          if (sea || !inside || shaftLight) {
            fill.color.set(sea ? (night ? 0x99bbee : 0x9dc2ef) : 0xffedcf)
            fill.groundColor.set(sea ? (night ? 0x374967 : 0x978982) : 0x97705a)
            doorwayLight = true
            scene.environment = sea ? probes.sky(night, dusk) : probes.room
            scene.environmentIntensity = sea ? (dusk ? 1.3 : night ? 0.5 : 1.35) : 1.5
            sun.intensity = 0
            sun.castShadow = false
            if (sea) {
              deckSun(sun, remote.position, night, state.haze, state.high, dusk)
              shadowSpan(sun, 32)
              fill.intensity = night ? 0.52 : 0.42
            } else if (next.network && state.high) {
              fill.color.set(0xb8d5ff)
              fill.intensity = night ? 0.23 : 0.37
              scene.environmentIntensity = night ? 0.56 : 0.94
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
            water.update(t, night, sea ? state.haze : 0, null, false, dusk)
            if (sea) for (const tick of shipTicks) tick(t, dt, period)
          }
          for (const tick of next.updates) tick(t, dt, period)
          next.tank?.present(remote, 0)
          next.salons?.present(to, remote, 0)
          const undo = doorShadow(link.gate.key, t, door.moving())
          try {
            const paint = () =>
              door.paint(
                link,
                room,
                state.floor.height(link.here.x, link.here.z),
                node,
                h,
                t,
                night,
                submitting || !ready,
              )
            if (submitting) pieces.fit(next.root)
            if (ready) paint()
            else {
              const list = fitted.get(next.root) ?? new Map<string, () => boolean>()
              const look = to + state.night + state.high
              if (ready === undefined || list.get(look) === joining) {
                fitted.set(next.root, list)
                list.set(
                  look,
                  pieces.fit(next.root, 3) ? submitPicture(renderer, () => next.root, paint) : joining,
                )
              }
              door.hide()
            }
          } finally {
            undo()
          }
        } finally {
          showExterior(!inside)
          if (sea || !inside || shaftLight) {
            water.update(t, night, mist, null, false, dusk)
            fill.color.setHex(sky)
            fill.groundColor.setHex(ground)
            doorwayLight = false
            scene.environment = probes.live
            scene.environmentIntensity = oldEnv
            restoreSun()
          }
          fill.intensity = oldFill
          dayglass.uniforms.heightOffset.value = oldHeight
          next.root.visible = false
          building.visible = true
          doorkeeper.elsewhere = false
        }
      }
    }
    windows.draw(id, camera, t, dt, state.high, network?.furnished, () => {
      for (const tick of shipTicks) tick(t, dt, period)
    })
    // At high refresh rates two successive frames can share a sun map.
    // Keep full resolution, redraw on any swing and on every 60 Hz frame.
    if (film) sun.shadow.autoUpdate = false
    else refreshDeckShadow(id, t, !inside && tour && !door.moving(), state.loadLevel ? 0.031 : 0.011)
    if (!submitting)
      shade.update(
        camera.position,
        state.floor.height(state.view.x, state.view.z),
        id + (state.current?.key ?? ''),
        // A device that cannot keep up needs the time more.
        inside && !photo && !swim && !(budget.overtaxed && !state.high),
        dt,
        // The full picture has contact shadows of its own.
        state.high,
      )
    if (!submitting)
      probes.update(
        camera.position,
        id + (state.current?.key ?? '') + night + dusk + off.size,
        dt,
        inside ? 4 : 9,
        state.loadLevel ? 4 : 2,
        inside,
        film || id === 'orbit' || swim
          ? probes.sky(night, dusk)
          : state.high
            ? undefined
            : inside
              ? probes.room
              : probes.sky(night, dusk),
      )
    const sight = tour && !photo && !submitting && salons && 'sight' in salons ? salons.sight : undefined
    onePose(() => {
      sight?.narrow(id, camera)
      if (state.high)
        grade(
          scene,
          camera,
          night,
          tour ? state : undefined,
          sun,
          shaftLight,
          state.loadLevel,
          film ? exterior?.halves : undefined,
        )
      else simple(scene, camera, share())
      sight?.restore()
    })
    // A seek is a real film frame at zero elapsed time. Shader rehearsals
    // and settings previews must stay silent.
    if (preview && (!film || submitting)) return
    if (photo || paused) return audio.update(id, t, false, true)
    if (tour) refine(now)
    audio.update(id, t, walking && !pool && !stride.airborne, false, {
      ...state.view,
      period,
      wet: !!swim,
      submerged: state.splash,
      running:
        stride.crouch < 0.3 &&
        (state.stick.run || state.keys.has('ShiftLeft') || state.keys.has('ShiftRight')),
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
  // Work on the rooms ends at the next step when the film is called for. What has
  // been built by then is kept.
  const unneeded = Symbol('film first')
  const giveWay = () => {
    if (haste.film) throw unneeded
  }
  let furnished = false,
    furnishing: Promise<boolean> | undefined
  // Answers whether all the rooms stand.
  const furnish = () =>
    (furnishing ??= (async () => {
      if (furnished) return true
      try {
        if (state.id && state.id !== 'orbit') start('orbit')
        if (lazyRooms) {
          // The normal fitting queue compiles the selected room on entry.
          // Never rehearse every doorway, mirror and deck before the first step.
          report?.(72, 'Holz und Verzierungen')
          await carved
          return (furnished = true)
        }
        await buildRooms()
        await prepareAll('title', 76, 2)
        await prepareAll('rooms', 80, 7)
        return (furnished = true)
      } catch (reason) {
        if (reason !== unneeded) throw reason
        return false
      } finally {
        furnishing = undefined
        last = performance.now()
      }
    })())
  // Built once the title picture stands.
  let halls: Area, upper: NonNullable<Area['network']>, publicRooms: Area, bridge: Area
  async function buildRooms() {
    const step = async (value: number, name: string) => {
      report?.(value, name)
      // Lets the page answer between two rooms.
      if (report) await new Promise((done) => setTimeout(done))
      giveWay()
    }
    await step(70, 'Gemälde und Stuck')
    for (const texture of landing) renderer.initTexture(texture)
    await carved
    // Keep the upper passage (also shared by all its outdoor entrances) ready.
    // The first request for the carved wall material, the ship and its glass
    // shaders otherwise happens during the first door swing.
    await step(71, 'Gänge und Türen')
    halls ??= prepare(hallId(1))
    upper = halls.network!
    // The stair, reception, dining hall and baths are a single connected model.
    // Keep one copy behind all of their entrances, including the return journey.
    await step(73, 'Große Freitreppe')
    publicRooms ??= prepare('stairs')
    await step(75, 'Kommandobrücke und Ruderhaus')
    bridge ??= prepare('bridge')
  }
  function acquire(id: string, gate?: Room) {
    if (id === 'bridge') {
      bridge ??= prepare('bridge')
      bridge.floor.threshold = undefined
      return bridge
    }
    if (connected(id)) {
      publicRooms ??= prepare('stairs')
      publicRooms.id = id
      publicRooms.floor = publicRooms.salons!.rooms[id].floor
      publicRooms.floor.threshold = undefined
      return publicRooms
    }
    const d = hallDeck(id)
    if (d !== 0 && d !== 1) return prepare(id, gate)
    halls ??= prepare(hallId(1))
    upper = halls.network!
    halls.id = id
    halls.floor = upper.floor(d)
    halls.floor.threshold = undefined
    return halls
  }
  function retire(node: T.Group) {
    if (node === halls?.root || node === publicRooms?.root || node === bridge?.root) node.visible = false
    else release(node)
  }
  // Real first draws complement asynchronous compilation on drivers that
  // defer pipeline creation. Only use offscreen targets during the load.
  async function preparePassages(submitting: boolean, part: 'title' | 'rooms') {
    const stage = async (progress: number, name: string) => {
      if (!report) return
      // The ship and the sea take the bar to 70 %, the rooms do the rest.
      if (part === 'rooms')
        report(submitting ? 76 + (progress - 78) * 0.27 : 88 + (progress - 78) * 0.73, name)
      else report(76, name)
      await new Promise(requestAnimationFrame)
      giveWay()
    }
    const scratch = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType })
    const previous = renderer.getRenderTarget()
    const restore = saveSun(sun)
    const vessel = ship.visible
    const ocean = water.sea.visible
    const eye = camera.clone()
    const originalEye = camera.position.clone()
    eye.aspect = 2.65
    eye.fov = 94
    eye.updateProjectionMatrix()
    try {
      renderer.setRenderTarget(scratch)
      const opening = weatherDeck('boat').spawn
      showExterior(true)
      const submit = (root: T.Object3D, low = true, title = false) => {
        if (!submitting) return
        pieces.fit(root)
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
        if (state.high) renderer.compile(batch, camera, scene)
        if (!low && state.high) return
        // Night and the low setting drop the directional shadow, while the
        // same cabin spotlight is still present in the scene's light list.
        const shadowless = () => {
          const shadow = renderer.shadowMap.enabled,
            cast = sun.castShadow
          try {
            sun.castShadow = false
            renderer.shadowMap.enabled = false
            renderer.compile(batch, camera, scene)
          } finally {
            sun.castShadow = cast
            renderer.shadowMap.enabled = shadow
          }
        }
        // The title picture shows the ship at dusk, without a shadow.
        if (!state.high || title) return shadowless()
        // By day nobody waits for these. The rooms are fitted out for the
        // night when it falls.
      }
      sun.castShadow = true
      if (part === 'title') {
        await stage(78, 'Decks und Takelage')
        submit(ship, true, true)
        submit(water.sea, true, true)
        return
      }
      upper.floor(0)
      upper.update(0, { ...opening, z: 6 }, 0)
      door.prime(eye)
      await stage(80, 'Fenster und Treppenabsätze')
      windows.primePassage(0, submitting)
      windows.primePassage(1, submitting)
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
      showExterior(false)
      await stage(85, 'Licht in den Gängen')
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
        if (state.high) grade.preparePassage(scene, eye, sun)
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
      air.visible = water.sea.visible = ocean
      ship.visible = vessel
      for (const area of part === 'rooms' ? [halls, bridge, publicRooms] : []) area.root.visible = false
      renderer.setRenderTarget(previous)
      restore()
      scratch.dispose()
    }
  }
  // Submit the shaders of every area first and let the driver translate them
  // in parallel. The draws that follow then find finished programs.
  report?.(57, 'Licht und Oberflächen')
  if (report) await new Promise(requestAnimationFrame)
  const nothing = new T.Group()
  let titleReady: () => boolean
  const prepareAll = async (part: 'title' | 'rooms', from: number, span: number) => {
    await submitOnly(renderer, () => preparePassages(true, part))
    await programsReady(renderer, (share) => {
      report?.(from + share * span, 'Licht und Oberflächen')
      giveWay()
    })
    await preparePassages(false, part)
  }
  if (onTitle) {
    // The title picture and its menu do not wait for the rooms. Only the
    // programs of this one picture are needed for it, some fifty of them.
    pieces.fit(ship)
    pieces.fit(water.sea)
    start('orbit')
    probes.update(camera.position, 'arrival', 0, 0, 0, true, probes.room)
    submitting = true
    try {
      titleReady = submitPicture(
        renderer,
        () => nothing,
        () => arrival(0),
      )
    } finally {
      submitting = false
      grade.restart()
    }
    while (!titleReady()) await new Promise((done) => setTimeout(done, 12))
    // Hold a finished picture while the rooms are fitted out behind it.
    arrival(0)
    arrival(0)
    onTitle()
    await new Promise(requestAnimationFrame)
  }
  await furnish()
  resize()
  const ahead = () =>
    state.id && state.id !== 'film' && state.id !== 'orbit' && !fitting && !submitting
      ? { root: building, key: building.uuid + state.night + state.high }
      : undefined
  // Radius over distance: about one pixel on a monitor, three on a phone.
  // The film flies past the whole ship. Its pictures are sorted only now and then.
  thinOut(
    renderer,
    () =>
      state.high
        ? state.tier > 2
          ? 0.0009
          : [0.0014, 0.002, 0.003][state.loadLevel]
        : phone
          ? [0.007, 0.009, 0.012][state.loadLevel]
          : 0.004,
    () => (state.high ? 1.6 : state.id === 'film' ? 14 : 3),
  )
  // Asked first, so that it sees whole batches.
  foresee(renderer, ahead)
  last = performance.now()
  return {
    state,
    get furnished() {
      return furnished
    },
    furnish,
    shade,
    // A new place is being fitted out and the last picture still stands.
    get fitting() {
      return !!fitting
    },
    // Even the reduced full picture is too much for this device.
    get overtaxed() {
      return state.high && state.adaptive && budget.overtaxed
    },
    start,
    resize,
    render,
    present,
    resumeClock() {
      last = performance.now()
      budget.idle(last)
    },
    photograph,
    arrival,
    renderer,
    packing,
    use,
    jump,
    takeLift,
    hoistMail: () => room.userData.hoistMail?.(),
    morse: (message: string) => room.userData.morse?.(message),
  }
}
