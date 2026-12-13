import { minimap } from './minimap.ts'
import { mouseLook } from './mouseLook.ts'
import { mountFloorChart } from './floorChart.ts'
import { suiteInfo, suiteView } from './parlours.ts'
import { localBathTitle } from './bathStops.ts'
import { tourStops, type TourStop } from './tourStops.ts'
import { Navigator, markHere, type Mark } from './navigator.ts'
import { WatchRoute, wheel } from './watch.ts'
import { deckOnStairs, isFlight } from './landings.ts'
import { bindLetter, letterHTML } from './writingLetter.ts'
import { atCounter, Telegram } from './telegram.ts'
import { telegramPanel } from './telegramPanel.ts'
import './telegram.css'
import { menuHTML } from './menuCard.ts'
import { apartmentChart } from './deckChart.ts'
import { roomSide } from './fitout.ts'
import {
  code,
  footprint,
  hallDeck,
  hallId,
  hallTitle,
  layouts,
  nameOf,
  roomByKey,
  rooms,
  boilerRooms,
  trunks,
  halfLength,
  berths,
} from './manifest.ts'
import { cutaway, encounter } from './encounters.ts'
import { initIcons, icon } from './icons.ts'
import { decks, places, place, adjacent } from './catalog.ts'
import { duration } from './sequence.ts'
import { audio, init } from './voyage.ts'
import { preferences, readLocal, saveLocal, checkpoint, savedView, type SavedView } from './preferences.ts'

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as E
const canvas = $<HTMLCanvasElement>('world'),
  dialog = document.querySelector('dialog')!,
  scrub = $<HTMLInputElement>('scrub')
const drawMap = minimap($<HTMLButtonElement>('minimap'))
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const controls = preferences(readLocal('settings'), reducedMotion.matches)
audio.enabled = controls.sound
const transcript: { name: string; opening: string }[] = []
const qa = import.meta.env.DEV && new URLSearchParams(location.search).has('test')
let world: Awaited<ReturnType<typeof init>> | undefined
let route: Navigator | undefined
const telegram = new Telegram()
const marks: Mark[] = []
let active = '',
  previous = 'boat',
  loading = false,
  menuDeck = 0,
  toast = 0,
  tip = 0,
  filmButtons = 0
const onTour = () => active !== '' && active !== 'film'
const walking = () => onTour() && active !== 'orbit' && !dialog.open
const mouse = mouseLook(
  canvas,
  $('hud'),
  walking,
  (dx, dy, touch) => {
    if (!world || !onTour() || dialog.open) return
    const p = world.state.view
    const scale = controls.sensitivity * (touch ? 0.006 : mouse.locked() ? 0.0023 : 0.004)
    p.yaw -= dx * scale
    p.pitch = Math.max(-1.4, Math.min(1.4, p.pitch - dy * scale * (active === 'orbit' ? -1 : 1)))
  },
  () => {
    world?.state.keys.clear()
    if (document.hasFocus()) notice('Maus frei · Ins Bild klicken zum Umsehen')
  },
)
let restoreMouse = false
let speechTimer = 0,
  suggested = ''
function silence() {
  clearTimeout(speechTimer)
  suggested = ''
  $('speech').hidden = true
}
function speak(role: string) {
  const talk = encounter(active, role, controls.night)
  announce(talk.name, talk.opening, talk.answer, talk.target)
}
function announce(name: string, opening: string, answer = '', target = '') {
  clearTimeout(speechTimer)
  if (transcript[0]?.opening !== opening) transcript.unshift({ name, opening })
  if (transcript.length > 30) transcript.pop()
  $('tip').classList.remove('show')
  $('status').classList.remove('show')
  $('speaker').textContent = name
  $('words').textContent = opening
  $('follow').hidden = !target
  $('follow').textContent = target ? 'T · ' + answer : ''
  suggested = target
  $('speech').hidden = false
  $('meet').hidden = true
  speechTimer = window.setTimeout(silence, controls.readingTime * Math.max(5800, 1100 + opening.length * 61))
}
const query = new URLSearchParams(location.search)
const token = (s: string) =>
  s
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/[ ·.-]/g, '')
const requestedCabin = query
  .get('kabine')
  ?.toUpperCase()
  .replace(/[ .-]/g, '')
  .replace(/^([A-G])(\d)$/, '$10$2')
const roomsByLink = new Map([
  ['bibliothek', 'library'],
  ['bruecke', 'bridge'],
  ['ruderhaus', 'bridge'],
  ['gymnastik', 'gym'],
  ['bootsdeck', 'boat'],
  ['promenade', 'promenade'],
  ['salon', 'lounge'],
  ['schreibzimmer', 'writing'],
  ['rauchsalon', 'smoking'],
  ['veranda', 'veranda'],
  ['empfang', 'reception'],
  ['speisesaal', 'dining'],
  ['schwimmbad', 'pool'],
  ['bad', 'bath'],
  ['maschinenraum', 'engine'],
  ['restaurant', 'restaurant'],
  ['paris', 'paris'],
  ['cafeparisien', 'paris'],
  ['zweiteklasse', 'second'],
  ['dritteklasse', 'third'],
  ['scotlandroad', 'road'],
  ['funkraum', 'wireless'],
  ['marconi', 'wireless'],
  ['zahlmeister', 'purser'],
  ['schiffspost', 'mail'],
  ['post', 'mail'],
  ['vorraete', 'store'],
  ['mannschaft', 'berths'],
  ['mehrbettkabinen', 'steerage'],
])
const watchTour = token(query.get('weg') ?? '') === 'bruecke'
const roomQuery = watchTour ? 'bruecke' : token(query.get('raum') ?? '')
const boilerEntry = boilerRooms.find((c) => token(c.title) === roomQuery)
const direct = boilerEntry?.target ?? roomsByLink.get(roomQuery)
if (watchTour) document.querySelector('#home [data-action=tour]')!.textContent = 'Brückenrundgang starten'
else if (direct)
  document.querySelector('#home [data-action=tour]')!.textContent =
    (roomQuery === 'ruderhaus'
      ? 'Ruderhaus'
      : (boilerEntry?.title ?? (direct === 'dining' ? 'Speisesaal' : place(direct).title))) + ' betreten'
const entry = query.get('treppe')?.toUpperCase()
const stairEntry = rooms.find(
  (c) => c.target === 'stairs' && (c.deck === 0 ? 'BOOT' : decks[c.deck][0]) === entry,
)
if (stairEntry)
  document.querySelector('#home [data-action=tour]')!.textContent = 'Freitreppe · ' + decks[stairEntry.deck]
const matches = direct || !roomQuery ? [] : rooms.filter((c) => !c.target && token(c.title) === roomQuery)
const destination =
  rooms.find((c) => c.number && code(c) === requestedCabin) ?? (matches.length === 1 ? matches[0] : undefined)
if (destination)
  document.querySelector('#home [data-action=tour]')!.textContent =
    (destination.number ? code(destination) : destination.title) + ' betreten'
initIcons()
const actionButtons = (action: string, symbol: string, label: string) => {
  document.querySelectorAll<HTMLButtonElement>('[data-action="' + action + '"]').forEach((b) => {
    b.innerHTML = icon(symbol)
    b.title = label
    b.ariaLabel = label
  })
}
function apply() {
  controls.sound = audio.enabled
  saveLocal('settings', controls)
  audio.volume(controls.ambience, controls.effects)
  $('speech').style.setProperty('--reading-size', String(controls.textSize))
  if (world) {
    redraw = true
    const resize = world.state.high !== controls.high
    Object.assign(world.state, controls)
    if (resize) world.resize()
  }
  actionButtons('day', controls.night ? 'sun' : 'moon', controls.night ? 'Zum Tag (N)' : 'Zur Nacht (N)')
  actionButtons(
    'sound',
    audio.enabled ? 'volume' : 'mute',
    audio.enabled ? 'Ton ausschalten' : 'Ton einschalten',
  )
}
function notice(msg: string) {
  $('status').textContent = msg
  $('status').classList.add('show')
  clearTimeout(toast)
  toast = window.setTimeout(() => $('status').classList.remove('show'), 3100)
}
function visibility() {
  silence()
  if (!walking()) mouse.release()
  $('home').classList.remove('sailing')
  $('home').hidden = !!active
  $('hud').hidden = !onTour()
  $('cinema').hidden = active !== 'film'
  $('end').hidden = true
  $('fade').style.opacity = '0'
  $('world').style.visibility = active ? 'visible' : 'hidden'
  clearTimeout(filmButtons)
  $('cinema').classList.remove('show')
  $('tip').classList.remove('show')
  $('guide').hidden = true
  $('spray').style.opacity = '0'
  $('meet').hidden = true
  $('status').classList.remove('show')
  if (active !== 'film') canvas.style.cursor = ''
}
let lastPosition = savedView(readLocal('view'))
let savedAt = 0
function updateContinue() {
  const button = $('continue')
  button.hidden = !lastPosition
  if (lastPosition) button.textContent = 'Fortsetzen · ' + lastPosition.label
}
updateContinue()
function storePosition() {
  if (!world || !onTour() || active === 'orbit') return
  const s = world.state,
    p = s.view
  if (
    s.id !== active ||
    s.swimming ||
    s.climbing ||
    s.stride.airborne ||
    s.floor.threshold ||
    !s.floor.clear(p.x, p.z)
  )
    return
  const mark = markHere(active, p, s.current, s.floor.tier, s.compartment)
  if (!mark) return
  if (
    lastPosition?.id === active &&
    lastPosition.tier === mark.tier &&
    lastPosition.x === p.x &&
    lastPosition.z === p.z &&
    lastPosition.yaw === p.yaw &&
    lastPosition.pitch === p.pitch
  )
    return
  lastPosition = checkpoint(mark, p)
  saveLocal('view', lastPosition)
}
window.addEventListener('pagehide', storePosition)
function back(end = false) {
  storePosition()
  updateContinue()
  if (active === 'wireless') leaveRadio()
  dialog.close()
  active = ''
  route = undefined
  if (world) {
    audio.update('', world.state.time, false, true)
    world.state.id = ''
    world.state.keys.clear()
    world.state.paused = false
  }
  visibility()
  if (end) {
    $('home').hidden = true
    $('end').hidden = false
  }
}
function showPanel(key: string, html: string) {
  if (!dialog.open) {
    restoreMouse = mouse.locked()
    mouse.release()
    silence()
  }
  dialog.classList.toggle('camera-panel', key === 'settings' && onTour())
  dialog.classList.toggle('plan', key === 'map')
  $('inner').innerHTML = html
  if (!dialog.open) dialog.showModal()
  if (world) {
    world.state.keys.clear()
    world.state.paused = true
  }
}
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    if (world && active !== 'film') world.state.paused = false
    if (restoreMouse) mouse.capture()
    restoreMouse = false
  }
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
})
const heading = (s: string, h: string) => '<small>' + s + '</small><h2 id="modalTitle">' + h + '</h2>'
function planDrawing(d: number) {
  const cells = layouts[d],
    end = halfLength[d],
    point = world && hallDeck(active) === d ? world.state.view : undefined
  return (
    '<svg class="outline" viewBox="-115 -15 230 30" aria-label="Grundriss mit Treppen und Standort">' +
    '<rect x="' +
    -end +
    '" y="-12" width="' +
    2 * end +
    '" height="24" rx="2" fill="#254157"/>' +
    cells
      .filter((c) => c.kind)
      .map((c) => {
        const { left, low, high } = footprint(c)
        const fill = c.kind === 'gate' ? '#f2c886' : c.number ? '#88a8bc' : '#57778a'
        return `<rect data-keyroom="${c.key}" x="${left + c.w * 0.04}" y="${low}" width="${c.w * 0.92}" height="${high - low}" fill="${fill}"><title>${nameOf(c)}</title></rect>`
      })
      .join('') +
    trunks
      .map(
        (x) =>
          '<rect x="' +
          (x - 3) +
          '" y="-3" width="6" height="6" fill="#d0a35f"/><path stroke="#322616" stroke-width=".44" d="M' +
          (x - 2) +
          ' -2h4m-4 2h4m-4 2h4"/>',
      )
      .join('') +
    (point
      ? '<circle cx="' +
        point.x +
        '" cy="' +
        point.z +
        '" r="1.8" fill="#ff6747" stroke="white" stroke-width=".58"/>'
      : '') +
    '</svg>'
  )
}
function map() {
  const nav = decks
    .map(
      (d, i) =>
        '<button data-deck="' + i + '" class="' + (menuDeck === i ? 'active' : '') + '">' + d + '</button>',
    )
    .join('')
  const count = berths[menuDeck]
  const current = onTour() ? world?.state.current : undefined
  const here =
    world && current?.area && current.deck === menuDeck ? apartmentChart(current, world.state.view) : ''
  const canWalk = onTour() && active !== 'orbit' && !world?.state.swimming && !world?.state.climbing
  const stairDeck = active === 'stairs' ? deckOnStairs(world!.state.floor.tier) : -1
  const roomButton = (c: (typeof rooms)[number], title: string) =>
    '<div class="destination"><button data-room="' +
    c.key +
    '">' +
    title +
    '</button>' +
    (canWalk &&
    current?.key !== c.key &&
    (c.target !== active || (active === 'stairs' && c.deck !== stairDeck))
      ? '<button data-walk="' +
        c.key +
        '" aria-label="Zu Fuß zu ' +
        nameOf(c) +
        '">' +
        icon('compass') +
        'Zu Fuß</button>'
      : '') +
    '</div>'
  const selected = route
    ? '<button class="stop-route" data-action="cancelroute">' +
      icon('compass') +
      ' Weg beenden · ' +
      (route.mark?.label ?? nameOf(route.goal)) +
      '</button>'
    : ''
  const saved = canWalk
    ? '<div class="pins"><button data-action="floorchart">' +
      icon('map') +
      ' Freies Ziel wählen</button><button data-action="pin">' +
      icon('compass') +
      ' Standort merken</button><button data-action="wire">' +
      icon('book') +
      (telegram.text ? ' Mein Telegramm' : ' Funktelegramm aufgeben') +
      '</button><button data-action="watch">' +
      icon('compass') +
      ' Brückenrundgang</button>' +
      marks
        .map(
          (m, i) =>
            '<span><button data-seek="' +
            i +
            '" title="Zu Fuß zur Markierung">' +
            (i + 1) +
            ' · ' +
            m.label +
            icon('right') +
            '</button><button data-unpin="' +
            i +
            '" aria-label="Markierung entfernen">' +
            icon('close') +
            '</button></span>',
        )
        .join('') +
      '</div>'
    : ''
  const list = places
    .filter((p) => p.deck === menuDeck && p.id !== 'suite')
    .map((p) => {
      const to = layouts[menuDeck].find((c) => c.target === p.id)
      return (
        '<div class="destination"><button data-place="' +
        p.id +
        '" class="' +
        (p.id === active ? 'current' : '') +
        '">' +
        p.title +
        icon('right') +
        '</button>' +
        (canWalk && to && p.id !== active
          ? '<button data-walk="' +
            to.key +
            '" aria-label="Zu Fuß zu ' +
            p.title +
            '">' +
            icon('compass') +
            'Zu Fuß</button>'
          : '') +
        '</div>'
      )
    })
    .join('')
  const stairGate = layouts[menuDeck].find((c) => c.target === 'stairs' && menuDeck !== 1)
  const parlours =
    (stairGate ? roomButton(stairGate, stairGate.title) : '') +
    layouts[menuDeck]
      .filter((c) => c.area === 'salon')
      .sort((a, b) => a.number - b.number)
      .map((c) => roomButton(c, code(c) + ' · Parlour Suite ' + (c.side === 1 ? 'Steuerbord' : 'Backbord')))
      .join('')
  showPanel(
    'map',
    heading('Deckplan · 10 Ebenen', decks[menuDeck]) +
      (menuDeck === 0 && !active ? cutaway(menuDeck) : planDrawing(menuDeck)) +
      here +
      selected +
      saved +
      '<div class="chart"><nav>' +
      nav +
      '</nav><div class="list"><button class="enterdeck" data-place="' +
      hallId(menuDeck) +
      '">Gang betreten' +
      (count ? ' · ' + count + ' Kabinen' : '') +
      icon('right') +
      '</button><input id="finder" placeholder="Raum oder Kabinennummer suchen" aria-label="Raum auf allen Decks suchen"><div class="list" id="found"></div><div class="list" id="featured">' +
      parlours +
      list +
      '</div><details id="index"><summary>Alle Räume auf diesem Deck</summary><div class="list" id="directory"></div></details></div></div><button class="inline" data-action="orbit">' +
      icon('orbit') +
      'Schiff von außen</button>',
  )
  const button = (c: (typeof rooms)[number]) =>
    roomButton(
      c,
      nameOf(c) +
        '<span>' +
        (c.area && !c.number
          ? 'Suite ' + code(layouts[c.deck].find((a) => a.side === c.side && a.area === 'salon')!)
          : decks[c.deck]) +
        '</span>',
    )
  const pointButton = (point: TourStop) =>
    '<div class="destination"><button data-point="' +
    point.index +
    '">' +
    point.name +
    '<span>' +
    point.goal.title +
    ' · ' +
    decks[point.goal.deck] +
    '</span></button>' +
    (canWalk
      ? '<button data-walk="' +
        point.goal.key +
        '" data-stop="' +
        point.index +
        '" aria-label="Zu Fuß zu ' +
        point.name +
        '">' +
        icon('compass') +
        'Zu Fuß</button>'
      : '') +
    '</div>'
  const sort = (a: (typeof rooms)[number], b: (typeof rooms)[number]) =>
    nameOf(a).localeCompare(nameOf(b), 'de', { numeric: true })
  $('directory').innerHTML =
    rooms
      .filter((c) => c.deck === menuDeck)
      .sort(sort)
      .map(button)
      .join('') +
    tourStops
      .filter((r) => r.goal.deck === menuDeck)
      .map(pointButton)
      .join('')
  $<HTMLInputElement>('finder').oninput = () => {
    const q = token($<HTMLInputElement>('finder').value)
    const points = tourStops.filter(
      (r) =>
        token(r.name + ' ' + r.goal.title + ' ' + decks[r.goal.deck]).includes(q) ||
        token(r.goal.title + ' ' + r.name).includes(q),
    )
    const exact = points.filter((r) => token(r.name).startsWith(q))
    const more = points.filter((r) => !exact.includes(r))
    $('featured').hidden = $('index').hidden = !!q
    $('found').innerHTML = q
      ? exact.map(pointButton).join('') +
          rooms
            .filter((c) => token(nameOf(c) + ' ' + decks[c.deck]).includes(q))
            .sort(sort)
            .map(button)
            .join('') +
          more.map(pointButton).join('') || '<p>Kein Treffer</p>'
      : ''
  }
  $('inner')
    .querySelectorAll<SVGRectElement>('[data-keyroom]')
    .forEach((r) => (r.onclick = () => jumpTo(r.dataset.keyroom!)))
}
function jumpTo(key: string) {
  const c = roomByKey.get(key)!
  void go(c.target === 'stairs' ? 'stairs' : hallId(c.deck), key)
}
function settings() {
  const sliders = [
    'lens',
    'movement',
    'exposure',
    'sharpness',
    'vignette',
    'ambience',
    'effects',
    'textSize',
    'readingTime',
  ] as const
  const slider = (id: (typeof sliders)[number], name: string, min = 0, max = 1) =>
    '<label>' +
    name +
    '<input type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    (id === 'exposure' ? '.1' : '.02') +
    '" id="' +
    id +
    '" value="' +
    controls[id] +
    '"></label>'
  showPanel(
    'settings',
    heading('R.M.S. Titanic', 'Kamera & Licht') +
      slider('exposure', 'Belichtung <output id="ev"></output>', -1.5, 1.5) +
      slider('lens', 'Weitwinkelobjektiv') +
      slider('vignette', 'Randabdunklung') +
      slider('movement', 'Körperbewegung') +
      slider('sharpness', 'Schärfe') +
      '<label>Lichtstrahlen<input type="checkbox" id="shafts" ' +
      (controls.shafts ? 'checked' : '') +
      '></label>' +
      '<label>Ton<input type="checkbox" id="volume" ' +
      (audio.enabled ? 'checked' : '') +
      '></label>' +
      '<label>Bildqualität<select id="quality"><option value="1">Auto · 60 FPS</option><option value="2">Maximal</option><option value="0">Sparsam</option></select></label>' +
      '<label>Tageszeit<select id="light"><option>Tag</option><option>Nacht</option></select></label>' +
      '<label>Sicht auf See<select id="mist"><option>Klar</option><option>Dunst</option><option>Nebel</option></select></label>' +
      '<label>Blickempfindlichkeit<input type="range" min=".3" max="2" value="' +
      controls.sensitivity +
      '" step=".1" id="sense"></label>' +
      '<details id="access"><summary>Ton &amp; Untertitel</summary>' +
      slider('ambience', 'Meer, Wind & Maschinen') +
      slider('effects', 'Schritte & Aktionen') +
      slider('textSize', 'Schriftgröße', 0.8, 1.6) +
      slider('readingTime', 'Lesedauer', 0.8, 2) +
      '<p id="textSample">Willkommen an Bord der Titanic.</p>' +
      (onTour() ? '<button class="inline" data-action="history">Gespräche nachlesen · J</button>' : '') +
      '</details>' +
      '<button class="inline" data-action="full">' +
      icon('expand') +
      'Vollbild</button>' +
      (onTour() ? '<button class="inline" data-action="resume">Weiter</button>' : ''),
  )
  const options = () => {
    $('ev').textContent = controls.exposure.toFixed(1).replace('.', ',') + ' EV'
    $('textSample').style.fontSize = controls.textSize + 'em'
    for (const id of ['shafts', 'sharpness', 'lens', 'vignette'])
      $<HTMLInputElement>(id).disabled = !controls.high
  }
  options()
  for (const id of sliders) {
    $(id).oninput = () => {
      controls[id] = $<HTMLInputElement>(id).valueAsNumber
      options()
      apply()
    }
  }
  $('shafts').onchange = () => {
    controls.shafts = $<HTMLInputElement>('shafts').checked
    apply()
  }
  $<HTMLSelectElement>('quality').value = controls.high ? (controls.adaptive ? '1' : '2') : '0'
  $<HTMLSelectElement>('light').selectedIndex = +controls.night
  $<HTMLSelectElement>('mist').selectedIndex = controls.haze
  $('volume').onchange = () => {
    audio.mute(!$<HTMLInputElement>('volume').checked)
    apply()
  }
  $('quality').onchange = () => {
    const value = $<HTMLSelectElement>('quality').value
    controls.high = value !== '0'
    controls.adaptive = value === '1'
    options()
    apply()
  }
  $('light').onchange = () => {
    controls.night = !!$<HTMLSelectElement>('light').selectedIndex
    apply()
  }
  $('mist').onchange = () => {
    controls.haze = $<HTMLSelectElement>('mist').selectedIndex
    apply()
  }
  $('sense').oninput = () => {
    controls.sensitivity = Number($<HTMLInputElement>('sense').value)
    apply()
  }
}
function screenError(err: unknown) {
  console.error(err)
  showPanel(
    'error',
    heading('R.M.S. Titanic', 'Ansicht nicht verfügbar') +
      '<p id="err"></p><button class="inline" data-action="reload">Erneut laden</button>',
  )
  $('err').textContent = String(err).includes('WebGL')
    ? 'Für das 3D-Modell wird WebGL 2 benötigt. Bitte prüfe die Hardwarebeschleunigung im Browser.'
    : String(err)
}
function progress(value: number, stage: string) {
  $('loadingStage').textContent = stage
  $('percent').textContent = value + ' %'
  $<HTMLProgressElement>('progress').value = value
}
let starting: ReturnType<typeof init> | undefined
let hasEntered = false
async function loadShip() {
  if (world) return world
  if (!starting) {
    progress(6, 'Materialien und Himmel')
    starting = init(canvas, () => back(true), progress)
  }
  try {
    const ready = await starting
    if (!world) {
      progress(94, 'Erste Ansicht')
      world = ready
      apply()
    }
    return ready
  } finally {
    starting = undefined
  }
}
let motion = true
let menuTime = 0,
  previousFrame = 0,
  menuError = false,
  redraw = false
window.addEventListener('resize', () => {
  redraw = true
})
function motionButton() {
  actionButtons('motion', motion ? 'pause' : 'play', motion ? 'Animation anhalten' : 'Animation abspielen')
}
function menuFrame(now: number) {
  if (
    document.hidden ||
    loading ||
    dialog.open ||
    $('home').hidden ||
    (!motion && !redraw && $('home').classList.contains('sailing')) ||
    menuError
  ) {
    previousFrame = 0
    return
  }
  if (!world) {
    if (!starting)
      void loadShip().catch((err) => {
        menuError = true
        $('busy').hidden = true
        screenError(err)
      })
    return
  }
  if (previousFrame && now - previousFrame < 31) return
  redraw = false
  if (motion) menuTime += Math.min(0.1, (now - (previousFrame || now)) * 0.001)
  previousFrame = now
  world.arrival(menuTime, reducedMotion.matches)
  if (!$('home').classList.contains('sailing')) {
    progress(100, 'Bereit')
    $('busy').hidden = true
    canvas.style.visibility = 'visible'
    $('home').classList.add('sailing')
  }
}
async function go(id: string, key?: string, stop?: TourStop | SavedView) {
  if (loading) return
  if (active === 'wireless') leaveRadio()
  dialog.close()
  loading = true
  audio.wake()
  const first = !hasEntered
  if (!world) $('busy').hidden = false
  try {
    if (!world) {
      await new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())))
      world = await loadShip()
    }
    hasEntered = true
    if (qa) Object.assign(window, { qa: { world, go, places, audio } })
    route = undefined
    world.start(id, key ? roomByKey.get(key) : undefined)
    if (
      stop &&
      stop.id === id &&
      (!('key' in stop) || stop.tier === world.state.floor.tier) &&
      world.state.floor.clear(stop.x, stop.z)
    ) {
      const { x, z, yaw } = stop
      Object.assign(world.state.view, {
        x,
        z,
        yaw,
        pitch: stop.pitch ?? -0.09,
      })
    }
    active = world.state.id
    visibility()
    if (walking()) mouse.capture()
    if (id === 'film') {
      scrub.value = '0'
      $('fade').style.opacity = '1'
      canvas.style.cursor = 'none'
      actionButtons('pause', 'pause', 'Pause')
    } else {
      const orbit = id === 'orbit',
        p = place(id)
      if (!orbit) {
        previous = id
        menuDeck = hallDeck(id) >= 0 ? hallDeck(id) : p.deck
      }
      $('location').textContent = orbit ? 'Außenansicht' : p.title
      $('deck').textContent = orbit || id === 'boat' ? 'R.M.S. Titanic' : decks[p.deck]
      $('read').innerHTML = icon(orbit ? 'compass' : 'book') + (orbit ? 'An Bord' : 'Rauminfo')
      if (first || orbit) {
        $('tip').textContent = orbit
          ? 'Ziehen zum Drehen · Mausrad zum Zoomen'
          : mouse.available()
            ? 'WASD gehen · R Aktion · L Kamera & Licht · Esc Maus frei'
            : 'Ziehen zum Umsehen · R Aktion'
        $('tip').classList.add('show')
        clearTimeout(tip)
        tip = window.setTimeout(() => $('tip').classList.remove('show'), 5500)
      }
    }
  } catch (err) {
    screenError(err)
  } finally {
    $('busy').hidden = true
    loading = false
  }
}
function reveal() {
  if (active !== 'film') return
  $('cinema').classList.add('show')
  canvas.style.cursor = 'default'
  clearTimeout(filmButtons)
  if (!world?.state.paused)
    filmButtons = window.setTimeout(() => {
      $('cinema').classList.remove('show')
      canvas.style.cursor = 'none'
    }, 2100)
}
function remember(pin: Mark) {
  const old = marks.findIndex(
    (m) =>
      m.id === pin.id &&
      (m.id !== 'boilers' || m.goal.key === pin.goal.key) &&
      m.tier === pin.tier &&
      m.room === pin.room &&
      Math.hypot(pin.x - m.x, pin.z - m.z) < 0.46,
  )
  if (old >= 0) marks.splice(old, 1)
  marks.unshift(pin)
}
function floorChart() {
  showPanel(
    'map',
    heading('Rundgang · Grundriss', 'Freies Ziel wählen') +
      '<div id="ground"><div class="tools"><select aria-label="Bereich wählen"></select><button data-zoom="0.001" aria-label="Ganzen Grundriss zeigen">' +
      icon('expand') +
      '</button><button data-zoom="0.5" aria-label="Verkleinern">−</button><button data-zoom="2" aria-label="Vergrößern">+</button></div>' +
      '<canvas width="1600" height="792" aria-label="Grundriss mit Position und Blickrichtung"></canvas>' +
      '<div class="legend"><span>Standort</span><span>Ziel</span><span>Mausrad zum Zoomen · Ziehen zum Verschieben</span></div>' +
      '<output aria-live="polite"></output><div class="tools"><button data-action="map">' +
      icon('left') +
      ' Deckplan</button><button data-remember>Punkt merken</button><button data-follow>' +
      icon('compass') +
      ' Zu Fuß</button></div></div>',
  )
  dialog.scrollTop = 0
  mountFloorChart($('ground'), world!.state, (mark, store) => {
    if (store) remember(mark)
    else route = new Navigator(mark.goal, mark)
    dialog.close()
    notice((store ? 'Punkt gemerkt · ' : 'Zu Fuß zu ') + mark.label)
  })
}
async function beginTour() {
  if (watchTour) {
    await go('bridge', undefined, wheel)
    if (world && onTour()) route = new WatchRoute()
    return
  }
  const aim = token(query.get('blick') ?? (roomQuery === 'ruderhaus' ? roomQuery : ''))
  if (destination) {
    const c = destination
    await go(c.target || hallId(c.deck), c.key)
    if (world && !c.target) {
      if (c.area) Object.assign(world.state.view, suiteView(c, query.get('blick') ?? ''))
      else {
        const mirror = aim === 'spiegel' && c.kind === 'class1'
        Object.assign(world.state.view, {
          x: c.x,
          z: c.z + c.dir * (mirror ? 0.79 : 0.55),
          yaw: mirror ? (c.dir * roomSide(c) * Math.PI) / 2 : c.dir === 1 ? Math.PI : 0,
          pitch: mirror ? -0.246 : -0.211,
        })
      }
    }
  } else if (stairEntry) {
    await go('stairs', stairEntry.key)
    if (world && stairEntry.deck === 4 && aim === 'empfang')
      Object.assign(world.state.view, {
        x: 0.05,
        z: 2.38,
        yaw: Math.PI,
        pitch: -0.088,
      })
  } else {
    const point = tourStops.find(
      (stop) => stop.id === direct && (!boilerEntry || stop.goal === boilerEntry) && token(stop.name) === aim,
    )
    await go(direct ?? 'boat', boilerEntry?.key, point)
  }
  const target = token(query.get('ziel') ?? '')
  if (!target || !world || !onTour()) return
  if (target === 'telegramm' || target === 'funktelegramm') {
    walkTelegram()
    return
  }
  const point = tourStops.find((q) => token(q.name) === target)
  const goal =
    point?.goal ??
    rooms.find(
      (c) =>
        (c.number && token(code(c)) === target) ||
        token(nameOf(c)) === target ||
        (c.target && c.target === roomsByLink.get(target) && (c.target !== 'third' || c.deck === 6)),
    )
  if (goal) {
    route = new Navigator(goal, point)
    notice('Fußweg zu ' + (point?.name ?? nameOf(goal)))
  }
}
function wirePanel() {
  showPanel('wire', telegramPanel(telegram))
  if (telegram.text) $('wire-body').textContent = telegram.text
}
function walkTelegram() {
  const target = telegram.next
  if (!target) return
  route = new Navigator(target.goal, target)
  dialog.close()
  notice('Telegramm · ' + target.label + ' · G für Details')
}
function takeTelegram(note: string) {
  if (!telegram.take(note)) return
  audio.tone(2850, 490, 0.13, 0.21, true)
  walkTelegram()
}
function wireAction() {
  const s = world?.state
  if (!s) return
  if (active === 'purser' && telegram.stage === 'purser' && atCounter(s.view) && !s.action)
    return 'Telegramm abstempeln lassen'
  if (active === 'wireless' && telegram.stage === 'wireless' && s.action?.kind === 'morse')
    return 'Eigenes Telegramm morsen'
}
function leaveRadio() {
  audio.stopMorse()
  if (world?.state.id === 'wireless') world.morse('')
  if (telegram.stage === 'sending') {
    telegram.interrupt()
    notice('Unterbrochen · Der Beleg bleibt bei dir')
  }
}
function transmit() {
  silence()
  if (route?.mark === telegram.next) route = undefined
  if (!telegram.start(performance.now())) return
  audio.wake()
  audio.morse(telegram.text)
  world!.morse(telegram.text)
}
function listenRadio(now: number) {
  if (dialog.open || telegram.stage !== 'sending') return
  if (telegram.acknowledge(now)) {
    announce(
      'Funker · MGY',
      'Ihr Gruß ist über den Atlantik unterwegs. Den abgestempelten Durchschlag können Sie behalten.',
    )
    return
  }
  const progress = 'MGY · Funker sendet · ' + telegram.remaining(now) + ' s'
  if ($('status').textContent !== progress) notice(progress)
}
function act(action: string) {
  if (loading) return
  switch (action) {
    case 'motion':
      motion = !motion
      motionButton()
      break
    case 'back':
      back()
      break
    case 'tour':
      void beginTour().catch(screenError)
      break
    case 'continue':
      if (lastPosition) void go(lastPosition.id, lastPosition.key, lastPosition)
      break
    case 'history': {
      showPanel('history', heading('Reisetagebuch', 'Gespräche') + '<div id="logbook"></div>')
      const book = $('logbook')
      if (!transcript.length)
        book.textContent =
          'Sprich mit R einen Reisenden an. Hier kannst du die Gespräche dieser Sitzung nachlesen.'
      for (const line of transcript) {
        const name = document.createElement('small'),
          text = document.createElement('p')
        name.textContent = line.name
        text.textContent = line.opening
        book.append(name, text)
      }
      break
    }
    case 'movie':
      void go('film')
      break
    case 'close':
      dialog.close()
      break
    case 'resume':
      dialog.close()
      mouse.capture()
      break
    case 'follow':
      if (suggested) void go(suggested)
      break
    case 'reload':
      location.reload()
      break
    case 'map':
      map()
      break
    case 'mini':
    case 'floorchart':
      floorChart()
      break
    case 'pin': {
      const s = world!.state
      const pin = markHere(active, s.view, s.current, s.floor.tier, s.compartment)
      if (!s.floor.clear(s.view.x, s.view.z) || !pin) {
        dialog.close()
        notice('Zum Markieren auf einen freien Weg stellen')
        break
      }
      remember(pin)
      dialog.close()
      notice('Standort gemerkt · ' + pin.label)
      break
    }
    case 'cancelroute':
      route = undefined
      dialog.close()
      break
    case 'watch':
      if (onTour() && active !== 'orbit') {
        route = new WatchRoute()
        dialog.close()
        notice('Brückenrundgang · Folge dem Pfeil zum Steuerrad')
      }
      break
    case 'wire':
      if (onTour() && active !== 'orbit') wirePanel()
      break
    case 'wire-route':
      walkTelegram()
      break
    case 'wire-reset':
      if (route?.mark === telegram.next) route = undefined
      telegram.clear()
      wirePanel()
      break
    case 'settings':
      settings()
      break
    case 'help':
      showPanel(
        'help',
        heading('Rundgang', 'Steuerung') +
          [
            ['Gehen · Rennen', 'W A S D · Shift'],
            ['Hüpfen', 'Leertaste'],
            ['Kriechen', 'C halten'],
            ['Umsehen', 'Maus · Ziehen · ← →'],
            ['Maus freigeben · einfangen', 'Esc · Klick ins Bild'],
            ['Kamera & Licht', 'L'],
            ['Gespräche nachlesen', 'J'],
            ['Reisetipp folgen', 'T'],
            ['Funktelegramm · Weg und Beleg', 'G'],
            ['Deckplan öffnen', 'M'],
            ['Punkt im Grundriss auswählen', 'M · Freies Ziel wählen'],
            ['Position für den Rückweg merken', 'M · Standort merken'],
            ['Rauminfo lesen', 'E'],
            ['Ansprechen · Tür · Gegenstand', 'R'],
            ['An der offenen Reling springen', 'Leertaste'],
            ['Schwimmen · zurück an Bord', 'WASD · R'],
            ['Fußweg zu einem Raum', 'M · Ziel suchen · Zu Fuß'],
            ['Außenansicht · an Bord', 'F'],
            ['Tageszeit · Sichtweite', 'N · V'],
            ['Hilfe · Menü', 'H · Esc'],
            ['Film pausieren', 'Leertaste'],
          ]
            .map(([f, b]) => '<div class="line">' + f + '<kbd>' + b + '</kbd></div>')
            .join(''),
      )
      break
    case 'info':
      showPanel(
        'info',
        heading('10. bis 15. April 1912', 'Die Jungfernfahrt') +
          '<p>Am 10. April 1912 verlässt die Titanic Southampton. Über Cherbourg und Queenstown nimmt sie Kurs auf New York.</p><p>Am 14. April um 23.40 Uhr trifft sie im Nordatlantik auf einen Eisberg. Um 2.20 Uhr am folgenden Morgen versinkt das Schiff. Rund 1.500 Menschen verlieren ihr Leben.</p><p>Der Rundgang führt zu ' +
          berths.reduce((a, b) => a + b, 0) +
          ' Kabinen auf den Decks A bis G. Auf zehn Ebenen kannst du auch die öffentlichen Räume und die Arbeitsbereiche erkunden. Der kurze Film erzählt die letzten Stunden in Zeitraffer.</p><p><a href="https://www.rmg.co.uk/stories/maritime-history/rms-titanic-facts" target="_blank" rel="noopener noreferrer">Royal Museums Greenwich ↗</a></p>',
      )
      break
    case 'prev':
    case 'next':
      void go(adjacent(previous, action === 'prev' ? -1 : 1).id)
      break
    case 'meet': {
      const s = world!.state
      if (wireAction()) {
        if (telegram.stamp()) {
          audio.tone(525, 88, 0.41, 0.15, true)
          walkTelegram()
          announce(
            'Zahlmeisterbüro',
            'Hier ist Ihr Beleg. Bringen Sie ihn bitte dem Funker auf dem Bootsdeck.',
          )
        } else transmit()
        break
      }
      if (s.action) {
        if (s.action.kind === 'menu') showPanel('menu', menuHTML)
        else if (s.action.kind === 'letter') {
          showPanel('letter', letterHTML)
          bindLetter(dialog, telegram.stage === 'writing' ? takeTelegram : undefined)
        } else if (s.action.kind === 'lift') {
          const d = deckOnStairs(s.floor.tier)
          showPanel(
            'lift',
            heading('Erste Klasse · ' + decks[d], 'Aufzug ' + (Number(s.action.target) + 1)) +
              '<div class="lift-panel">' +
              [1, 2, 3, 4, 5]
                .map(
                  (i) =>
                    '<button data-lift="' +
                    i +
                    '" ' +
                    (i === d ? 'disabled' : '') +
                    '><strong>' +
                    decks[i][0] +
                    '</strong><span>' +
                    [
                      '',
                      'Promenade',
                      'Parlour Suiten',
                      'Zahlmeister',
                      'Empfang und Speisesaal',
                      'Scotland Road',
                    ][i] +
                    '</span>' +
                    icon('right') +
                    '</button>',
                )
                .join('') +
              '</div>',
          )
        } else if (s.action.kind === 'morse') {
          if (telegram.stage === 'sending') break
          showPanel(
            'morse',
            heading('Marconi-Station', 'Telegramm') +
              '<input id="telegram" aria-label="Nachricht" value="MGY" maxlength="48"><button class="inline" data-action="send">Morsezeichen abspielen</button>',
          )
        } else world!.use()
      } else if (s.nearby) speak(s.nearby)
      break
    }
    case 'send': {
      const msg = $<HTMLInputElement>('telegram').value
      dialog.close()
      audio.morse(msg)
      world?.morse(msg)
      break
    }
    case 'read': {
      const d = hallDeck(active)
      if (d >= 0) {
        const c = world!.state.current
        showPanel(
          'read',
          heading(decks[d], c ? nameOf(c) : hallTitle(d)) +
            '<p>' +
            (c
              ? c.area
                ? suiteInfo(c)
                : 'Die Tür führt zurück auf den ' +
                  (c.side > 0 ? 'Steuerbord' : 'Backbord') +
                  'gang. Mit R lässt sich die Deckenleuchte bedienen.'
              : 'Zwei Längsgänge führen durch das Deck. Die Quergänge an den Treppen verbinden Backbord mit Steuerbord. Folge dem Pfeil zur nächsten Treppe. Die Messingschilder zeigen das Ziel jeder Tür.') +
            '</p><button data-action="map" class="inline">Grundriss öffnen</button>',
        )
        break
      }
      if (active === 'orbit') {
        void go(previous)
        break
      }
      const p = place(active)
      showPanel(
        'read',
        heading(decks[active === 'stairs' ? deckOnStairs(world!.state.floor.tier) : p.deck], p.title) +
          '<p>' +
          p.description +
          '</p><button data-action="next" class="inline">Weiter zu „' +
          adjacent(active, 1).title +
          '“' +
          icon('right') +
          '</button>',
      )
      break
    }
    case 'orbit':
      void go(active === 'orbit' ? previous : 'orbit')
      break
    case 'sound':
      audio.mute(audio.enabled)
      apply()
      break
    case 'full':
      void (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      ).catch(() => notice('Vollbild wird hier nicht unterstützt.'))
      break
    case 'day':
      controls.night = !controls.night
      apply()
      break
    case 'weather':
      controls.haze = (controls.haze + 1) % 3
      apply()
      notice('Sicht auf See · ' + ['Klar', 'Dunst', 'Nebel'][controls.haze])
      break
    case 'pause':
      if (world && active === 'film') {
        const s = world.state
        s.paused = !s.paused
        actionButtons('pause', s.paused ? 'play' : 'pause', s.paused ? 'Weiter' : 'Pause')
        reveal()
      }
      break
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  if (b.dataset.lift) {
    world?.takeLift(+b.dataset.lift)
    dialog.close()
  }
  if (b.dataset.deck) {
    menuDeck = Number(b.dataset.deck)
    map()
  }
  if (b.dataset.seek) {
    const m = marks[Number(b.dataset.seek)]
    route = new Navigator(m.goal, m)
    dialog.close()
    notice('Zu Fuß zur Markierung · ' + m.label)
  }
  if (b.dataset.unpin) {
    const [m] = marks.splice(Number(b.dataset.unpin), 1)
    if (route?.mark === m) route = undefined
    map()
  }
  if (b.dataset.walk) {
    const goal = roomByKey.get(b.dataset.walk)!
    const point = tourStops[Number(b.dataset.stop)]
    route = new Navigator(goal, point)
    dialog.close()
    notice('Fußweg zu ' + (point?.name ?? nameOf(goal)))
  }
  if (b.dataset.point !== undefined) {
    const point = tourStops[Number(b.dataset.point)]
    void go(point.id, point.goal.key, point)
  }
  if (b.dataset.room) jumpTo(b.dataset.room)
  if (b.dataset.place) void go(b.dataset.place)
  if (b.dataset.action) act(b.dataset.action)
  b.blur()
})
const shortcuts: Record<string, string> = {
  KeyG: 'wire',
  KeyL: 'settings',
  KeyJ: 'history',
  KeyT: 'follow',
  KeyR: 'meet',
  KeyM: 'map',
  KeyE: 'read',
  KeyF: 'orbit',
  KeyN: 'day',
  KeyV: 'weather',
  KeyH: 'help',
  Escape: 'back',
}
window.addEventListener('keydown', (e) => {
  if (dialog.open || !active || e.ctrlKey || e.metaKey || e.altKey) return
  if (active === 'film') {
    if (e.code === 'Escape') act('back')
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) act('pause')
    }
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) world?.jump()
    return
  }
  if (e.code === 'Escape' && mouse.locked()) {
    mouse.release()
    return
  }
  if (shortcuts[e.code]) {
    e.preventDefault()
    if (!e.repeat) act(shortcuts[e.code])
  } else world?.state.keys.add(e.code)
})
window.addEventListener('keyup', (e) => world?.state.keys.delete(e.code))
window.addEventListener('blur', () => {
  world?.state.keys.clear()
  mouse.release()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.update('', 0, false, true)
})
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    world?.state.keys.add(b.dataset.key!)
  }
  b.onlostpointercapture = () => world?.state.keys.delete(b.dataset.key!)
})
canvas.onpointerdown = canvas.onpointermove = reveal
canvas.onwheel = (e) => {
  if (world && active === 'orbit') world.state.orbitDistance += e.deltaY * 0.115
}
scrub.max = String(duration)
scrub.oninput = () => {
  if (world) {
    const s = world.state
    s.filmTime = Number(scrub.value)
    const before = s.paused
    s.paused = false
    world.render(performance.now())
    s.paused = before
    reveal()
  }
}
$('cinema').onpointermove = reveal
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  back()
  screenError('Die Grafikverbindung wurde unterbrochen.')
})
function loop(now: number) {
  try {
    if (!active) menuFrame(now)
    else if (world) {
      world.render(now, redraw && onTour() && dialog.open)
      redraw = false
      if (onTour()) {
        const s = world.state
        if (active !== s.id) {
          if (active === 'wireless') leaveRadio()
          silence()
          active = s.id
          previous = active
          menuDeck = hallDeck(active) >= 0 ? hallDeck(active) : place(active).deck
        }
        const d = hallDeck(active)
        const mailStore = active === 'mail' && s.floor.height(s.view.x, s.view.z) < -1.3716
        if (active === 'mail' && !dialog.open) menuDeck = mailStore ? 8 : 7
        const upperDining = active === 'third' && s.floor.height(s.view.x, s.view.z) > 1.32
        const onGallery = active === 'squash' && s.floor.height(s.view.x, s.view.z) > 1.4
        const stairDeck = active === 'stairs' ? deckOnStairs(s.floor.tier) : -1
        if (stairDeck >= 0 && !dialog.open) menuDeck = stairDeck
        if (!dialog.open && active === 'third') menuDeck = upperDining ? 5 : 6
        const title =
          active === 'bridge' && s.view.z > place('bridge').length / 2
            ? 'Ruderhaus'
            : mailStore
              ? 'Postlager'
              : stairDeck >= 0
                ? isFlight(s.floor.tier)
                  ? 'Große Freitreppe · Zwischenabsatz'
                  : 'Große Freitreppe'
                : s.floor.tier
                  ? (s.compartment?.title ?? place(active).title) + ' · Steg ' + Math.abs(s.floor.tier)
                  : onGallery
                    ? 'Squashgalerie'
                    : upperDining
                      ? 'Treppe zur Scotland Road'
                      : s.swimming
                        ? 'Nordatlantik'
                        : s.current
                          ? nameOf(s.current)
                          : d >= 0
                            ? hallTitle(d)
                            : active === 'orbit'
                              ? 'Außenansicht'
                              : (s.compartment?.title ??
                                localBathTitle(active, s.view) ??
                                place(active).title)
        if ($('location').textContent !== title) $('location').textContent = title
        const deck = mailStore
          ? decks[8]
          : stairDeck >= 0
            ? decks[stairDeck]
            : onGallery
              ? decks[6]
              : upperDining
                ? decks[5]
                : s.swimming
                  ? 'Auf See'
                  : d >= 0
                    ? decks[d]
                    : ['boat', 'orbit'].includes(active)
                      ? 'R.M.S. Titanic'
                      : decks[place(active).deck]
        if ($('deck').textContent !== deck) $('deck').textContent = deck
        $('spray').style.opacity = String(s.splash)
        if (!s.climbing && route?.reached(active, s.current, s.view, s.floor.tier, s.compartment)) {
          const arrival = route.mark?.label ?? nameOf(route.goal)
          if (route instanceof WatchRoute) {
            route = route.following()
            notice(route ? arrival : 'Brückenrundgang beendet · Freitreppe auf dem A-Deck')
          } else {
            notice('Angekommen · ' + arrival)
            route = undefined
          }
        }
        const guidance =
          route && !s.swimming && !s.climbing ? route.next(active, s.floor, s.view, s.compartment) : undefined
        if (!dialog.open) drawMap(s, performance.now(), guidance?.toward)
        if (now - savedAt > 3500) {
          savedAt = now
          storePosition()
        }
        $('routeName').hidden = !guidance
        if (!guidance && $('routeName').textContent) $('routeName').textContent = ''
        $('guide').hidden = !guidance && (d < 0 || !!s.current)
        if (guidance && route) {
          const { x, z } = guidance.toward
          $('bearing').style.transform =
            'rotate(' + (s.view.yaw + Math.atan2(x - s.view.x, s.view.z - z)) + 'rad)'
          const goal = route.mark?.label ?? (route.goal.number ? code(route.goal) : route.goal.title)
          if ($('routeName').textContent !== goal) $('routeName').textContent = goal
          const text = guidance.label + ' · ' + Math.ceil(guidance.distance) + ' m'
          if ($('stage').textContent !== text) $('stage').textContent = text
        } else if (d >= 0) {
          const p = s.view
          const stair = Math.abs(p.x - 30) < Math.abs(p.x + 53) ? 30 : -53
          const offset = stair - p.x,
            distance = Math.hypot(offset, p.z)
          $('bearing').style.transform = 'rotate(' + (p.yaw + Math.atan2(offset, p.z)) + 'rad)'
          const text = 'Treppe · ' + Math.round(distance) + ' m'
          if ($('stage').textContent !== text) $('stage').textContent = text
        }
        if (active === 'wireless') listenRadio(now)
        const label =
          wireAction() ??
          s.action?.label ??
          (s.nearby ? encounter(active, s.nearby, controls.night).name + ' ansprechen' : '')
        if ($('meet').dataset.label !== label) {
          $('meet').dataset.label = label
          $('meet').innerHTML = '<kbd>R</kbd>' + label
        }
        $('meet').hidden =
          !label ||
          (!$('speech').hidden && !s.action && !wireAction()) ||
          (s.action?.kind === 'morse' &&
            (telegram.stage === 'sending' || (telegram.stage === 'receipt' && !$('speech').hidden)))
      }
      if (active === 'film') {
        $('fade').style.opacity = String(world.state.fade)
        scrub.value = String(world.state.filmTime)
      }
    }
  } catch (err) {
    if (!active) {
      menuError = true
      $('busy').hidden = true
    }
    back()
    screenError(err)
  }
  requestAnimationFrame(loop)
}
motionButton()
visibility()
requestAnimationFrame(loop)
