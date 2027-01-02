import * as T from 'three'
import { Governor, detect, makeQuality, type Tier } from './core/quality.ts'
import { Materials, shared } from './core/materials.ts'
import { Physics } from './core/physics.ts'
import { Player } from './core/player.ts'
import { Pipeline } from './core/pipeline.ts'
import { ROOM } from './core/plan.ts'
import { World, type Built, type Ctx, type Zone } from './core/world.ts'
import { Ui } from './ui/ui.ts'
import { Sky, type TimeOfDay } from './world/sky.ts'
import { Sea } from './world/sea.ts'
import { People } from './world/people.ts'
import { Sound } from './play/sound.ts'
import { deck } from './world/deck.ts'
import { arrive, people, travel } from './play/travel.ts'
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
  if (!gl) return ui.fail('Dieser Browser unterstützt kein WebGL 2. Bitte einen aktuellen Browser verwenden.', false)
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

  // Everything finished goes to the GPU once, one zone per frame behind the menu.
  let cold: Built[] | null = null, warm = false
  const warmUp = () => {
    const z = cold?.shift()
    if (z) {
      const seen = [...world.zones.values()].filter(o => o !== z && o.group.visible), was = z.group.visible
      for (const o of seen) o.group.visible = false
      z.group.visible = true
      ctx.sea.visible = ctx.sky.visible = false
      ctx.pipeline.warm(scene, camera, z.group)
      ctx.sea.visible = ctx.sky.visible = true
      z.group.visible = was
      for (const o of seen) o.group.visible = true
    }
    warm = !cold?.length
  }

  // ---- menu view -------------------------------------------------------------
  const menuCam = (cam: T.PerspectiveCamera) => {
    const t = ctx.time * 0.012, tall = innerHeight > innerWidth
    const r = tall ? 330 : 205, a = 0.62 + Math.sin(t) * 0.16
    cam.position.set(60 + Math.cos(a) * r, 9 + Math.sin(t * 1.7) * 2, Math.sin(a) * r)
    cam.up.set(0, 1, 0); cam.lookAt(tall ? 18 : 6, tall ? 20 : 26, 0)
  }
  const toMenu = () => {
    crowd?.depopulate(); night?.stop(); world.switch(null, ctx); people(ctx, null); mode = 'menu'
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
    ui.progress(0.05)
    // Everything that comes over the network arrives before the picture goes dark.
    try {
      if (m === 'walk') crowd ??= (await Promise.all([import('./world/crowd.ts'), interiors]))[0]
      else await Promise.all([nightModule, interiors])
    } catch (e) {
      console.warn(e)
      entering = false
      return ui.fail('Laden fehlgeschlagen. Bitte die Verbindung prüfen und neu laden.')
    }
    if (!world.allReady || queue.length) {
      ui.progress(0.02)
      while (queue.length && !lost) { work(28); ui.progress(done / total); await new Promise(r => setTimeout(r)) }
    }
    await compiled
    while (!warm) { warmUp(); await new Promise(r => setTimeout(r)) }
    ui.progress(null)
    if (lost) return
    await ui.fade(true, 0.35)
    if (lost) return
    ui.showMenu(false)
    world.only = null; player.camera = null; mode = m; lastPlace = ''; ctx.sound.auto = m === 'walk'
    if (m === 'walk') {
      ctx.sky.set((params.get('time') as TimeOfDay) || 'day')
      crowd!.populate(ctx)
      await arrive(ctx, params.get('spot') ?? 'boat').catch(() => arrive(ctx, 'boat'))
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
    entering = false
    await ui.fade(false, 0.7)
  }

  // ---- the sheet -------------------------------------------------------------
  const pauseSheet = () => {
    if (ui.modal || mode === 'menu' || entering || (player.frozen && !night?.active)) return
    const was = player.frozen
    // Journeys start once the sheet has closed, so that the player stays frozen on the way.
    let go: (() => void) | null = null
    player.freeze(true); running = false; ctx.sound.pause(true)
    const groups = []
    if (mode === 'walk') {
      groups.push(
        { legend: 'Ort', options: PLACES.map(([value, label]) => ({ value, label })), pick: (v: string) => { go = () => void travel(ctx, v).then(() => player.lock()); ui.closeSheet() } },
        { legend: 'Tageszeit', value: ctx.sky.time, options: [{ value: 'day', label: 'Tag' }, { value: 'dusk', label: 'Abend' }, { value: 'night', label: 'Nacht' }], pick: (v: string) => ctx.sky.set(v as TimeOfDay) },
      )
    }
    groups.push(
      { legend: 'Ton', value: ctx.sound.muted ? '0' : '1', options: [{ value: '1', label: 'An' }, { value: '0', label: 'Aus' }], pick: (v: string) => { ctx.sound.mute(v === '0'); store.set('mute', v === '0' ? '1' : '0') } },
      {
        legend: 'Grafik (lädt neu)', value: wish, options: [['auto', 'Auto'], ['0', 'Kompakt'], ['1', 'Mittel'], ['2', 'Hoch'], ['3', 'Ultra']].map(([value, label]) => ({ value, label })),
        pick: (v: string) => {
          if (v === wish) return
          store.set('quality', v)
          location.replace(location.pathname + (store.get('quality') === v ? '' : '?q=' + v))
        },
      },
    )
    ui.sheet('Pause', groups, [{ label: 'Weiter', main: true, on: () => {} }, { label: 'Von Bord gehen', on: () => { go = () => void ui.fade(true, 0.3).then(() => { toMenu(); return ui.fade(false) }) } }], () => {
      running = !lost; ctx.sound.pause(lost); gov.pause()
      if (go) return go()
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
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); lost = true; running = false; ctx.sound.pause(true)
    // Usually the browser restores the context at once.
    setTimeout(() => {
      night?.stop(); ui.closeSheet(); player.freeze(true); mode = 'menu'
      ui.showMenu(true); void ui.fade(false, 0.2)
      ui.fail('Die Grafik wurde unterbrochen. Bitte neu laden.')
    }, 2000)
  })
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
    ui.tick(dt)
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
      const place = world.current === 'lounge' && player.pos.x > ROOM.lounge[1] ? 'A-Deck' : world.current !== 'deck' ? world.zones.get(world.current)!.zone.label : player.pos.x > 66.7 ? 'Vorschiff' : player.pos.y < 17.5 ? 'Promenadendeck' : 'Bootsdeck'
      if (place !== lastPlace) { if (mode === 'walk') ui.place(place); lastPlace = place }
    }
    if (!warm && cold && !entering) warmUp()
    ctx.pipeline.render(scene, camera)
    if (warm && gov.frame(ms)) ctx.pipeline.resize(gov.scale)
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
  const interiors = import('./world/index.ts').then(async ({ rooms }) => {
    await mats.prepare().catch(() => {})
    for (const z of rooms as Zone[]) queue.push(world.build(z, ctx))
    total = queue.length + done
    // Shaders are shared between rooms, so compiling the finished ship avoids hitches at doors.
    queue.push((function* () { compiled = renderer.compileAsync(scene, camera).catch(() => {}).then(() => { cold = [...world.zones.values()] }) })())
    total++
  })
  // A failure is reported when somebody wants to go aboard.
  interiors.catch(() => {}); nightModule.catch(() => {})
  // Development handle for tests and screenshots.
  ;(window as unknown as { titanic: unknown }).titanic = { ctx, enter, toMenu, gov, travel: (to: string) => travel(ctx, to), arrive: (to: string) => arrive(ctx, to), get mode() { return mode }, get ready() { return warm }, get night() { return night } }
  if (params.has('spot') || params.has('play')) void enter(params.get('play') === 'night' ? 'night' : 'walk')
  // Clicked before this script had arrived (see index.html).
  const early = (window as unknown as { early?: 'walk' | 'night' }).early
  if (early) void enter(early)
}
start().catch(e => { console.error(e); ui.fail('Das Schiff konnte nicht geladen werden. Bitte neu laden.') })
