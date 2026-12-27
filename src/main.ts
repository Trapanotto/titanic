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
import { Pace } from './sharpness.ts'
import { Journal, experiences, type Experience } from './journal.ts'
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
import { photoBar } from './photoBar.ts'
import { RadioNight, type Signal } from './radioNight.ts'
import { initIcons, icon } from './icons.ts'
import { decks, places, place, adjacent } from './catalog.ts'
import { duration } from './sequence.ts'
import { audio, init } from './voyage.ts'
import { onPhone } from './assets.ts'
import { doorkeeper } from './doorkeeper.ts'
import { touchControls, touchHelp } from './touch.ts'
import './touch.css'
import { graphicsTime, weakGraphics } from './strength.ts'
import { preferences, readLocal, saveLocal, checkpoint, savedView, type SavedView } from './preferences.ts'

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as E
const canvas = $<HTMLCanvasElement>('world'),
  dialog = document.querySelector('dialog')!,
  scrub = $<HTMLInputElement>('scrub')
const drawMap = minimap($<HTMLButtonElement>('minimap'))
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const controls = preferences(readLocal('settings'), reducedMotion.matches, onPhone())
audio.enabled = controls.sound
const transcript: { name: string; opening: string }[] = []
const journal = new Journal(readLocal('journal'))
let wet = false
// In Auto a weak device draws the simple picture. The verdict from an earlier
// walk holds for two weeks, or until someone picks a quality.
const verdict = Number(readLocal('weak')) || 0
let weak = Date.now() - verdict < 12096e5 && verdict <= Date.now()
const rich = () => controls.high && !(controls.adaptive && weak)
const qa = import.meta.env.DEV && new URLSearchParams(location.search).has('test')
// Tests decide for themselves, however busy the machine is.
const judging = !qa || new URLSearchParams(location.search).has('weak')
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
// Where the visitor stood, and where they were heading, before looking at the
// ship from outside.
let ashore: { mark?: SavedView; route?: Navigator } | undefined
let panel = ''
let pinching = false
let pendingSeek: number | undefined
const objects: Record<string, string> = {
  Reisender: 'Reisenden',
  Maschinist: 'Maschinisten',
  'Angestellter des Zahlmeisters': 'Angestellten des Zahlmeisters',
}
const onTour = () => active !== '' && active !== 'film'
const walking = () => onTour() && active !== 'orbit' && !dialog.open && !world?.state.photo
const mouse = mouseLook(
  canvas,
  $('hud'),
  walking,
  (dx, dy, touch) => {
    const photo = world?.state.photo
    if (photo && !pinching) {
      const k = controls.sensitivity * (touch ? 0.005 : 0.003)
      return photo.look(dx * k, dy * k)
    }
    if (!world || !onTour() || dialog.open || pinching) return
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
const addressed = (name: string) => objects[name] ?? name
function silence() {
  clearTimeout(speechTimer)
  suggested = ''
  $('speech').hidden = true
}
// The crow's nest is part of the foredeck but has a voice of its own.
const whereabouts = () => (active === 'fore' && world?.state.floor.tier ? 'nest' : active)
function telephone() {
  const s = world!.state
  if (s.watch === 'clear')
    announce(
      'Brücke',
      s.night
        ? 'Hier Brücke. Halten Sie scharf Ausschau nach Eis, besonders nach kleinen Bergen.'
        : 'Hier Brücke. Danke, wir haben klare Sicht. Melden Sie alles, was voraus auftaucht.',
    )
  else announce('Brücke', 'Was sehen Sie?', '„Eisberg, direkt voraus!“', 'film')
}
function speak(role: string) {
  const talk = encounter(whereabouts(), role, controls.night, controls.evening)
  announce(talk.name, talk.opening, talk.answer, talk.target)
  if (new Set(transcript.map((t) => t.name)).size >= 5) record('talk')
}
let watched = 'clear'
function announce(name: string, opening: string, answer = '', target = '') {
  clearTimeout(speechTimer)
  if (transcript[0]?.opening !== opening) transcript.unshift({ name, opening })
  if (transcript.length > 30) transcript.pop()
  $('tip').classList.remove('show')
  $('status').classList.remove('show')
  $('speaker').textContent = name
  $('words').textContent = opening
  $('follow').hidden = !target
  $('follow').textContent = target ? (stick ? '' : 'T · ') + answer : ''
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
const stick = onPhone()
  ? touchControls(
      $('hud'),
      () => world?.state.keys,
      () => world?.jump(),
    )
  : undefined
const actionButtons = (action: string, symbol: string, label: string) => {
  // A phone has no keyboard to point at.
  if (stick) label = label.replace(/ \(.\)$/, '')
  document.querySelectorAll<HTMLButtonElement>('[data-action="' + action + '"]').forEach((b) => {
    b.innerHTML = icon(symbol)
    b.title = label
    b.ariaLabel = label
  })
}
function apply() {
  // The walks of the tests lead through many doors. `&doors` tries the handles.
  doorkeeper.automatic = controls.selfOpening || (qa && !new URLSearchParams(location.search).has('doors'))
  controls.sound = audio.enabled
  saveLocal('settings', controls)
  audio.volume(controls.ambience, controls.effects)
  $('speech').style.setProperty('--reading-size', String(controls.textSize))
  if (world) {
    redraw = true
    const resize = world.state.high !== rich() || world.state.tier !== controls.tier
    Object.assign(world.state, controls, { high: rich() })
    if (resize) world.resize()
  }
  actionButtons(
    'day',
    !controls.night ? 'sunset' : controls.evening ? 'moon' : 'sun',
    !controls.night ? 'Zum Abend (N)' : controls.evening ? 'Zur Nacht (N)' : 'Zum Tag (N)',
  )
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
// Something worth writing home about has happened.
function record(kind: string) {
  const first = journal.note(whereabouts(), kind)
  if (!first) return
  saveLocal('journal', journal.done)
  // After whatever the action itself has to say.
  const text = 'Reisetagebuch · ' + first.title + ' · ' + journal.done.length + ' von ' + experiences.length
  setTimeout(() => {
    if (onTour()) notice(text)
  }, 1200)
}
// The way to where an experience can be had, if one can walk there from here.
function wayToExperience(e: Experience) {
  const stop = tourStops.find((q) => q.name === e.stop)
  if (stop) return stop.id === active ? undefined : { goal: stop.goal, stop }
  const goal = e.target && e.target !== active && wayTo(e.target)
  return goal ? { goal, stop: undefined } : undefined
}
function journalPanel() {
  const free = walking() || (onTour() && active !== 'orbit' && !world?.state.swimming)
  const written = journal
    .written()
    .map((e) => '<div class="entry"><strong>' + e.title + '</strong><p>' + e.entry + '</p></div>')
    .join('')
  const open = journal
    .open()
    .map((e) => {
      const way = free ? wayToExperience(e) : undefined
      return (
        '<div class="line wish"><span>' +
        e.title +
        '<em>' +
        e.hint +
        '</em></span>' +
        (way
          ? '<button data-walk="' +
            way.goal.key +
            '"' +
            (way.stop ? ' data-stop="' + way.stop.index + '"' : '') +
            ' aria-label="Zu Fuß: ' +
            e.title +
            '">' +
            icon('compass') +
            'Zu Fuß</button>'
          : '') +
        '</div>'
      )
    })
    .join('')
  showPanel(
    'history',
    heading('An Bord der Titanic', 'Reisetagebuch') +
      '<div class="tally" role="img" aria-label="' +
      journal.done.length +
      ' von ' +
      experiences.length +
      ' Erlebnissen"><i style="width:' +
      (100 * journal.done.length) / experiences.length +
      '%"></i></div><p class="hint">' +
      journal.done.length +
      ' von ' +
      experiences.length +
      ' Erlebnissen</p>' +
      written +
      (open ? '<h3 class="group">Noch zu erleben</h3>' + open : '') +
      '<h3 class="group">Gespräche</h3><div id="logbook"></div>',
  )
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
}
function visibility() {
  if (world?.state.photo) leavePhoto()
  silence()
  if (!walking()) mouse.release()
  $('home').classList.remove('arrived', 'sailing')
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
  panel = key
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
      '</button><button data-action="history">' +
      icon('book') +
      ' Reisetagebuch</button><button data-action="watch">' +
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
      '<input id="finder" placeholder="Raum oder Kabine suchen" aria-label="Raum auf allen Decks suchen">' +
      (canWalk
        ? '<p class="hint">Name: gleich dorthin springen · Zu Fuß: den Weg gezeigt bekommen</p>'
        : '') +
      selected +
      '<div class="list" id="found"></div><div id="browse">' +
      (menuDeck === 0 && !active ? cutaway(menuDeck) : planDrawing(menuDeck)) +
      here +
      saved +
      '<div class="chart"><nav>' +
      nav +
      '</nav><div class="list"><button class="enterdeck" data-place="' +
      hallId(menuDeck) +
      '">Gang betreten' +
      (count ? ' · ' + count + ' Kabinen' : '') +
      icon('right') +
      '</button><div class="list" id="featured">' +
      parlours +
      list +
      '</div><details id="index"><summary>Alle Räume auf diesem Deck</summary><div class="list" id="directory"></div></details></div></div><button class="inline" data-action="orbit">' +
      icon('orbit') +
      'Schiff von außen</button></div>',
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
    $('browse').hidden = !!q
    // A room called by the searched name comes before those merely near it,
    // such as the pantry "am Verandacafé".
    // The great public rooms come first of all.
    const later = (c: (typeof rooms)[number]) =>
      token(c.title).startsWith(q) ? (c.target ? (/ersten Klasse/.test(c.title) ? 0 : 1) : 2) : 3
    const found = rooms
      .filter((c) => token(nameOf(c) + ' ' + decks[c.deck]).includes(q))
      .sort((a, b) => later(a) - later(b) || sort(a, b))
    const great = found.filter((c) => later(c) < 2)
    $('found').innerHTML = q
      ? great.map(button).join('') +
          exact.map(pointButton).join('') +
          found
            .filter((c) => later(c) > 1)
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
    'motionBlur',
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
      slider('motionBlur', 'Bewegungsunschärfe') +
      slider('movement', 'Körperbewegung') +
      slider('sharpness', 'Schärfe') +
      '<label>Lichtstrahlen<input type="checkbox" id="shafts" ' +
      (controls.shafts ? 'checked' : '') +
      '></label>' +
      '<label>Ton<input type="checkbox" id="volume" ' +
      (audio.enabled ? 'checked' : '') +
      '></label>' +
      '<label>Bildqualität<select id="quality"><option value="auto">Automatisch</option><option value="0">Niedrig</option><option value="1">Mittel</option><option value="2">Hoch</option><option value="3">Ultra</option></select></label>' +
      '<label>Bildrate<select id="rate"><option value="0">Unbegrenzt</option><option value="60">60 FPS</option><option value="30">30 FPS</option></select></label>' +
      '<label>Tageszeit<select id="light"><option>Tag</option><option>Abend</option><option>Nacht</option></select></label>' +
      '<label>Sicht auf See<select id="mist"><option>Klar</option><option>Dunst</option><option>Nebel</option></select></label>' +
      '<label>Türen öffnen sich von selbst<input type="checkbox" id="selfOpening" ' +
      (controls.selfOpening ? 'checked' : '') +
      '></label>' +
      '<label>Blickempfindlichkeit<input type="range" min=".3" max="2" value="' +
      controls.sensitivity +
      '" step=".1" id="sense"></label>' +
      '<details id="access"><summary>Ton &amp; Untertitel</summary>' +
      slider('ambience', 'Meer, Wind & Maschinen') +
      slider('effects', 'Schritte & Aktionen') +
      slider('textSize', 'Schriftgröße', 0.8, 1.6) +
      slider('readingTime', 'Lesedauer', 0.8, 2) +
      '<p id="textSample">Willkommen an Bord der Titanic.</p>' +
      (onTour() ? '<button class="inline" data-action="history">Reisetagebuch · J</button>' : '') +
      '</details>' +
      (active ? '<button class="inline" data-action="photo">' + icon('camera') + 'Fotomodus</button>' : '') +
      '<button class="inline" data-action="full">' +
      icon('expand') +
      'Vollbild</button>' +
      (onTour() ? '<button class="inline" data-action="resume">Weiter</button>' : ''),
  )
  const options = () => {
    $('ev').textContent = controls.exposure.toFixed(1).replace('.', ',') + ' EV'
    $('textSample').style.fontSize = controls.textSize + 'em'
    for (const id of ['shafts', 'sharpness', 'lens', 'vignette', 'motionBlur'])
      $<HTMLInputElement>(id).disabled = !rich()
  }
  options()
  for (const id of sliders) {
    $(id).oninput = () => {
      controls[id] = $<HTMLInputElement>(id).valueAsNumber
      options()
      apply()
    }
  }
  $('selfOpening').onchange = () => {
    controls.selfOpening = $<HTMLInputElement>('selfOpening').checked
    apply()
  }
  $('shafts').onchange = () => {
    controls.shafts = $<HTMLInputElement>('shafts').checked
    apply()
  }
  $<HTMLSelectElement>('quality').value = !controls.high
    ? '0'
    : controls.adaptive
      ? 'auto'
      : String(controls.tier)
  $<HTMLSelectElement>('rate').value = String(controls.rate)
  $('rate').onchange = () => {
    controls.rate = +$<HTMLSelectElement>('rate').value
    apply()
  }
  $<HTMLSelectElement>('light').selectedIndex = !controls.night ? 0 : controls.evening ? 1 : 2
  $<HTMLSelectElement>('mist').selectedIndex = controls.haze
  $('volume').onchange = () => {
    audio.mute(!$<HTMLInputElement>('volume').checked)
    apply()
  }
  $('quality').onchange = () => {
    const value = $<HTMLSelectElement>('quality').value
    controls.high = value !== '0'
    controls.adaptive = value === 'auto'
    controls.tier = +value || 2
    weak = false
    saveLocal('weak', 0)
    options()
    apply()
  }
  $('light').onchange = () => {
    const time = $<HTMLSelectElement>('light').selectedIndex
    controls.night = time > 0
    controls.evening = time === 1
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
function progress(value: number, stage: string, detail = '') {
  // Never run backwards, for example when a download is tried again.
  const bar = $<HTMLProgressElement>('progress')
  value = Math.max(bar.value, Math.floor(value))
  $('loadingStage').textContent = stage
  $('loadingDetail').textContent = detail
  $('percent').textContent = value + ' %'
  bar.value = value
  $('underwayPercent').textContent = value + ' %'
  $<HTMLProgressElement>('underwayBar').value = value
  $('underway').hidden ||= value === 100
}
let starting: ReturnType<typeof init> | undefined
// The film does without the rooms, see voyage.ts.
const haste = { film: false }
// Ship and sea are drawn: show them with the menu, and let a slim bar count
// the rooms. Whoever has already chosen a tour keeps the full screen.
function titleReady() {
  if (loading || active) return
  $('busy').hidden = true
  canvas.style.visibility = 'visible'
  $('home').classList.add('arrived')
  $('underway').hidden = false
}
let hasEntered = false
async function loadShip() {
  if (world) return world
  if (!starting) {
    progress(2, 'Bilder und Himmel')
    if (judging && rich()) {
      const dots = Math.min(devicePixelRatio, onPhone() ? 1.65 : 2) ** 2 * innerWidth * innerHeight
      weak = weakGraphics(graphicsTime(), dots)
    }
    starting = init(canvas, () => back(true), progress, rich(), titleReady, haste)
  }
  try {
    const ready = await starting
    if (!world) {
      progress(99, 'Erste Ansicht')
      world = ready
      if (stick) world.state.stick = stick
      apply()
    }
    return ready
  } finally {
    starting = undefined
  }
}
let motion = true,
  resting = false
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
  // Straight to the film and back: the rooms are still to come. The picture holds
  // still meanwhile, as it does during the first start.
  if (!world.furnished) {
    if (resting) return
    resting = true
    haste.film = false
    world.arrival(menuTime, reducedMotion.matches)
    canvas.style.visibility = 'visible'
    $('home').classList.add('arrived')
    $<HTMLProgressElement>('progress').value = 0
    progress(70, 'Gemälde und Stuck')
    $('underway').hidden = false
    void world
      .furnish()
      .catch((err) => {
        menuError = true
        screenError(err)
      })
      .finally(() => (resting = false))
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
    $('underway').hidden = true
    $('home').classList.add('arrived', 'sailing')
  }
}
// Out to see the whole ship, and back to the very same spot.
async function lookOutside() {
  if (loading || !world) return
  if (active !== 'orbit') {
    const s = world.state,
      p = s.view
    const mark =
      onTour() && !s.swimming && !s.climbing && s.floor.clear(p.x, p.z)
        ? markHere(active, p, s.current, s.floor.tier, s.compartment)
        : undefined
    const before = onTour() ? { mark: mark && checkpoint(mark, p), route } : undefined
    await go('orbit')
    ashore = before
    return
  }
  const back = ashore
  ashore = undefined
  if (back?.mark) await go(back.mark.id, back.mark.key, back.mark)
  else await go(previous)
  route = back?.route
}
function wayTo(id: string) {
  const s = world!.state,
    deck =
      active === 'stairs'
        ? deckOnStairs(s.floor.tier)
        : hallDeck(active) >= 0
          ? hallDeck(active)
          : place(active).deck
  // Of several entrances the one on the nearest deck, and of the boiler rooms
  // the one next to the engines.
  return rooms
    .filter((c) => c.target === id)
    .sort(
      (a, b) => Math.abs(a.deck - deck) - Math.abs(b.deck - deck) || (id === 'boilers' ? a.x - b.x : 0),
    )[0]
}
function announceRoute(name: string) {
  // The pill at the top of a phone already says it.
  if (!stick) notice('Fußweg: ' + name)
}
async function go(id: string, key?: string, stop?: TourStop | SavedView) {
  if (loading) return
  if (id !== 'orbit') ashore = undefined
  if (active === 'wireless') leaveRadio()
  dialog.close()
  loading = true
  audio.wake()
  const first = !hasEntered,
    film = id === 'film'
  haste.film = film
  if (!world || !(film || world.furnished)) $('busy').hidden = false
  try {
    if (!world) {
      await new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())))
      world = await loadShip()
    }
    // Work that is under way comes to its next stop before anything is shown.
    if (film) {
      if (resting) await world.furnish()
    } else if (!world.furnished) {
      active = ''
      if (!resting) $<HTMLProgressElement>('progress').value = 0
      await new Promise((ok) => requestAnimationFrame(ok))
      while (!(await world.furnish()));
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
    pendingSeek = undefined
    if (id === 'film') {
      scrub.value = '0'
      $('fade').style.opacity = '1'
      canvas.style.cursor = 'none'
      actionButtons('pause', 'pause', 'Pause')
    } else {
      const orbit = id === 'orbit',
        p = place(id)
      $('hud').classList.toggle('outside', orbit)
      if (!orbit) {
        previous = id
        menuDeck = hallDeck(id) >= 0 ? hallDeck(id) : p.deck
      }
      $('location').textContent = orbit ? 'Außenansicht' : p.title
      $('deck').textContent = orbit || id === 'boat' ? 'R.M.S. Titanic' : decks[p.deck]
      $('aboard').hidden = !orbit || !stick
      document
        .querySelectorAll<HTMLElement>('#sheet [data-action=orbit]')
        .forEach((b) => (b.ariaLabel = orbit ? 'An Bord' : 'Außenansicht'))
      $('read').innerHTML = icon(orbit ? 'compass' : 'book') + (orbit ? 'An Bord' : 'Rauminfo')
      if (first || orbit) {
        $('tip').textContent = orbit
          ? stick
            ? 'Wischen zum Drehen · Zwei Finger zum Zoomen'
            : 'Ziehen zum Drehen · Mausrad zum Zoomen · F an Bord'
          : stick
            ? 'Links gehen · Rechts wischen zum Umsehen · Minikarte für Ziele'
            : mouse.available()
              ? 'WASD gehen · Maus umsehen · M Deckplan · H Hilfe'
              : 'WASD gehen · Ziehen zum Umsehen · M Deckplan · H Hilfe'
        $('tip').classList.add('show')
        clearTimeout(tip)
        tip = window.setTimeout(() => $('tip').classList.remove('show'), 9000)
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
  if (active !== 'film' || world?.state.photo) return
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
    if (store) notice('Punkt gemerkt · ' + mark.label)
    else announceRoute(mark.label)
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
    await go(direct ?? 'stairs', boilerEntry?.key, point)
    // A first visit starts beneath the dome, with somewhere to go: down the
    // Grand Staircase and through the reception room to dinner.
    if (!direct && !lastPosition && !query.get('ziel') && world && active === 'stairs') {
      const goal = wayTo('dining')
      if (goal) route = new Navigator(goal)
    }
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
    announceRoute(point?.name ?? nameOf(goal))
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
const radio = new RadioNight()
function receive(s: Signal | 'end' | undefined) {
  if (!s) return
  if (s === 'end') {
    announce(
      'Funkraum · 2.20 Uhr',
      'Die Funker sind bis zuletzt an der Taste geblieben. Die Carpathia trifft gegen vier Uhr ein und rettet mehr als 700 Menschen.',
      'Den Film ansehen',
      'film',
    )
    return
  }
  announce(s.time + ' · ' + s.from, s.text)
  clearTimeout(speechTimer)
  $('words').textContent = ''
  audio.morse(s.code, s.hz, s.force)
  // Only our own set moves its key.
  if (s.hz === 731 && s.force > 0.1) world!.morse(s.code)
}
function wireAction() {
  const s = world?.state
  if (!s) return
  if (active === 'wireless' && radio.running) return radio.prompt
  if (active === 'purser' && telegram.stage === 'purser' && atCounter(s.view) && !s.action)
    return 'Telegramm abstempeln lassen'
  if (active === 'wireless' && telegram.stage === 'wireless' && s.action?.kind === 'morse')
    return 'Eigenes Telegramm morsen'
}
function leaveRadio() {
  if (radio.running) silence()
  radio.stop()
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
let listened = 0
function listenRadio(now: number) {
  const dt = Math.min(0.1, (now - listened) / 1000)
  listened = now
  if (radio.running && !dialog.open) {
    receive(radio.update(dt))
    if (radio.running) $('words').textContent = radio.written
    return
  }
  if (dialog.open || telegram.stage !== 'sending') return
  if (telegram.acknowledge(now)) {
    record('telegram')
    announce(
      'Funker · MGY',
      'Ihr Gruß ist über den Atlantik unterwegs. Den abgestempelten Durchschlag können Sie behalten.',
    )
    return
  }
  const progress = 'MGY · Funker sendet · ' + telegram.remaining(now) + ' s'
  if ($('status').textContent !== progress) notice(progress)
}
// Photo mode: P, the camera button of the film or the settings.
let stood = false
const bar = photoBar($('photo'), !!stick, { save: takePhoto, close: () => leavePhoto() })
function enterPhoto() {
  if (!world || !active || world.fitting || world.state.photo || !$('end').hidden) return
  if (dialog.open) dialog.close()
  silence()
  mouse.release()
  world.state.keys.clear()
  stood = world.state.paused
  world.photograph(true)
  document.body.classList.add('photographing')
  canvas.style.cursor = 'grab'
  if (stick) $('hud').hidden = false
  bar.open(world.state.photo!)
}
function leavePhoto() {
  if (!world?.state.photo) return
  world.photograph(false)
  $('hud').hidden = !onTour()
  world.state.keys.clear()
  world.state.paused = stood
  document.body.classList.remove('photographing')
  canvas.style.cursor = ''
  bar.close()
  if (active === 'film') {
    // The paused film shows its own picture again.
    if (stood) seek(world.state.filmTime)
    reveal()
  }
}
function takePhoto() {
  if (!world?.state.photo) return
  // The picture is only kept until the browser has shown it.
  world.render(performance.now())
  const place = active === 'film' ? 'Untergang' : ($('location').textContent ?? 'Ansicht')
  canvas.toBlob((blob) => {
    if (!blob) return notice('Das Foto konnte nicht gespeichert werden.')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download =
      ('Titanic ' + place + ' ' + new Date().toISOString().slice(0, 19)).replace(/[^\p{L}\d]+/gu, '-') +
      '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    notice('Foto gespeichert')
    record('photo')
  }, 'image/png')
  bar.flash()
}
function act(action: string) {
  if (loading) return
  if (world?.state.photo && action !== 'photo' && action !== 'full') return
  switch (action) {
    case 'motion':
      motion = !motion
      motionButton()
      break
    case 'back':
      if (active === 'orbit' && ashore) void lookOutside()
      else back()
      break
    case 'tour':
      void beginTour().catch(screenError)
      break
    case 'continue':
      if (lastPosition) void go(lastPosition.id, lastPosition.key, lastPosition)
      break
    case 'history':
      journalPanel()
      break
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
      if (suggested) {
        const goal = wayTo(suggested)
        if (goal) {
          route = new Navigator(goal)
          silence()
          announceRoute(nameOf(goal))
        } else if (suggested === 'film' && whereabouts() === 'nest')
          // The bell has been struck already. The film goes on from there.
          void go('film').then(() => (pendingSeek = 6.9))
        else void go(suggested)
      }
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
          (stick
            ? touchHelp
            : [
                ['Bewegen'],
                ['Gehen · Rennen', 'W A S D · Shift'],
                ['Umsehen', 'Maus · Ziehen · ← →'],
                ['Hüpfen · Kriechen', 'Leertaste · C halten'],
                ['Maus freigeben · einfangen', 'Esc · Klick ins Bild'],
                ['Handeln'],
                ['Ansprechen · Tür · Gegenstand', 'R'],
                ['Reisetipp folgen', 'T'],
                ['Deckplan · Räume suchen · Wege', 'M'],
                ['Rauminfo lesen', 'E'],
                ['Außenansicht · an Bord', 'F'],
                ['Extras'],
                ['Kamera & Licht', 'L'],
                ['Fotomodus', 'P'],
                ['Tageszeit · Sichtweite', 'N · V'],
                ['Reisetagebuch', 'J'],
                ['Funktelegramm · Weg und Beleg', 'G'],
                ['An der offenen Reling springen', 'Leertaste'],
                ['Schwimmen · zurück an Bord', 'WASD · R'],
                ['Film: Pause · Vor und zurück', 'Leertaste · ← →'],
                ['Hilfe · Menü', 'H · Esc'],
              ]
          )
            .map(([f, b]) =>
              b
                ? '<div class="line">' + f + '<kbd>' + b + '</kbd></div>'
                : '<h3 class="group">' + f + '</h3>',
            )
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
      if (active === 'wireless' && radio.running) {
        receive(radio.press())
        break
      }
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
        // The night on the air and the lift count once they are under way.
        if (!['morse', 'lift'].includes(s.action.kind))
          record(s.action.target === 'piano' ? 'piano' : s.action.kind)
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
          if (s.night) {
            silence()
            audio.wake()
            receive(radio.start())
            record('radio')
            break
          }
          showPanel(
            'morse',
            heading('Marconi-Station', 'Telegramm') +
              '<input id="telegram" aria-label="Nachricht" value="MGY" maxlength="48"><button class="inline" data-action="send">Morsezeichen abspielen</button>',
          )
        } else if (s.action.kind === 'telephone') telephone()
        else {
          const alarm = s.action.kind === 'strike' && s.watch === 'ahead'
          world!.use()
          if (alarm)
            announce(
              'Ausguck',
              'Drei Schläge: Gegenstand direkt voraus! Rufen Sie die Brücke an, das Telefon hängt steuerbord.',
            )
        }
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
        void lookOutside()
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
      void lookOutside()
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
      // Day, evening, night and round again.
      if (controls.evening) controls.evening = false
      else controls.evening = controls.night = !controls.night
      apply()
      break
    case 'weather':
      controls.haze = (controls.haze + 1) % 3
      apply()
      notice('Sicht auf See · ' + ['Klar', 'Dunst', 'Nebel'][controls.haze])
      break
    case 'photo':
      if (world?.state.photo) leavePhoto()
      else enterPhoto()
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
    record('lift')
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
    announceRoute(point?.name ?? nameOf(goal))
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
  KeyP: 'photo',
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
  if (!$('end').hidden && !dialog.open && e.code === 'Escape') {
    act('back')
    return
  }
  // The key that opened a panel closes it again, unless it is a letter in a
  // text field.
  if (dialog.open && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const typing = (e.target as Element).closest?.('input:not([type=range],[type=checkbox]),textarea,select')
    // Letters and digits go to the search at once. M closes the plan again.
    if (!typing && panel === 'map' && e.code !== 'KeyM' && /^[\p{L}\d]$/u.test(e.key)) $('finder').focus()
    if (!typing && panel && shortcuts[e.code] === panel) {
      e.preventDefault()
      dialog.close()
      return
    }
  }
  if (dialog.open || !active || e.ctrlKey || e.metaKey || e.altKey) return
  if (world?.state.photo) {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) leavePhoto()
    } else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      if (!e.repeat) takePhoto()
    } else if (e.code === 'KeyH') {
      if (!e.repeat) bar.toggle()
    } else {
      if (e.code.startsWith('Arrow')) e.preventDefault()
      world.state.keys.add(e.code)
    }
    return
  }
  if (active === 'film') {
    if (e.code === 'KeyP' && !e.repeat) act('photo')
    if (e.code === 'Escape') act('back')
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      seek((world?.state.filmTime ?? 0) + (e.code === 'ArrowLeft' ? -5 : 5))
    }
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
canvas.onpointerdown = canvas.onpointermove = reveal
canvas.onwheel = (e) => {
  const photo = world?.state.photo
  if (photo) {
    photo.zoom(Math.exp(-e.deltaY * 0.0012))
    bar.show()
  } else if (world && active === 'orbit') world.state.orbitDistance += e.deltaY * 0.115
}
scrub.max = String(duration)
scrub.oninput = () => seek(Number(scrub.value))
function seek(time: number) {
  time = Math.max(0, Math.min(duration - 0.5, time))
  if (world?.fitting) {
    // Still being prepared: go there as soon as there is a picture to show.
    pendingSeek = time
    scrub.value = String(time)
    reveal()
  } else if (world) {
    const s = world.state
    s.filmTime = time
    const before = s.paused
    s.paused = false
    world.render(performance.now())
    s.paused = before
    reveal()
  }
}
$('cinema').onpointermove = reveal
// Two fingers bring the ship closer.
const fingers = new Map<number, PointerEvent>()
const span = () => {
  const [a, b] = [...fingers.values()]
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return
  fingers.set(e.pointerId, e)
  pinching = (active === 'orbit' || !!world?.state.photo) && fingers.size === 2
})
window.addEventListener(
  'pointermove',
  (e) => {
    if (!fingers.has(e.pointerId)) return
    const before = pinching ? span() : 0
    fingers.set(e.pointerId, e)
    if (!pinching || !world) return
    const change = before / Math.max(20, span())
    if (world.state.photo) {
      world.state.photo.zoom(1 / change)
      bar.show()
    } else world.state.orbitDistance *= change
  },
  true,
)
for (const type of ['pointerup', 'pointercancel'] as const)
  window.addEventListener(type, (e) => {
    if (fingers.delete(e.pointerId) && !fingers.size) pinching = false
  })
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  back()
  screenError('Die Grafikverbindung wurde unterbrochen.')
})
const pace = new Pace()
function loop(now: number) {
  if (active && !pace.ready(now, controls.rate)) {
    requestAnimationFrame(loop)
    return
  }
  try {
    if (!active) menuFrame(now)
    else if (world) {
      world.present(now, redraw && onTour() && dialog.open)
      redraw = false
      // Not in the middle of the film: new programs would hold it up.
      if (judging && !weak && active !== 'film' && world.overtaxed) {
        weak = true
        saveLocal('weak', Date.now())
        apply()
        notice('Bild für dieses Gerät vereinfacht · Ändern mit L')
      }
      $('fitting').classList.toggle('show', world.fitting)
      if (world.fitting)
        $('fitting').lastElementChild!.textContent =
          active === 'film' ? 'Film wird vorbereitet' : 'Raum wird eingerichtet'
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
                  ? active === 'fore'
                    ? 'Ausguck'
                    : (s.compartment?.title ?? place(active).title) + ' · Steg ' + Math.abs(s.floor.tier)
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
        const over = deck === title ? 'R.M.S. Titanic' : deck
        if ($('deck').textContent !== over) $('deck').textContent = over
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
        if (s.night && s.evening && active === 'fore') record('sunset')
        if (s.swimming !== wet) {
          wet = s.swimming
          if (wet) record('swim')
        }
        if (s.watch !== watched) {
          watched = s.watch
          if (watched === 'ahead')
            announce(
              'Matrose im Ausguck',
              'Da vorn, genau voraus … da ist etwas im Wasser. Läuten Sie, dreimal!',
            )
        }
        const label =
          wireAction() ??
          (active === 'wireless' && radio.running
            ? ''
            : s.night && s.action?.kind === 'morse' && telegram.stage !== 'sending'
              ? 'Kopfhörer aufsetzen'
              : s.action?.label) ??
          (s.nearby
            ? addressed(encounter(whereabouts(), s.nearby, controls.night, controls.evening).name) +
              ' ansprechen'
            : '')
        if ($('meet').dataset.label !== label) {
          $('meet').dataset.label = label
          $('meet').innerHTML = (stick ? '' : '<kbd>R</kbd>') + label
        }
        $('meet').hidden =
          !label ||
          (!$('speech').hidden && (!s.action || radio.running) && !wireAction()) ||
          (s.action?.kind === 'morse' &&
            (telegram.stage === 'sending' || (telegram.stage === 'receipt' && !$('speech').hidden)))
      }
      if (active === 'film') {
        if (pendingSeek !== undefined && !world.fitting) {
          const to = pendingSeek
          pendingSeek = undefined
          seek(to)
        }
        $('fade').style.opacity = String(world.state.fade)
        if (pendingSeek === undefined) scrub.value = String(world.state.filmTime)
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
