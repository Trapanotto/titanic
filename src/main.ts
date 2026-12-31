import * as T from 'three'
import { Governor, detect, makeQuality, type Tier } from './core/quality.ts'
import { Materials, shared } from './core/materials.ts'
import { Physics } from './core/physics.ts'
import { Player } from './core/player.ts'
import { Pipeline } from './core/pipeline.ts'
import { World, type Ctx, type Zone } from './core/world.ts'
import { Ui } from './ui/ui.ts'
import { Sky, type TimeOfDay } from './world/sky.ts'
import { Sea } from './world/sea.ts'
import { People } from './world/people.ts'
import { Sound } from './play/sound.ts'
import { deck } from './world/deck.ts'
import { travel } from './play/travel.ts'
import type { Night } from './play/night.ts'

const params = new URLSearchParams(location.search)
const ui = new Ui()
const store = {
  get(k: string) { try { return localStorage.getItem('titanic.' + k) } catch { return null } },
  set(k: string, v: string) { try { localStorage.setItem('titanic.' + k, v) } catch { /* private mode */ } },
}
type Mode = 'menu' | 'walk' | 'night'

async function start() {
  const canvas = document.getElementById('view') as HTMLCanvasElement
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }) as WebGL2RenderingContext | null
  if (!gl) return ui.fail('Dieser Browser unterstützt kein WebGL 2. Bitte einen aktuellen Browser verwenden.')
  const wish = params.get('q') ?? store.get('quality') ?? 'auto'
  const tier = (/^[0-3]$/.test(wish) ? +wish : detect(gl)) as Tier
  const q = makeQuality(tier)

  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = q.shadow > 0
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, 1, 0.08, 6000)
  const physics = new Physics(), world = new World(), mats = new Materials(renderer, q)
  scene.add(world.ship)
  const player = new Player(canvas, physics, world)
  const ctx: Ctx = {
    renderer, scene, camera, q, mats, physics, world, player, ui,
    pipeline: new Pipeline(renderer, q), sky: new Sky(), sea: new Sea(), people: new People(), sound: new Sound(), time: 0,
  }
  ctx.sky.init(ctx); ctx.sea.init(ctx); ctx.people.init(ctx)
  const gov = new Governor(q.minScale, () => ctx.pipeline.shed())
  let crowd: typeof import('./world/crowd.ts') | null = null
  let mode: Mode = 'menu', night: Night | null = null, last = 0, lastPlace = '', running = true

  const resize = () => {
    ctx.pipeline.resize(gov.scale)
    camera.aspect = innerWidth / innerHeight
    // Keep a useful horizontal view in portrait.
    camera.fov = Math.min(88, Math.max(62, (2 * Math.atan(Math.tan((52 * Math.PI) / 360) / camera.aspect) * 180) / Math.PI))
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize); resize()

  // ---- construction in slices ------------------------------------------------
  const queue: Generator<void>[] = [world.build(deck, ctx)]
  let total = 1, done = 0
  const work = (budget: number) => {
    const t = performance.now()
    while (queue.length && performance.now() - t < budget) if (queue[0].next().done) { queue.shift(); done++ }
  }

  // ---- menu view -------------------------------------------------------------
  const menuCam = (cam: T.PerspectiveCamera) => {
    const t = ctx.time * 0.012, tall = innerHeight > innerWidth
    const r = tall ? 330 : 205, a = 0.62 + Math.sin(t) * 0.16
    cam.position.set(60 + Math.cos(a) * r, 9 + Math.sin(t * 1.7) * 2, Math.sin(a) * r)
    cam.up.set(0, 1, 0); cam.lookAt(tall ? 18 : 6, tall ? 20 : 26, 0)
  }
  const toMenu = () => {
    crowd?.depopulate(); night?.stop(); mode = 'menu'
    player.freeze(true); player.camera = menuCam
    world.pose.trim = world.pose.heel = world.pose.sink = 0; world.extra = []; world.only = ['deck']
    shared.uFlash.value.setRGB(0, 0, 0)
    ctx.sky.set('dusk'); ctx.sea.speed = 1; ctx.sound.music(null)
    ui.goal(null); ui.hush(); ui.use(null); ui.mark(0, 0, false); ui.showMenu(true)
    gov.pause()
  }

  let entering = false
  const enter = async (m: 'walk' | 'night') => {
    if (entering) return
    entering = true
    ctx.sound.unlock()
    await interiors
    if (!world.allReady || queue.length) {
      ui.progress(0.02)
      while (queue.length) { work(28); ui.progress(done / total); await new Promise(r => setTimeout(r)) }
    }
    await compiled
    ui.progress(null)
    await ui.fade(true, 0.35)
    ui.showMenu(false)
    world.only = null; player.camera = null; mode = m; lastPlace = ''; ctx.sound.auto = m === 'walk'
    if (m === 'walk') {
      ctx.sky.set((params.get('time') as TimeOfDay) || 'day')
      player.place(world.spot(params.get('spot') ?? 'boat'))
      world.cull(player.pos, ctx)
      crowd ??= await import('./world/crowd.ts')
      crowd.populate(ctx)
      player.freeze(false)
      if (!store.get('seen')) {
        store.set('seen', '1')
        void ui.say('', matchMedia('(pointer:coarse)').matches ? 'Links gehen, rechts umsehen' : 'WASD gehen · Maus umsehen · E benutzen · Esc Menü', 6)
      }
    } else {
      const { Night } = await nightModule
      night ??= new Night()
      night.start(ctx, toMenu)
    }
    gov.pause(60)
    await ui.fade(false, 0.7)
    entering = false
  }

  // ---- the sheet -------------------------------------------------------------
  const pauseSheet = () => {
    if (mode === 'menu' || entering || (player.frozen && !night?.active)) return
    const was = player.frozen
    player.freeze(true); running = false; ctx.sound.pause(true)
    const groups = []
    if (mode === 'walk') {
      groups.push(
        { legend: 'Ort', options: PLACES.map(([value, label]) => ({ value, label })), pick: (v: string) => { ui.closeSheet(); void travel(ctx, v) } },
        { legend: 'Tageszeit', value: ctx.sky.time, options: [{ value: 'day', label: 'Tag' }, { value: 'dusk', label: 'Abend' }, { value: 'night', label: 'Nacht' }], pick: (v: string) => ctx.sky.set(v as TimeOfDay) },
      )
    }
    groups.push(
      { legend: 'Ton', value: ctx.sound.muted ? '0' : '1', options: [{ value: '1', label: 'An' }, { value: '0', label: 'Aus' }], pick: (v: string) => { ctx.sound.mute(v === '0'); store.set('mute', v === '0' ? '1' : '0') } },
      {
        legend: 'Grafik (lädt neu)', value: wish, options: [['auto', 'Auto'], ['0', 'Kompakt'], ['1', 'Mittel'], ['2', 'Hoch'], ['3', 'Ultra']].map(([value, label]) => ({ value, label })),
        pick: (v: string) => { store.set('quality', v); location.replace(location.pathname) },
      },
    )
    ui.sheet('Pause', groups, [{ label: 'Weiter', main: true, on: () => {} }, { label: 'Von Bord gehen', on: () => { void ui.fade(true, 0.3).then(() => { toMenu(); return ui.fade(false) }) } }], () => {
      running = true; ctx.sound.pause(false); gov.pause()
      if (mode !== 'menu') { player.freeze(was); if (!was) player.lock() }
    })
  }
  const PLACES: [string, string][] = [['boat', 'Bootsdeck'], ['bow', 'Bug'], ['bridge', 'Brücke'], ['stair', 'Freitreppe'], ['lounge', 'Salon'], ['dining', 'Speisesaal'], ['radio', 'Funkraum'], ['boiler', 'Kesselraum']]
  let target: ReturnType<World['pick']> = null
  const use = () => { if (!player.frozen && target) target.on() }
  player.onUse = use; ui.onUse = use; player.onMenu = pauseSheet
  player.onStep = s => ctx.sound.step(s)
  document.getElementById('open')!.onclick = pauseSheet
  document.getElementById('walk')!.onclick = () => { player.frozen = false; player.lock(); player.frozen = true; void enter('walk') }
  document.getElementById('night')!.onclick = () => { player.frozen = false; player.lock(); player.frozen = true; void enter('night') }
  if (store.get('mute') === '1') ctx.sound.mute(true)

  // ---- frame -----------------------------------------------------------------
  let lost = false
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  document.addEventListener('visibilitychange', () => { last = 0; gov.pause(); ctx.sound.pause(document.hidden || !running) })

  const frame = (now: number) => {
    requestAnimationFrame(frame)
    if (lost || document.hidden) return
    const ms = last ? now - last : 16
    last = now
    if (queue.length && !entering) work(mode === 'menu' ? 7 : 4)
    if (!running) return
    const dt = Math.min(ms / 1000, 0.05)
    ctx.time += dt; shared.uTime.value = ctx.time
    player.update(dt)
    night?.active && night.update(dt, ctx)
    world.applyPose()
    player.apply(camera, dt)
    camera.updateMatrixWorld()
    world.cull(player.pos, ctx)
    for (const z of world.zones.values()) if (z.ready && z.group.visible) z.zone.update?.(dt, ctx, z.builder)
    ctx.people.update(dt, ctx); ctx.sky.update(dt, ctx); ctx.sea.update(dt, ctx); ctx.sound.update(dt, ctx)
    if (mode !== 'menu' && !entering) {
      target = player.frozen ? null : world.pick(player.pos, player.dir.x, player.dir.z)
      ui.use(target ? (typeof target.label === 'string' ? target.label : target.label()) : null)
      const place = world.current !== 'deck' ? world.zones.get(world.current)!.zone.label : player.pos.x > 66.7 ? 'Vorschiff' : player.pos.y < 17.5 ? 'Promenadendeck' : 'Bootsdeck'
      if (place !== lastPlace) { if (mode === 'walk') ui.place(place); lastPlace = place }
    }
    ctx.pipeline.render(scene, camera)
    if (!queue.length && gov.frame(ms)) ctx.pipeline.resize(gov.scale)
  }

  toMenu()
  work(1e9)
  world.applyPose(); menuCam(camera); world.cull(player.pos, ctx)
  ctx.sky.update(0, ctx); ctx.sea.update(0, ctx)
  ctx.pipeline.render(scene, camera)
  canvas.classList.add('on')
  requestAnimationFrame(frame)
  performance.mark('titanic-menu')

  // ---- the rest arrives while the menu is on screen ----------------------------
  const nightModule = import('./play/night.ts')
  let compiled: Promise<unknown> = Promise.resolve()
  const interiors = import('./world/index.ts').then(({ rooms }) => {
    for (const z of rooms as Zone[]) queue.push(world.build(z, ctx))
    total = queue.length + done
    // Shaders are shared between rooms, so compiling the finished ship avoids hitches at doors.
    queue.push((function* () { compiled = renderer.compileAsync(world.ship, camera, scene).catch(() => {}) })())
    total++
  })
  // Development handle for tests and screenshots.
  ;(window as unknown as { titanic: unknown }).titanic = { ctx, enter, toMenu, gov, get mode() { return mode }, get ready() { return !queue.length && world.allReady }, get night() { return night } }
  if (params.has('spot') || params.has('play')) void enter(params.get('play') === 'night' ? 'night' : 'walk')
}
start().catch(e => { console.error(e); ui.fail('Das Schiff konnte nicht geladen werden. Bitte die Seite neu laden.') })
