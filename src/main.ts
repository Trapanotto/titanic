import { coverSound, notice, toggleFullscreen } from './menuControls.ts'
import { compactStart, controls, loadVoyage, modest, recovering, reducedMotion } from './earlyTour.ts'
import { interruptedWalk, markWalk } from './mobileRecovery.ts'
import { entryGuide, mountEntryGuide } from './entryGuide.ts'
import { restoreTravels, TravelRoute, destinationFor } from './travel.ts'
import { travelDesk, travelJournal, downloadCard } from './travelPanel.ts'
import { keepsake } from './keepsakes.ts'
import { Assignment, assignments, assignmentPanel, stories, operate } from './assignments.ts'
import { backupPanel, mountBackup } from './backup.ts'
import { mountPass, passPanel } from './boardingPass.ts'
import { RadioDrill, mountRadio, radioPanel } from './radioDrill.ts'
import { ProvisionRound, provisionPanel, updateBasket } from './provisions.ts'
import { missions, MissionBook, missionPanel, filterMissions, type Mission } from './missions.ts'
import { MailRound, mailPanel } from './mailRound.ts'
import { BathRound } from './bathRound.ts'
import { inOpening } from './aDoors.ts'
import { GymRound } from './gymRound.ts'
import { FireRound } from './fireRound.ts'
import { BridgeDrill } from './bridgeDrill.ts'
import { minimap } from './minimap.ts'
import { mouseLook } from './mouseLook.ts'
import { mountFloorChart, pinData, restorePins } from './floorChart.ts'
import { suiteInfo, suiteView } from './parlours.ts'
import { localBathTitle } from './bathStops.ts'
import { tourStops, type TourStop } from './tourStops.ts'
import { Navigator, markHere, type Mark } from './navigator.ts'
import { directoryKeys } from './directoryKeys.ts'
import { compareRooms, restorePlan, searchDirectory } from './directory.ts'
import { CustomTour, mountPlanner } from './customTour.ts'
import { rememberTour, restoreTour } from './tourMemory.ts'
import { WatchRoute } from './watch.ts'
import { deckOnStairs, isFlight } from './landings.ts'
import { bindLetter, letterHTML } from './writingLetter.ts'
import { atCounter, Telegram } from './telegram.ts'
import { telegramPanel } from './telegramPanel.ts'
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
import type { init } from './voyage.ts'
import { audio } from './shipAudio.ts'
import { onPhone, requestTextures } from './assets.ts'
import { doorkeeper } from './doorkeeper.ts'
import { touchControls, touchHelp } from './touch.ts'
import { graphicsTime, weakGraphics } from './strength.ts'
import {
  readLocal,
  saveLocal,
  checkpoint,
  resumeFloor,
  savedView,
  type SavedView,
} from './preferences.ts'

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as E
const canvas = $<HTMLCanvasElement>('world'),
  dialog = document.querySelector('dialog')!,
  scrub = $<HTMLInputElement>('scrub')
const drawMap = minimap($<HTMLButtonElement>('minimap'))
let travelLight: { night: boolean; evening: boolean } | undefined
const light = () => travelLight ?? controls
audio.enabled = controls.sound = coverSound ?? controls.sound
const transcript: { name: string; opening: string }[] = []
const journal = new Journal(readLocal('journal'))
let wet = false
// In Auto a weak device draws the simple picture. The verdict from an earlier
// walk holds for two weeks, or until someone picks a quality.
const verdict = Number(readLocal('weak')) || 0
let weak = Date.now() - verdict < 12096e5 && verdict <= Date.now()
let watchingStart = false
let stableWalkTimer = 0
let samplesAfterDraw = false
const effectiveRate = () => recovering ? 30 : controls.rate
const modestLaptop = modest && !onPhone()
const rich = () => !recovering && controls.high && !(controls.adaptive && (weak || modestLaptop))
const qa = import.meta.env.DEV && new URLSearchParams(location.search).has('test')
// Tests decide for themselves, however busy the machine is.
const judging = !qa || new URLSearchParams(location.search).has('weak')
let world: Awaited<ReturnType<typeof init>> | undefined
let route: Navigator | undefined
const telegram = new Telegram()
const marks = restorePins(readLocal('pins'))
let active = '',
  previous = 'boat',
  loading = false,
  menuDeck = 0,
  tip = 0,
  filmButtons = 0
// Where the visitor stood, and where they were heading, before looking at the
// ship from outside.
let ashore: { mark?: SavedView; route?: Navigator } | undefined
let panel = dialog.open && document.getElementById('entryGuide') ? 'entry' : ''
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
    if (photo) {
      const k = controls.sensitivity * (touch ? 0.005 : 0.003)
      return photo.look(dx * k, dy * k)
    }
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
  () => active === 'orbit' || !!world?.state.photo,
  (ratio) => {
    if (!world || dialog.open) return
    if (world.state.photo) {
      world.state.photo.zoom(ratio)
      bar.show()
    } else if (active === 'orbit') world.state.orbitDistance /= ratio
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
  const talk = encounter(whereabouts(), role, light().night, light().evening)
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
  $('words').scrollTop = 0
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
const requestedMission = missions.find((m) => m.id === token(query.get('weg') ?? ''))
const roomQuery = token(query.get('raum') ?? '')
const boilerEntry = boilerRooms.find((c) => token(c.title) === roomQuery)
const direct = boilerEntry?.target ?? roomsByLink.get(roomQuery)
if (requestedMission)
  document.querySelector('#home [data-action=tour]')!.textContent = requestedMission.title + ' starten'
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
const linkedPlan = restorePlan(query.getAll('rundgang'))
if (query.has('rundgang'))
  document.querySelector('#home [data-action=tour]')!.textContent = linkedPlan.length
    ? 'Geteilten Rundgang starten · ' + linkedPlan.length + (linkedPlan.length === 1 ? ' Ziel' : ' Ziele')
    : 'Ungültiger Link · Frei erkunden'
initIcons()
const touch = onPhone() ? touchControls($('hud'), () => world?.jump()) : undefined
const stick = touch?.stick
function stopMovement() {
  touch?.reset()
  world?.state.keys.clear()
}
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
    requestFrame()
    const resize = world.state.high !== rich() || world.state.tier !== controls.tier
    Object.assign(world.state, controls, travelLight, { high: rich(), rate: effectiveRate() })
    if (resize) world.resize()
  }
  timeButton()
  actionButtons(
    'sound',
    audio.enabled ? 'volume' : 'mute',
    audio.enabled ? 'Ton ausschalten' : 'Ton einschalten',
  )
}
function timeButton() {
  actionButtons(
    'day',
    !light().night ? 'sunset' : light().evening ? 'moon' : 'sun',
    !light().night ? 'Zum Abend (N)' : light().evening ? 'Zur Nacht (N)' : 'Zum Tag (N)',
  )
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
  if (stop) {
    const s = world?.state
    if (s && new Navigator(stop.goal, stop).reached(active, s.current, s.view, s.floor, s.compartment))
      return
    return { goal: stop.goal, stop }
  }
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
        (free && e.key === 'mail-round' && !(route instanceof MailRound)
          ? '<button data-action="mail-round">Postdienst starten</button>'
          : way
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
      ' Erlebnissen</p><button data-action="pass">Mein Bordpass →</button>' +
      (route instanceof TravelRoute ? travelJournal(route) : '') +
      (route instanceof Assignment
        ? `<section class="ship-story"><details><summary>${stories[route.story].title} · Notizen</summary>
      ${stories[route.story].steps
        .slice(0, route.index)
        .map((step) => '<p>' + step.note + '</p>')
        .join('')}
      <p>Nächster Halt · ${route.task.point.name}</p></details></section>`
        : '') +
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
  requestFrame()
  if (world?.state.photo) leavePhoto()
  silence()
  if (!walking()) mouse.release()
  $('home').classList.remove('arrived', 'sailing', 'preparing')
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
const travels = restoreTravels(readLocal('travels'))
let lastView = readLocal('view')
let lastPosition = savedView(lastView)
const savedMissions = readLocal('missions')
const missionBook = new MissionBook(savedMissions)
if (!savedMissions && lastPosition) missionBook.save(restoreTour(lastView), lastPosition)
function advanceMission(current: InstanceType<Mission['route']>) {
  route = current.following()
  if (!route && missionBook.finish(current)) saveLocal('missions', missionBook.data())
  storePosition()
}
// null forces the first save after entering, even if the position is unchanged.
let savedRoute: Navigator | undefined | null = null
let savedAt = 0
function updateContinue() {
  $('mission-count').textContent = missionBook.finished.size + ' / ' + missions.length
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
    (s.floor.threshold && inOpening(s.floor.threshold, p.x, p.z)) ||
    !s.floor.clear(p.x, p.z)
  )
    return
  const mark = markHere(active, p, s.current, s.floor.tier, s.compartment)
  if (!mark) return
  if (
    lastPosition?.id === active &&
    lastPosition.key === mark.goal.key &&
    lastPosition.tier === mark.tier &&
    lastPosition.x === p.x &&
    lastPosition.z === p.z &&
    lastPosition.yaw === p.yaw &&
    lastPosition.pitch === p.pitch &&
    savedRoute === route
  )
    return lastPosition
  lastPosition = checkpoint(mark, p)
  savedRoute = route
  lastView = { ...lastPosition, tour: rememberTour(route, marks) }
  saveLocal('view', lastView)
  if (missionBook.save(route, lastPosition)) saveLocal('missions', missionBook.data())
  return lastPosition
}
window.addEventListener('pagehide', storePosition)
function back(end = false) {
  storePosition()
  savedRoute = null
  updateContinue()
  if (active === 'wireless') leaveRadio()
  dialog.close()
  active = ''
  route = undefined
  if (world) {
    audio.update('', world.state.time, false, true)
    world.state.id = ''
    stopMovement()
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
    stopMovement()
    world.state.paused = true
  }
}
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    requestFrame()
    if (panel === 'radio-drill') audio.stopMorse()
    if (world && active !== 'film') {
      if (world.state.paused) {
        world.resumeClock()
        if (active === 'wireless') listened = performance.now()
      }
      world.state.paused = false
    }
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
  // Several deck entrances share one scene. The route's own arrival
  // check distinguishes its levels and individual boiler compartments.
  const atDestination = (goal: (typeof rooms)[number]) => {
    if (current?.key === goal.key) return true
    if (!world || goal.target !== active) return false
    const { view, floor, compartment } = world.state
    return new Navigator(goal).reached(active, current, view, floor, compartment)
  }
  const roomButton = (c: (typeof rooms)[number], title: string) =>
    '<div class="destination"><button data-room="' +
    c.key +
    '">' +
    title +
    '</button>' +
    (canWalk && !atDestination(c)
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
      (route instanceof CustomTour ? route.label : (route.mark?.label ?? nameOf(route.goal))) +
      '</button>' +
      (route instanceof CustomTour && route.index + 1 < route.stops.length
        ? '<button class="stop-route" data-action="skipstop">Station überspringen</button>'
        : '')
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
      ' Brückenrundgang</button><button data-action="drill">' +
      icon('compass') +
      ' Brückenwache · 5 Aufgaben</button><button data-action="fire-round">' +
      icon('compass') +
      ' Heizerrunde · 3 Feuerstände</button><button data-action="training">' +
      icon('compass') +
      ' Training · 4 Geräte</button><button data-action="bath-round">' +
      icon('compass') +
      ' Bäderrunde · 4 Stationen</button><button data-action="mail-round">' +
      icon('book') +
      ' Postdienst · 5 Aufgaben</button><button data-action="provisions">' +
      icon('book') +
      ' Frühstücksdienst · 4 Regale</button><button data-action="radio-drill">' +
      icon('book') +
      ' Funkübung · 3 Aufgaben</button>' +
      assignments
        .map(
          (m) => `<button data-pass-walk="${m.id}">${icon('book')} ${m.title} · ${m.count} Aufgaben</button>`,
        )
        .join('') +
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
      const arrived = to ? atDestination(to) : p.id === active
      return (
        '<div class="destination"><button data-place="' +
        p.id +
        '" class="' +
        (arrived ? 'current' : '') +
        '">' +
        p.title +
        icon('right') +
        '</button>' +
        (canWalk && to && !arrived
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
      '<input id="finder" type="search" enterkeyhint="search" aria-controls="found" aria-describedby="finderHint" placeholder="Raum, Kabine oder Station suchen" aria-label="Raum auf allen Decks suchen">' +
      '<p id="finderHint" class="hint">' +
      (canWalk ? 'Name zum Springen · Zu Fuß für den Wegpfeil · + für den eigenen Rundgang' : '') +
      (stick ? '' : (canWalk ? '<br>' : '') + 'Mit Pfeiltasten auswählen und mit Enter bestätigen') +
      '</p>' +
      selected +
      '<div id="matches" role="status"></div><div class="list" id="found"></div>' +
      (canWalk ? '<section id="planner" aria-label="Mein Rundgang" hidden></section>' : '') +
      '<div id="browse">' +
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
  const directory = $('directory')
  const details = $<HTMLDetailsElement>('index')
  details.ontoggle = () => {
    if (!details.open || directory.childElementCount) return
    directory.innerHTML =
      rooms
        .filter((c) => c.deck === menuDeck)
        .sort(compareRooms)
        .map(button)
        .join('') +
      tourStops
        .filter((r) => r.goal.deck === menuDeck)
        .map(pointButton)
        .join('')
  }
  const add = canWalk
    ? mountPlanner($('planner'), (tour) => {
        route = tour
        dialog.close()
        announceRoute(tour.label)
      })
    : undefined
  const finder = $<HTMLInputElement>('finder')
  const found = $('found')
  directoryKeys(finder, found)
  finder.oninput = () => {
    const results = searchDirectory(finder.value)
    $('browse').hidden = !!results
    $('matches').textContent = !results ? '' : results.length ? results.length + ' Treffer' : 'Kein Treffer'
    found.replaceChildren()
    if (!results) return
    let shown = 0
    const more = document.createElement('button')
    more.textContent = 'Weitere Treffer anzeigen'
    const append = () => {
      const page = results.slice(shown, shown + 30)
      more.remove()
      for (const result of page) {
        found.insertAdjacentHTML('beforeend', result.point ? pointButton(result.point) : button(result.goal))
        if (add) {
          const plus = document.createElement('button')
          plus.className = 'add-stop'
          plus.textContent = '+'
          plus.setAttribute('aria-label', result.name + ' zum Rundgang hinzufügen')
          plus.onclick = () => {
            add(result)
            finder.focus()
            finder.select()
          }
          found.lastElementChild!.append(plus)
        }
      }
      shown += page.length
      if (shown < results.length) found.append(more)
    }
    more.onclick = () => {
      const first = shown
      append()
      found.children[first].querySelector('button')?.focus()
    }
    append()
    found.scrollTop = 0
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
      (recovering ? '<p>Sparmodus für diesen Start · Deine Grafikeinstellungen bleiben gespeichert.</p>' : '') +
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
      (modestLaptop ? '<p>Automatisch lädt kompakte Texturen. Für volle Details wähle Hoch und lade die Seite neu.</p>' : '') +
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
  if (recovering) {
    for (const [id, value] of [['quality', '0'], ['rate', '30']]) {
      const select = $<HTMLSelectElement>(id)
      select.value = value
      select.disabled = true
    }
  }
  $('rate').onchange = () => {
    controls.rate = +$<HTMLSelectElement>('rate').value
    apply()
  }
  $<HTMLSelectElement>('light').selectedIndex = !light().night ? 0 : light().evening ? 1 : 2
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
    light().night = time > 0
    light().evening = time === 1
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
function screenError(err: unknown, recover = false) {
  console.error(err)
  showPanel(
    'error',
    heading('R.M.S. Titanic', 'Ansicht nicht verfügbar') +
      '<p id="err"></p>' +
      (recover
        ? '<button class="inline" data-action="recover">Im Sparmodus neu laden</button>'
        : '<button class="inline" data-action="reload">Erneut laden</button>'),
  )
  $('err').textContent = String(err).includes('WebGL')
    ? 'Für das 3D-Modell wird WebGL 2 benötigt. Bitte prüfe die Hardwarebeschleunigung im Browser.'
    : String(err)
}
function progress(value: number, stage: string, detail = '') {
  // Never run backwards, for example when a download is tried again.
  const bar = $<HTMLProgressElement>('progress')
  value = Math.max(bar.value, Math.floor(value))
  // The stage is a live region. Announce it once, even across many chunks.
  if ($('loadingStage').textContent !== stage) $('loadingStage').textContent = stage
  if ($('loadingDetail').textContent !== detail) $('loadingDetail').textContent = detail
  const percent = value + ' %'
  if ($('percent').textContent !== percent) $('percent').textContent = percent
  if (bar.value !== value) bar.value = value
  if ($('underwayPercent').textContent !== percent) $('underwayPercent').textContent = percent
  const underway = $<HTMLProgressElement>('underwayBar')
  if (underway.value !== value) underway.value = value
  $('underway').hidden ||= value === 100
}
let starting: ReturnType<typeof init> | undefined
// The film does without the rooms, see voyage.ts.
const haste = { film: false, recovering, lazyRooms: modest, compact: false, dining: false }
// Ship and sea are drawn: show them with the menu, and let a slim bar count
// the rooms. Whoever has already chosen a tour keeps the full screen.
function titleReady() {
  $('prepare-title').textContent = 'Innenräume werden vorbereitet'
  if (loading || active) return
  $('busy').hidden = true
  canvas.style.visibility = 'visible'
  $('home').classList.add('arrived')
  $('underway').hidden = false
}
function initialQuality() {
  if (judging && controls.adaptive && rich()) {
    const dots = Math.min(devicePixelRatio, onPhone() ? 1.65 : 2) ** 2 * innerWidth * innerHeight
    weak = weakGraphics(graphicsTime(dots), dots)
  }
  return rich()
}
let hasEntered = false
async function loadShip() {
  if (world) return world
  if (!starting) {
    progress(2, 'Bilder und Himmel')
    const mobile = onPhone()
    const title = (mobile || haste.lazyRooms) && loading ? undefined : titleReady
    haste.compact = compactStart()
    starting = loadVoyage().then(({ init }) =>
      init(canvas, () => back(true), progress, initialQuality, title, haste),
    )
    if (haste.compact) requestTextures('mobile')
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
let motion = !onPhone() && !modest,
  resting = false
let menuTime = 0,
  previousFrame = 0,
  menuError = false,
  redraw = false
let resizeTimer = 0
function resizeView() {
  resizeTimer = 0
  world?.resize()
  redraw = true
  if (world) requestFrame()
}
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  // Keep the last frame stretched by CSS while browser bars slide or a
  // window is dragged. Rotate immediately and redraw paused views too.
  const rotated = (innerWidth > innerHeight) !== (canvas.width > canvas.height)
  if (world && !rotated && (onPhone() || haste.lazyRooms)) {
    resizeTimer = window.setTimeout(resizeView, 120)
  } else resizeView()
})
function motionButton() {
  actionButtons('motion', motion ? 'pause' : 'play', motion ? 'Animation anhalten' : 'Animation abspielen')
}
// Only a moving cover schedules another frame. Loading, closing a dialog
// and changes to the picture wake the menu when there is work to do.
function menuFrame(now: number) {
  // The static cover works without a WebGL context or the 3D bundle.
  if (!motion && !world && !starting && !loading && !menuError) {
    if (!$('home').classList.contains('sailing')) $('home').classList.add('preparing', 'sailing')
    return
  }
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
      .finally(() => {
        resting = false
        requestFrame()
      })
    return
  }
  if (previousFrame && now - previousFrame < 31) return requestFrame()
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
  if (motion) requestFrame()
}
// Out to see the whole ship, and back to the very same spot.
async function lookOutside() {
  if (loading || !world) return
  if (active !== 'orbit') {
    // Save immediately: the page may be closed while circling the ship.
    const before = onTour() ? { mark: storePosition(), route } : undefined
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
  touch?.reset()
  if (id !== 'orbit') ashore = undefined
  if (active === 'wireless') leaveRadio()
  dialog.close()
  loading = true
  if (!hasEntered && onPhone()) {
    watchingStart = true
    markWalk(true)
  }
  const first = !hasEntered,
    film = id === 'film'
  audio.wake(!world && (onPhone() || haste.lazyRooms), film)
  haste.film = film
  const gate = key ? roomByKey.get(key) : undefined
  haste.dining =
    id === 'restaurant' ||
    id === 'dining' ||
    id === 'reception' ||
    (id === 'stairs' && (gate?.deck === 4 || deckOnStairs(stop?.tier ?? 0) === 4))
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
    // Keep the audio context unlocked, but avoid competing with the first
    // room's shader compilation and texture upload. The film needs its cues now.
    samplesAfterDraw = first && !film && (onPhone() || haste.lazyRooms)
    if (!samplesAfterDraw) audio.loadSamples()
    hasEntered = true
    if (qa) Object.assign(window, { qa: { world, go, places, audio } })
    route = undefined
    world.start(id, gate)
    const floor = stop?.id === id && resumeFloor(world.state.floor, stop)
    if (stop && floor) {
      world.state.floor = floor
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
      redraw = true
      displayFilmTime(0)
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
              ? 'WASD gehen · R benutzen · Esc Maus freigeben · M Deckplan'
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
    requestFrame()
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
  if (old >= 0) {
    const [previousPin] = marks.splice(old, 1)
    if (route?.mark === previousPin) route = new Navigator(pin.goal, pin)
  }
  marks.unshift(pin)
  saveLocal('pins', marks.map(pinData))
}
function floorChart() {
  showPanel(
    'map',
    heading('Rundgang · Grundriss', 'Freies Ziel wählen') +
      '<div id="ground"><div class="tools"><select aria-label="Bereich wählen"></select><button data-zoom="0.001" aria-label="Ganzen Grundriss zeigen">' +
      icon('expand') +
      '</button><button data-zoom="0.5" aria-label="Verkleinern">−</button><button data-zoom="2" aria-label="Vergrößern">+</button></div>' +
      '<canvas width="1600" height="792" aria-label="Grundriss mit Position und Blickrichtung"></canvas>' +
      '<div class="legend"><span>Standort</span><span>Ziel</span><span>' +
      (stick ? 'Mit zwei Fingern zoomen · Mit einem Finger verschieben' : 'Mausrad zum Zoomen · Ziehen zum Verschieben') +
      '</span></div>' +
      '<output aria-live="polite"></output><div class="tools"><button data-action="map">' +
      icon('left') +
      ' Deckplan</button><button data-remember>Punkt merken</button><button data-follow>' +
      icon('compass') +
      ' Zu Fuß</button></div></div>',
  )
  dialog.scrollTop = 0
  mountFloorChart($('ground'), world!.state, marks, (mark, store) => {
    if (store) remember(mark)
    else route = new Navigator(mark.goal, mark)
    dialog.close()
    if (store) notice('Punkt gemerkt · ' + mark.label)
    else announceRoute(mark.label)
  })
}
async function launchMission(mission: Mission, resume = false) {
  const saved = resume ? missionBook.open.get(mission.id) : undefined
  if (saved) {
    const p = saved.position
    await go(p.id, p.key, p)
    if (active !== p.id) return
  } else {
    const point = mission.start
    await go(point.id, point.goal.key, point)
    if (active !== point.id) return
  }
  route = new mission.route(saved?.index)
  storePosition()
}
async function beginTour() {
  if (query.has('rundgang')) {
    await go('stairs')
    if (world && active === 'stairs' && linkedPlan.length) {
      const tour = new CustomTour(linkedPlan)
      route = tour
      announceRoute(tour.label)
    }
    return
  }
  if (requestedMission) return launchMission(requestedMission)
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
function openRadioDrill(round: RadioDrill) {
  audio.stopMorse()
  showPanel('radio-drill', radioPanel(round))
  dialog.scrollTop = 0
  mountRadio(
    $('radio-practice'),
    round,
    (call, hz) => {
      audio.wake()
      audio.morse(call, hz)
    },
    () => {
      if (route !== round || !dialog.open || panel !== 'radio-drill') return
      advanceMission(round)
      if (route instanceof RadioDrill) return openRadioDrill(route)
      panel = ''
      dialog.close()
      audio.wake()
      audio.morse(round.lesson.call)
      world?.morse(round.lesson.call)
      notice('Funkübung beendet · MGY gesendet')
    },
    audio.enabled && controls.effects > 0,
  )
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
  stopMovement()
  stood = world.state.paused
  world.photograph(true)
  requestFrame()
  document.body.classList.add('photographing')
  canvas.style.cursor = 'grab'
  if (stick) $('hud').hidden = false
  bar.open(world.state.photo!)
}
function leavePhoto() {
  if (!world?.state.photo) return
  world.photograph(false)
  $('hud').hidden = !onTour()
  stopMovement()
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
async function enterTravel(next: TravelRoute, walk: boolean) {
  if (loading) return
  const a = next.entry.choices
  if (walk && onTour()) dialog.close()
  else {
    const p = walk && a.length > 1 ? destinationFor(next.role, a.slice(0, -1)) : next.point
    const corridor = walk && a.length === 1
    await go(p.id, p.goal.key, corridor ? undefined : { ...p, key: p.goal.key, pitch: p.pitch ?? -0.15 })
    if (active !== p.id) return
  }
  route = next
  storePosition()
  if (walk) notice('Folge dem Pfeil · ' + next.point.label)
}
const desk = travelDesk(travels, {
  show(html) {
    showPanel('travel', html)
    dialog.scrollTop = 0
  },
  save() {
    saveLocal('travels', travels)
  },
  leave() {
    if (onTour()) back()
  },
  enter(next, walk) {
    void enterTravel(next, walk).catch(screenError)
  },
  finish(next) {
    if (route instanceof TravelRoute) {
      route = next
      storePosition()
    }
  },
  home() {
    // Reopening an epilogue from the early menu does not enter the 3D tour.
    if (!active) dialog.close()
    else back()
  },
})
export function act(action: string) {
  // Context loss can interrupt loading itself. Keep recovery available
  // even when the renderer is still waiting for the driver.
  if (action === 'recover') {
    markWalk(true)
    if (interruptedWalk()) location.reload()
    else {
      const retry = new URL(location.href)
      retry.searchParams.set('sparmodus', '1')
      location.replace(retry.href)
    }
    return
  }
  if (loading) return
  if (world?.state.photo && action !== 'photo' && action !== 'full') return
  switch (action) {
    case 'motion':
      motion = !motion
      requestFrame()
      if (motion && !world) {
        $('home').classList.remove('sailing')
        $('underway').hidden = false
      }
      motionButton()
      break
    case 'back':
      if (active === 'orbit' && ashore) void lookOutside()
      else back()
      break
    case 'entry':
      showPanel('entry', entryGuide())
      mountEntryGuide()
      dialog.scrollTop = 0
      break
    case 'travel':
      desk.menu()
      break
    case 'backup':
      if (!active) {
        showPanel('backup', backupPanel)
        mountBackup($('inner'))
        dialog.scrollTop = 0
      }
      break
    case 'pass':
      if (dialog.open && (panel === 'history' || panel === 'missions')) {
        const current = missions.find((m) => route instanceof m.route)
        const canWalk = onTour() && active !== 'orbit' && !world?.state.swimming && !radio.running && telegram.stage !== 'sending'
        showPanel(
          'pass',
          passPanel(missionBook, journal.done.length, experiences.length, panel === 'history', canWalk, current?.id),
        )
        dialog.scrollTop = 0
        mountPass($('inner'))
      }
      break
    case 'missions':
      showPanel('missions', missionPanel(missionBook))
      dialog.scrollTop = 0
      break
    case 'tour':
      void beginTour().catch(screenError)
      break
    case 'continue':
      if (lastPosition) {
        const position = lastPosition
        const tour = restoreTour(lastView, marks, travels)
        void go(position.id, position.key, position).then(() => {
          if (active === position.id) route = tour
        })
      }
      break
    case 'history':
      journalPanel()
      dialog.scrollTop = 0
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
          void go('film').then(() => seek(6.9))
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
    case 'skipstop':
      if (route instanceof CustomTour) {
        const next = route.following()
        if (next) {
          route = next
          dialog.close()
          announceRoute(next.label)
        }
      }
      break
    case 'cancelroute':
      route = undefined
      dialog.close()
      break
    case 'radio-drill':
      if (onTour() && active !== 'orbit') {
        if (active === 'wireless') leaveRadio()
        route = new RadioDrill()
        dialog.close()
        notice('Funkübung · Folge dem Pfeil zur Morsetaste')
      }
      break
    case 'provisions':
      if (onTour() && active !== 'orbit') {
        route = new ProvisionRound()
        dialog.close()
        notice('Frühstücksdienst · Folge dem Pfeil zum Obst')
      }
      break
    case 'mail-round':
      if (onTour() && active !== 'orbit') {
        route = new MailRound()
        dialog.close()
        notice('Postdienst · Folge dem Pfeil zur Briefsortierung')
      }
      break
    case 'bath-round':
      if (onTour() && active !== 'orbit') {
        route = new BathRound()
        dialog.close()
        notice('Bäderrunde · Vom Trinkbrunnen zum Schwimmbecken')
      }
      break
    case 'training':
      if (onTour() && active !== 'orbit') {
        route = new GymRound()
        dialog.close()
        notice('Training · Jedes Gerät ausprobieren und wieder aufstehen')
      }
      break
    case 'fire-round':
      if (onTour() && active !== 'orbit') {
        route = new FireRound()
        dialog.close()
        notice('Kesselraum 3 · Mittlere Feuertüren öffnen und schließen')
      }
      break
    case 'drill':
      if (onTour() && active !== 'orbit') {
        route = new BridgeDrill()
        dialog.close()
        notice('Brückenwache · Folge dem Pfeil und bediene die Instrumente')
      }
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
      if (route instanceof TravelRoute && route.station(active, s.view, s.floor.tier, s.current?.key)) {
        $('tip').classList.remove('show')
        desk.meet(route)
        break
      }
      if (route instanceof Assignment && route.station(active, s.view, s.floor.tier)?.ready) {
        $('tip').classList.remove('show')
        showPanel('assignment', assignmentPanel(route))
        dialog.scrollTop = 0
        break
      }
      if (
        route instanceof RadioDrill &&
        route.station(active, s.view)?.ready &&
        telegram.stage !== 'sending'
      ) {
        $('tip').classList.remove('show')
        if (radio.running) leaveRadio()
        openRadioDrill(route)
        break
      }
      if (route instanceof ProvisionRound && route.station(active, s.view)?.ready) {
        $('tip').classList.remove('show')
        showPanel('provisions', provisionPanel(route))
        updateBasket($('inner'), route)
        dialog.scrollTop = 0
        dialog.querySelector<HTMLButtonElement>('[data-pack]')?.focus({ preventScroll: true })
        break
      }
      if (route instanceof MailRound && route.station(active, s.view)?.ready) {
        $('tip').classList.remove('show')
        if (route.puzzle) {
          showPanel('mail-round', mailPanel(route))
          dialog.scrollTop = 0
          dialog.querySelector<HTMLButtonElement>('[data-mail-answer]')?.focus({ preventScroll: true })
        } else {
          world!.hoistMail()
          record('mail-round')
          advanceMission(route)
          audio.tone(415, 65, 0.23, 0.13, true)
          notice('Postdienst beendet · Sack B für New York verladen')
        }
        break
      }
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
      if (s.action?.kind === 'keepsake' && s.current) {
        record('keepsake')
        showPanel('keepsake', keepsake(s.current))
        dialog.scrollTop = 0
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
          for (const button of dialog.querySelectorAll<HTMLButtonElement>('.lift-panel [data-lift]')) {
            button.onclick = () => {
              if (world?.takeLift(Number(button.dataset.lift))) record('lift')
              dialog.close()
            }
          }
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
          const task =
            route instanceof BridgeDrill && route.accepts(active, s.view, s.action.kind) ? route : undefined
          const fire =
            route instanceof FireRound &&
            route.accepts(active, s.compartment, s.action) &&
            s.action.furnaceOpen
              ? route
              : undefined
          const bath = route instanceof BathRound && route.completed(active, s.action) ? route : undefined
          const exercise = route instanceof GymRound && route.completed(active, s.action) ? route : undefined
          world!.use()
          if (bath) {
            advanceMission(bath)
            notice(route ? 'Brunnen geschlossen · Weiter zum Dampfbad' : 'Bäderrunde beendet · Zurück am Beckenrand')
          } else if (exercise) {
            advanceMission(exercise)
            notice(route ? 'Weiter zum nächsten Gerät' : 'Training beendet · Alle vier Geräte ausprobiert')
          } else if (fire) {
            advanceMission(fire)
            notice(
              route
                ? 'Tür geschlossen · ' + route.mark!.label
                : 'Heizerrunde beendet · Drei Feuerstände geprüft',
            )
          } else if (task) {
            advanceMission(task)
            notice(
              route
                ? 'Aufgabe erfüllt · ' + route.mark!.label
                : 'Brückenwache beendet · Alle fünf Instrumente bedient',
            )
          }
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
      void toggleFullscreen()
      break
    case 'day':
      // Day, evening, night and round again.
      if (light().evening) light().evening = false
      else light().evening = light().night = !light().night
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
        if (!s.paused) world.resumeClock()
        requestFrame()
        actionButtons('pause', s.paused ? 'play' : 'pause', s.paused ? 'Weiter' : 'Pause')
        reveal()
      }
      break
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  if (b.closest('#radio-practice')) return
  if (b.dataset.trip && dialog.open && !loading) {
    if (b.dataset.trip === 'download' && b.closest('.journey')) {
      void downloadCard(b)
    } else if (panel === 'travel') desk.handle(b.dataset.trip)
    else if (panel === 'history' && b.dataset.trip === 'jump' && route instanceof TravelRoute)
      void enterTravel(route, false).catch(screenError)
    return
  }
  if (b.dataset.filter && panel === 'missions') {
    filterMissions($('inner'), b.dataset.filter)
    return
  }
  if (b.dataset.passWalk && dialog.open && (panel === 'pass' || panel === 'map')) {
    const mission = missions.find((m) => m.id === b.dataset.passWalk)
    if (mission && onTour() && active !== 'orbit') {
      storePosition()
      route = new mission.route(missionBook.open.get(mission.id)?.index)
      dialog.close()
      storePosition()
      notice(mission.title + ' · ' + route.mark!.label)
    }
    return
  }
  if (b.dataset.mission || b.dataset.restart) {
    const mission = missions.find((m) => m.id === (b.dataset.mission ?? b.dataset.restart))
    if (mission && !loading && dialog.open && (panel === 'missions' || panel === 'pass'))
      void launchMission(mission, !!b.dataset.mission).catch(screenError)
    return
  }
  if (dialog.open && panel === 'assignment' && route instanceof Assignment && b.closest('.ship-story')) {
    if (operate($('inner'), b)) return
    if (b.dataset.answer === undefined) return
    const { answer, hint, note } = route.task
    if (Number(b.dataset.answer) !== answer) {
      b.disabled = true
      $('clue').textContent = hint
      $('clue').scrollIntoView({ block: 'nearest' })
      return
    }
    const title = stories[route.story].title
    advanceMission(route)
    showPanel(
      'result',
      heading(title, route ? 'Notiz hinzugefügt' : 'Auftrag erfüllt') +
        '<section class="ship-story"><div class="keepsake">' +
        note +
        '</div>' +
        (route instanceof Assignment
          ? '<p>Weiter zu ' +
            route.task.point.name +
            '</p><button data-travel>Direkt zur nächsten Station →</button><button data-dismiss>Zu Fuß weiter</button>'
          : '<p>Der Stempel steht in deinem Bordpass.</p><button data-dismiss>Weiter erkunden</button>') +
        '</section>',
    )
    dialog.scrollTop = 0
    return
  }
  if (panel === 'result' && dialog.open) {
    if (b.hasAttribute('data-dismiss')) {
      dialog.close()
      return
    }
    if (b.hasAttribute('data-travel') && route instanceof Assignment) {
      const next = route,
        point = next.task.point
      dialog.close()
      void go(point.id, point.goal.key, point)
        .then(() => {
          if (active === point.id) {
            route = next
            storePosition()
          }
        })
        .catch(screenError)
      return
    }
  }
  if (route instanceof ProvisionRound && dialog.open && panel === 'provisions') {
    if (b.dataset.pack !== undefined) {
      route.toggle(Number(b.dataset.pack))
      updateBasket($('inner'), route)
      return
    }
    if (b.hasAttribute('data-load') && route.remaining === 0) {
      advanceMission(route)
      dialog.close()
      notice(route ? 'Verladen · Weiter zu ' + route.mark!.label : 'Frühstücksdienst beendet · Der Wagen ist voll beladen')
      return
    }
  }
  if (b.dataset.mailAnswer !== undefined && route instanceof MailRound && dialog.open && panel === 'mail-round') {
    if (!route.puzzle) return
    const { answer, hint } = route.puzzle
    if (Number(b.dataset.mailAnswer) !== answer) {
      b.disabled = true
      $('mailHint').textContent = hint
      dialog.querySelector<HTMLButtonElement>('[data-mail-answer]:enabled')?.focus()
      $('mailHint').scrollIntoView({ block: 'nearest' })
      return
    }
    advanceMission(route)
    dialog.close()
    notice('Richtig · ' + route!.mark!.label)
    return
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
    saveLocal('pins', marks.map(pinData))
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
    if (panel === 'radio-drill') {
      const key = e.key.toUpperCase()
      if (/^[A-Z.-]$/.test(key)) {
        e.preventDefault()
        dialog.querySelector<HTMLButtonElement>(`[data-key="${key}"]`)?.click()
        return
      }
    }
    const typing = (e.target as Element).closest?.('input:not([type=range],[type=checkbox]),textarea,select')
    // Letters and digits go to the search at once. M closes the plan again.
    if (!typing && panel === 'map' && e.code !== 'KeyM' && /^[\p{L}\d]$/u.test(e.key)) $('finder')?.focus()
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
  stopMovement()
  mouse.release()
})
document.addEventListener('visibilitychange', () => {
  audio.samples?.pauseLoading(document.hidden || !audio.enabled)
  if (document.hidden) {
    // A background tab has not demonstrated that the walk renders reliably.
    if (active && stableWalkTimer) {
      clearTimeout(stableWalkTimer)
      stableWalkTimer = 0
      watchingStart = true
    }
    stopMovement()
    mouse.release()
    audio.update('', 0, false, true)
  } else {
    if (active) world?.resumeClock()
    requestFrame()
  }
})
canvas.onpointerdown = canvas.onpointermove = reveal
canvas.onwheel = (e) => {
  const photo = world?.state.photo
  if (photo) {
    photo.zoom(Math.exp(-e.deltaY * 0.0012))
    bar.show()
  } else if (world && active === 'orbit') world.state.orbitDistance += e.deltaY * 0.115
}
const filmClock = $('filmClock')
let displayedSecond = -1
function filmTimestamp(second: number) {
  return Math.floor(second / 60) + ':' + String(second % 60).padStart(2, '0')
}
function displayFilmTime(time: number) {
  const tick = Math.round(time * 100) / 100
  if (scrub.valueAsNumber !== tick) scrub.value = String(tick)
  const second = Math.floor(time)
  if (second === displayedSecond) return
  displayedSecond = second
  filmClock.textContent = filmTimestamp(second) + ' / ' + filmTimestamp(duration)
  scrub.setAttribute('aria-valuetext', second + ' von ' + duration + ' Sekunden')
}
scrub.max = String(duration)
scrub.oninput = () => seek(Number(scrub.value))
function seek(time: number) {
  if (!world || active !== 'film') return
  // The slider can send many events between two displayed frames. Keep the
  // latest requested time and present it once, without advancing the clock.
  world.state.filmTime = Math.max(0, Math.min(duration - 0.5, time))
  displayFilmTime(world.state.filmTime)
  redraw = true
  requestFrame()
  reveal()
}
$('cinema').onpointermove = reveal
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  const mobile = onPhone()
  if (mobile) {
    clearTimeout(stableWalkTimer)
    stableWalkTimer = 0
    watchingStart = false
    markWalk(true)
  }
  back()
  screenError('Die Grafikverbindung wurde unterbrochen.', mobile)
})
// Setting hidden=true again still mutates the attribute on every frame.
function setHidden(element: HTMLElement, hidden: boolean) {
  if (element.hidden !== hidden) element.hidden = hidden
}
let litTravel: TravelRoute | undefined
const pace = new Pace()
let framePending = false
function requestFrame() {
  if (framePending) return
  framePending = true
  requestAnimationFrame(loop)
}
function loop(now: number) {
  framePending = false
  // Some web views continue delivering frames to a hidden document.
  if (active && document.hidden) return
  if (active && !pace.ready(now, effectiveRate())) {
    requestFrame()
    return
  }
  try {
    const story = route instanceof TravelRoute ? route : undefined
    if (world && litTravel !== story) {
      litTravel = story
      const chapter = story?.entry.choices.length
      travelLight = chapter ? { night: chapter >= 4, evening: chapter === 4 } : undefined
      world.state.night = light().night
      world.state.evening = light().evening
      timeButton()
      redraw = true
    }
    if (!active) return menuFrame(now)
    if (world) {
      const preview = redraw && (active === 'film' ? !world.state.photo : dialog.open)
      world.present(now, preview)
      if (samplesAfterDraw && !world.fitting && !document.hidden) {
        samplesAfterDraw = false
        requestAnimationFrame(() => audio.loadSamples())
      }
      if (watchingStart && !world.fitting && !document.hidden) {
        watchingStart = false
        if (recovering) notice('Sparmodus · Vereinfachte Grafik und 30 Bilder pro Sekunde')
        stableWalkTimer = window.setTimeout(() => {
          stableWalkTimer = 0
          markWalk(false)
        }, 4000)
      }
      // A quality change can defer the canvas resize until shaders are
      // ready. A paused view then needs its preview on that final frame.
      redraw = preview && world.fitting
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
        if (active === 'wireless') listenRadio(now)
      }
      // Keep rendering previews and tracking the room, but suspend the
      // walking HUD while a panel or the photo camera owns the controls.
      if (onTour() && !dialog.open && !world.state.photo) {
        const s = world.state
        const d = hallDeck(active)
        touch?.walking(!s.swimming && !s.climbing && s.action?.kind !== 'rise')
        const mailStore = active === 'mail' && s.floor.height(s.view.x, s.view.z) < -1.3716
        if (active === 'mail') menuDeck = mailStore ? 8 : 7
        const upperDining = active === 'third' && s.floor.height(s.view.x, s.view.z) > 1.32
        const onGallery = active === 'squash' && s.floor.height(s.view.x, s.view.z) > 1.4
        const stairDeck = active === 'stairs' ? deckOnStairs(s.floor.tier) : -1
        if (stairDeck >= 0) menuDeck = stairDeck
        if (active === 'third') menuDeck = upperDining ? 5 : 6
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
        if (!s.climbing && route?.reached(active, s.current, s.view, s.floor, s.compartment)) {
          const arrival = route.mark?.label ?? nameOf(route.goal)
          if (route instanceof CustomTour || route instanceof BathRound) {
            if (route instanceof BathRound) advanceMission(route)
            else route = route.following()
            notice((route ? 'Angekommen · ' : 'Rundgang beendet · ') + arrival)
          } else if (route instanceof WatchRoute) {
            advanceMission(route)
            notice(route ? arrival : 'Brückenrundgang beendet · Freitreppe auf dem A-Deck')
          } else {
            notice('Angekommen · ' + arrival)
            route = undefined
          }
        }
        const station = route instanceof BridgeDrill && route.atStation(active, s.view) ? route : undefined
        const fire =
          route instanceof FireRound
            ? route.station(active, s.compartment, s.floor.tier, s.view, s.action)
            : undefined
        const gym = route instanceof GymRound ? route.station(active, s.view, s.action) : undefined
        const bath = route instanceof BathRound ? route.station(active, s.view, s.action) : undefined
        const job =
          route instanceof TravelRoute
            ? route.station(active, s.view, s.floor.tier, s.current?.key)
            : route instanceof Assignment
              ? route.station(active, s.view, s.floor.tier)
              : route instanceof MailRound || route instanceof ProvisionRound || route instanceof RadioDrill
                ? route.station(active, s.view)
                : undefined
        const guidance =
          job ??
          bath ??
          gym ??
          fire ??
          (station
            ? {
                toward: station.face(s.view),
                distance: 0,
                label: station.accepts(active, s.view, s.action?.kind)
                  ? stick
                    ? 'Goldene Taste antippen'
                    : 'R drücken'
                  : 'Zum Instrument drehen',
              }
            : route && !s.swimming && !s.climbing
              ? route.next(active, s.floor, s.view, s.compartment)
              : undefined)
        drawMap(s, performance.now(), guidance?.toward)
        setHidden($('routeName'), !guidance)
        if (!guidance && $('routeName').textContent) $('routeName').textContent = ''
        setHidden($('guide'), !guidance && (d < 0 || !!s.current))
        if (guidance && route) {
          const { x, z } = guidance.toward
          $('bearing').style.transform =
            'rotate(' + (s.view.yaw + Math.atan2(x - s.view.x, s.view.z - z)) + 'rad)'
          const goal =
            route instanceof CustomTour
              ? route.label
              : (route.mark?.label ?? (route.goal.number ? code(route.goal) : route.goal.title))
          if ($('routeName').textContent !== goal) $('routeName').textContent = goal
          const text =
            station || fire || gym || bath || job
              ? guidance.label
              : guidance.label + ' · ' + Math.ceil(guidance.distance) + ' m'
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
          (job?.ready ? job.label : undefined) ??
          wireAction() ??
          (active === 'wireless' && radio.running
            ? ''
            : s.night && s.action?.kind === 'morse' && telegram.stage !== 'sending'
              ? 'Kopfhörer aufsetzen'
              : s.action?.label) ??
          (s.nearby
            ? addressed(encounter(whereabouts(), s.nearby, light().night, light().evening).name) +
              ' ansprechen'
            : '')
        if ($('meet').dataset.label !== label) {
          $('meet').dataset.label = label
          $('meet').innerHTML = (stick ? '' : '<kbd>R</kbd>') + label
        }
        setHidden(
          $('meet'),
          !label ||
            (!$('speech').hidden && !job?.ready && (!s.action || radio.running) && !wireAction()) ||
            (s.action?.kind === 'morse' &&
              (telegram.stage === 'sending' || (!job?.ready && telegram.stage === 'receipt' && !$('speech').hidden))),
        )
      }
      if (active === 'film') {
        $('fade').style.opacity = String(world.state.fade)
        displayFilmTime(world.state.filmTime)
      } else if (now - savedAt > 3500) {
        savedAt = now
        storePosition()
      }
      // Finish outstanding GPU work before resting. A preview, seek,
      // resize, photo or resume action requests the next frame explicitly.
      if (
        world.state.paused &&
        (active === 'film' || dialog.open) &&
        !world.state.photo &&
        !redraw &&
        !world.fitting &&
        !world.packing.pending
      ) {
        if (onTour()) storePosition()
        return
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
  requestFrame()
}
motionButton()
visibility()
// Let visitors choose a destination while WebGL and the rooms are loading.
$('home').classList.add('preparing')
if (query.has('reise')) desk.menu()
$('busy').hidden = true
$('underway').hidden = !motion
