import * as T from 'three'
import { Governor, detect, makeQuality, type Tier } from './core/quality.ts'
import { Materials, shared } from './core/materials.ts'
import { Physics } from './core/physics.ts'
import { Player } from './core/player.ts'
import { Pipeline } from './core/pipeline.ts'
import { ROOM } from './core/plan.ts'
import { World, type Built, type Ctx, type Zone } from './core/world.ts'
import { Ui, el, row } from './ui/ui.ts'
import { Sky, type TimeOfDay } from './world/sky.ts'
import { Sea } from './world/sea.ts'
import { People } from './world/people.ts'
import { Sound } from './play/sound.ts'
import { deck } from './world/deck.ts'
import { arrive, people, travel } from './play/travel.ts'
import type { Night } from './play/night.ts'
import type { Tour } from './tour/tour.ts'

const params = new URLSearchParams(location.search)
const ui = new Ui()
const store = {
  get(k: string) { try { return localStorage.getItem('titanic.' + k) } catch { return null } },
  set(k: string, v: string) { try { localStorage.setItem('titanic.' + k, v) } catch { /* private mode */ } },
}
type Mode = 'menu' | 'walk' | 'night' | 'film'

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
  let crowd: typeof import('./world/crowd.ts') | null = null, tour: Tour | null = null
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
    tour?.stop(); crowd?.depopulate(); night?.stop(); world.switch(null, ctx); people(ctx, null); mode = 'menu'
    player.freeze(true); player.camera = menuCam
    world.pose.trim = world.pose.heel = world.pose.sink = 0; world.extra = []; world.only = ['deck']
    shared.uFlash.value.setRGB(0, 0, 0)
    ctx.sky.set('dusk'); ctx.sea.speed = 1; ctx.sound.music(null)
    ui.goal(null); ui.hush(); ui.use(null); ui.mark(0, 0, false); ui.showMenu(true)
    gov.pause()
  }

  let entering = false
  const enter = async (m: 'walk' | 'night', then?: () => void) => {
    if (entering) return
    entering = true
    ctx.sound.unlock()
    ui.progress(0.05)
    // Everything that comes over the network arrives before the picture goes dark.
    try {
      if (m === 'walk') { const [c, t] = await Promise.all([import('./world/crowd.ts'), import('./tour/tour.ts'), interiors]); crowd ??= c; tour ??= new t.Tour(ctx) }
      else await Promise.all([nightModule, interiors])
    } catch (e) {
      console.warn(e)
      entering = false
      return ui.fail('Laden fehlgeschlagen. Bitte die Verbindung prüfen und neu laden.')
    }
    await booted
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
      ctx.sky.set((params.get('time') as TimeOfDay) || (store.get('time') as TimeOfDay) || 'day')
      crowd!.populate(ctx)
      if (params.has('spot')) { await arrive(ctx, params.get('spot')!).catch(() => arrive(ctx, 'boat')); await tour!.start(null) } else await tour!.start(params)
      player.freeze(false)
      if (!store.get('seen')) {
        store.set('seen', '1')
        void ui.say('', matchMedia('(pointer:coarse)').matches ? 'Links gehen, rechts umsehen' : 'WASD gehen · Maus umsehen · E benutzen · M Menü', 6)
      }
    } else {
      const { Night } = await nightModule
      night ??= new Night()
      night.start(ctx, toMenu)
    }
    gov.pause(60)
    entering = false
    await ui.fade(false, 0.7)
    then?.()
  }

  // ---- panels ----------------------------------------------------------------
  let frozen = true, pausing = false
  ui.onPanel = open => {
    if (open) { frozen = player.frozen; player.freeze(true); running = mode === 'menu'; return }
    running = !lost; if (pausing) { pausing = false; ctx.sound.pause(lost) }
    gov.pause()
    if (mode !== 'menu') { player.freeze(frozen); if (!frozen) player.lock() }
  }
  const seg = (legend: string, value: string, options: [string, string][], pick: (v: string) => void) => {
    const box = el('div.seg', {}, ...options.map(([v, label]) => el('button', { 'aria-pressed': String(v === value), onclick: (e: Event) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); pick(v) } }, label)))
    return el('fieldset', {}, el('legend', {}, legend), box)
  }
  const settings = (back: () => void) => void ui.panel('Einstellungen', root => root.append(
    seg('Grafik (lädt neu)', wish, [['auto', 'Auto'], ['0', 'Kompakt'], ['1', 'Mittel'], ['2', 'Hoch'], ['3', 'Ultra']], v => {
      if (v === wish) return
      tour?.keep(); store.set('quality', v)
      location.replace(location.pathname + (store.get('quality') === v ? '' : '?q=' + v))
    }),
    seg('Ton', ctx.sound.muted ? '0' : '1', [['1', 'An'], ['0', 'Aus']], v => { ctx.sound.mute(v === '0'); store.set('mute', v === '0' ? '1' : '0') }),
    seg('Blickgeschwindigkeit', store.get('sense') ?? '1', [['0.6', 'Langsam'], ['1', 'Normal'], ['1.6', 'Schnell']], v => { player.sense = +v; store.set('sense', v) }),
    seg('Bewegung', player.calm ? '1' : '0', [['0', 'Natürlich'], ['1', 'Ruhig']], v => { player.calm = v === '1'; store.set('calm', v) }),
    seg('Text', store.get('text') ?? '1', [['1', 'Normal'], ['1.25', 'Groß']], v => { textSize(v); store.set('text', v) }),
    seg('Karte in den Gängen', store.get('tour.map') === 'true' ? '1' : '0', [['0', 'Aus'], ['1', 'An']], v => store.set('tour.map', String(v === '1'))),
  ), back)
  const textSize = (v: string) => document.documentElement.style.setProperty('--text', v)
  textSize(store.get('text') ?? '1'); player.sense = +(store.get('sense') ?? 1) || 1
  player.calm = (store.get('calm') ?? (matchMedia('(prefers-reduced-motion:reduce)').matches ? '1' : '0')) === '1'
  const leaveShip = () => void ui.fade(true, 0.3).then(() => { toMenu(); return ui.fade(false) })
  const pauseSheet = () => {
    if (mode === 'film') { reel?.end(); return }
    if (ui.modal || mode === 'menu' || entering || (mode === 'walk' && tour?.extras.leavePhoto()) || (player.frozen && !night?.active)) return
    pausing = true; ctx.sound.pause(true)
    showPause()
  }
  const showPause = () => {
    const t = mode === 'walk' ? tour : null, quest = t?.quest
    void ui.panel('Pause', root => {
      root.append(el('button.b.main', { onclick: () => ui.leave() }, 'Weiter'))
      const list = el('div.list')
      if (t) {
        if (quest) list.append(row(quest.label(), 'Aktuelles Ziel beenden', () => ui.leave(() => t.cancel()), '×'))
        list.append(
          row('Deckplan', 'Jeden Raum suchen und besuchen', () => void t.plan(showPause)),
          row('Missionen', `${t.finished.size} von 12 Stempeln`, () => void t.books('missions', undefined, showPause)),
          row('Meine Reise', 'Vier Leben in acht Kapiteln', () => void t.books('roles', undefined, showPause)),
          row('Reisetagebuch', `${t.journal.done.length} Erlebnisse`, () => void t.books('journal', undefined, showPause)),
          row('Fotografieren', '', () => ui.leave(() => t.extras.startPhoto())),
        )
      } else for (const i of night?.menu?.() ?? []) list.append(row(i.label, '', i.on))
      list.append(row('Einstellungen', '', () => settings(showPause)))
      if (t) list.append(row('Spielstand', '', () => void t.books('saves', undefined, showPause)))
      list.append(row('Von Bord gehen', '', () => ui.leave(leaveShip)))
      if (t) root.append(seg('Tageszeit', ctx.sky.time, [['day', 'Tag'], ['dusk', 'Abend'], ['night', 'Nacht']], v => { ctx.sky.set(v as TimeOfDay); store.set('time', v) }))
      root.append(list)
      root.querySelector('button')!.focus()
    })
  }
  /** Everything else, from the menu. */
  const more = () => void ui.panel('Mehr', root => {
    const go = (f: (t: Tour) => void) => () => ui.leave(() => void enter('walk', () => f(tour!)))
    root.append(el('div.list', {},
      row('Missionen', 'Zwölf Aufgaben an Bord', go(t => void t.books('missions'))), row('Meine Reise', 'Vier Leben in acht Kapiteln', go(t => void t.books('roles'))),
      row('Deckplan', 'Zu jedem Raum auf zehn Decks', go(t => void t.plan())),
      row('Der Film', 'Die letzte Fahrt in achtzig Sekunden', () => ui.leave(() => void film())),
      row('Bilderrundgang', 'Ohne 3D, auch für sehr alte Geräte', () => { location.href = 'bilder.html' }), row('Rettungskarte', 'Die Boote und die Carpathia', () => { location.href = 'rettung.html' }),
      row('Einstellungen', '', () => settings(more))))
  })
  const film = async () => {
    if (entering) return
    ui.progress(0.05); ctx.sound.unlock()
    try { await booted; await interiors; while (queue.length) { work(28); ui.progress(done / total); await new Promise(r => setTimeout(r)) } await compiled; while (!warm) { warmUp(); await new Promise(r => setTimeout(r)) } } catch { return ui.fail('Laden fehlgeschlagen. Bitte die Verbindung prüfen und neu laden.') }
    const { Film } = await import('./tour/film.ts')
    ui.progress(null); await ui.fade(true, 0.35)
    ui.showMenu(false); mode = 'film'; reel = new Film(ctx, () => { reel = null; leaveShip() })
    await ui.fade(false, 0.7)
  }
  let reel: import('./tour/film.ts').Film | null = null
  let target: ReturnType<World['pick']> = null
  const use = () => {
    if (player.frozen) return
    if (tour?.extras.away) return tour.extras.use()
    const i = target
    if (i) { i.on(); if (mode === 'walk') tour?.used(i) }
  }
  player.hot = { KeyP: () => mode === 'walk' && tour?.extras.startPhoto(), KeyN: () => mode === 'walk' && void tour?.plan(), KeyJ: () => mode === 'walk' && void tour?.books('journal') }
  player.onUse = use; ui.onUse = use; player.onMenu = pauseSheet
  player.onStep = s => ctx.sound.step(s)
  document.getElementById('open')!.onclick = pauseSheet
  document.getElementById('more')!.onclick = more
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
    if (!running) { player.gamepad(0); return }
    const dt = Math.min(ms / 1000, 0.05)
    ui.tick(dt)
    ctx.time += dt; shared.uTime.value = ctx.time
    player.update(dt)
    night?.active && night.update(dt, ctx)
    reel?.update(dt)
    world.applyPose()
    player.apply(camera, dt)
    camera.updateMatrixWorld()
    world.cull(player.pos, ctx)
    for (const z of world.zones.values()) if (z.ready && z.group.visible) z.zone.update?.(dt, ctx, z.builder)
    ctx.people.update(dt, ctx); ctx.sky.update(dt, ctx); ctx.sea.update(dt, ctx); ctx.sound.update(dt, ctx)
    if (mode === 'walk' && !entering) tour?.update(dt)
    if (mode !== 'menu' && mode !== 'film' && !entering && !(mode === 'walk' && tour?.extras.away)) {
      target = player.frozen ? null : world.pick(player.pos, player.dir.x, player.dir.z)
      ui.use(target ? (typeof target.label === 'string' ? target.label : target.label()) : null)
      const place = world.current === 'lounge' && player.pos.x > ROOM.lounge[1] ? 'A-Deck' : world.current !== 'deck' ? world.zones.get(world.current)!.zone.label : player.pos.y > 25 ? 'Krähennest' : player.pos.x > 66.7 ? 'Vorschiff' : player.pos.x < -86 ? 'Achterdeck' : player.pos.y < 17.5 ? 'Promenadendeck' : 'Bootsdeck'
      if (place !== lastPlace) { if (mode === 'walk') ui.place(place); lastPlace = place }
    }
    if (!warm && cold && !entering) warmUp()
    ctx.pipeline.render(scene, camera)
    if (warm && gov.frame(ms)) ctx.pipeline.resize(gov.scale)
  }

  // The deck is built in slices, so that the buttons of the menu answer from the first moment.
  toMenu()
  const booted = (async () => {
    while (queue.length) { work(24); await new Promise(r => setTimeout(r)) }
    world.applyPose(); menuCam(camera); world.cull(player.pos, ctx)
    ctx.sky.update(0, ctx); ctx.sea.update(0, ctx)
    ctx.pipeline.render(scene, camera)
    canvas.classList.add('on')
    requestAnimationFrame(frame)
    performance.mark('titanic-menu')
  })()
  await booted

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
  ;(window as unknown as { titanic: unknown }).titanic = { ctx, enter, toMenu, gov, travel: (to: string) => travel(ctx, to), arrive: (to: string) => arrive(ctx, to), get mode() { return mode }, get ready() { return warm }, get night() { return night }, get tour() { return tour }, get target() { return target }, use }
  if (params.has('spot') || params.has('play')) void enter(params.get('play') === 'night' ? 'night' : 'walk')
  // Clicked before this script had arrived (see index.html).
  const early = (window as unknown as { early?: 'walk' | 'night' | 'more' }).early
  if (early === 'more') more(); else if (early) void enter(early)
  else if (['raum', 'ziel', 'kabine', 'weg', 'rundgang'].some(k => params.has(k))) void enter('walk')
  else if (params.has('reise')) void enter('walk', () => void tour!.books('roles'))
}
start().catch(e => { console.error(e); ui.fail('Das Schiff konnte nicht geladen werden. Bitte neu laden.') })
