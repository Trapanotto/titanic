import { boardDeparture, boardKey } from './rescueTurns.ts'
import { limitedHardware } from './renderLimits.ts'
import { nightVoice } from './nightVoice.ts'
import { SignalSounds } from './nightSignalSound.ts'
import { claraDrawing } from './nightClara.ts'
import { soundTrial } from './nightTrial.ts'
import { rescueClock, rescueProgress, rescueReport, rescueStart, rescueSteps } from './nightRescue.ts'
import { telegramDesk } from './nightTelegram.ts'
import { skies, skyPrint } from './nightChart.ts'
import { nightAlbum } from './nightAlbum.ts'
import { harbourNotes, harbourPrint } from './nightHarbour.ts'
import { NightPad } from './nightPad.ts'
import { voyageStops, voyageArt, showVoyageFrame } from './nightTimeline.ts'
import { guideCue, NightStereo } from './nightStereo.ts'
import { scenes, startScene, completedScenes, sceneIds, sceneIllustration } from './nightStarts.ts'
import { stops, walkableLine, walkRoute } from './nightWalk.ts'
import { LampSignal, distress } from './nightMorse.ts'
import { sketchArt } from './nightSketch.ts'
import { NightReplay } from './nightReplay.ts'
import { nightControls, stickInput } from './nightControls.ts'
import { NightQuality, nightMode } from './nightQuality.ts'
import { NightCues, nightLevels, soundCaption } from './nightAudio.ts'
import { postcard, postcardInsets } from './nightPostcard.ts'
import { nightSave, restoreNight } from './nightSave.ts'
import { boatOptions, forecastNight, nightMap, rehearseRoute } from './nightMap.ts'
import { clipUrl } from './clips.ts'
import {
  Night,
  walkingSpeed,
  wadingLimit,
  area,
  clamp,
  clock,
  closedAt,
  depth,
  events,
  launches,
  sketches,
  strokeCount,
  strokeSeconds,
  beatWindow,
} from './night.ts'
import type { nightScene } from './nightScene.ts'
import { readLocal, saveLocal, preferences as parsePreferences } from './userSettings.ts'

const el = (id: string) => document.getElementById(id)!
const canvas = el('ocean') as HTMLCanvasElement
const sound = el('sound') as HTMLInputElement
const pace = el('pace') as HTMLSelectElement
const quality = new NightQuality(limitedHardware())
const graphics = el('graphics') as HTMLSelectElement
graphics.value = nightMode(readLocal('night.quality.v1'))
graphics.onchange = () => saveLocal('night.quality.v1', graphics.value)
const freeView = el('freeView') as HTMLInputElement
const viewKey = 'night.freeView.v1'
let watchUntil = 0
function applyView() {
  watchUntil = 0
  el('instruments').classList.toggle('freeView', freeView.checked)
  el('immersive').setAttribute('aria-pressed', String(freeView.checked))
}
freeView.checked = readLocal(viewKey) === true
applyView()
freeView.onchange = () => {
  applyView()
  saveLocal(viewKey, freeView.checked)
}
el('immersive').onclick = () => freeView.click()
const followView = el('followView') as HTMLInputElement
followView.checked = readLocal('night.follow.v1') === true
followView.onchange = () => saveLocal('night.follow.v1', followView.checked)
const mixKey = 'night.audio.v1'
const savedMix = readLocal(mixKey) as { captions?: boolean; stereo?: boolean; guide?: boolean; spoken?: boolean } | null
const preferences = parsePreferences(savedMix ?? readLocal('settings'), false)
sound.checked = preferences.sound
const captions = el('captions') as HTMLInputElement
captions.checked = savedMix?.captions === true
const spoken = el('spokenGoals') as HTMLInputElement
spoken.checked = savedMix?.spoken === true
const narrator = nightVoice(spoken, el('voiceHint'))
const spatial = new NightStereo()
const stereo = el('stereo') as HTMLInputElement
stereo.checked = savedMix?.stereo === true
stereo.hidden = typeof AudioContext === 'undefined' || !AudioContext.prototype.createStereoPanner
if (stereo.hidden) stereo.parentElement!.hidden = true
const audioGuide = el('audioGuide') as HTMLInputElement
audioGuide.checked = stereo.checked && savedMix?.guide === true
el('guideSetting').hidden = stereo.hidden
let signalCaption = ''
let signalUntil = 0
let caption = ''
let captionUntil = 0
let dialogueUntil = 0
function saveMix() {
  saveLocal(mixKey, {
    sound: sound.checked,
    captions: captions.checked,
    stereo: stereo.checked,
    guide: audioGuide.checked,
    spoken: spoken.checked,
    ambience: preferences.ambience,
    effects: preferences.effects,
  })
}
sound.onchange = captions.onchange = spoken.onchange = saveMix
stereo.onchange = () => {
  if (!stereo.checked) audioGuide.checked = false
  saveMix()
}
audioGuide.onchange = () => {
  if (audioGuide.checked) stereo.checked = true
  saveMix()
}
for (const [id, key] of [
  ['ambient', 'ambience'],
  ['action', 'effects'],
] as const) {
  const slider = el(id + 'Level') as HTMLInputElement
  const value = el(id + 'Value')
  slider.value = String(Math.round(preferences[key] * 100))
  value.textContent = slider.value + ' %'
  slider.oninput = () => {
    preferences[key] = slider.valueAsNumber / 100
    value.textContent = slider.value + ' %'
  }
  slider.onchange = saveMix
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const keys = new Set<string>()
let game = new Night()
let replay = new NightReplay()
function rememberChapter(title: string) {
  replay.record(game, { yaw, pitch, lantern }, title)
}
let animation = 0
let running = false,
  loading = false,
  assist = false
let yaw = 0,
  pitch = -0.13,
  step = 0,
  time = 0,
  previous = 0
// Keep the visible angle separate from the saved walking direction during a flare.
const lastView = { yaw: 0, pitch: 0 }
let draw: Awaited<ReturnType<typeof nightScene>> | undefined
let cues = new NightCues(game, time)
let signals = new SignalSounds(game)
const ambience: HTMLAudioElement[] = []
const sounds = new Map<string, HTMLAudioElement>()
function prepareAudio() {
  for (const [i, name] of ['engine', 'wind', 'ocean1', 'ocean3'].entries()) {
    const audio = ambience[i] ?? new Audio(clipUrl(name))
    spatial.attach(audio, name, game, yaw)
    audio.loop = true
    audio.volume = 0
    ambience[i] = audio
  }
}
const stopTrial = soundTrial(spatial, ambience, prepareAudio, preferences)
function play(name: string, gain = 0.38, level = preferences.effects) {
  if (!running) return
  if (captions.checked && time >= dialogueUntil) {
    const text = soundCaption(name, game)
    if (text && (!name.startsWith('wave') || time >= captionUntil)) {
      caption = text
      captionUntil = time + 2.7
    }
  }
  if (!sound.checked || level === 0) return
  let a = sounds.get(name)
  if (!a) {
    a = new Audio(clipUrl(name))
    sounds.set(name, a)
  }
  spatial.attach(a, name, game, yaw)
  a.volume = clamp(gain * level)
  a.currentTime = 0
  void a.play().catch(() => {})
}
function mix(dt: number) {
  if (!sound.checked && !captions.checked) return
  const cue = cues.update(game, time)
  if (cue) play(cue.name, cue.gain, preferences.ambience)
  const signal = signals.update(game)
  if (signal) {
    if (sound.checked) spatial.signal(signal.kind, signal.x, signal.z, lastView.yaw, preferences.effects)
    if (captions.checked) {
      signalCaption =
        signal.kind === 'launch'
          ? 'Eine Notrakete zischt empor'
          : 'Ein Knall über dem Wasser · Funken knistern'
      signalUntil = time + (signal.kind === 'launch' ? 1.8 : 2.6)
    }
  }
  if (sound.checked) spatial.update(game, lastView.yaw)
  if (!sound.checked || !preferences.ambience) return
  const levels = nightLevels(game, time)
  const fade = 1 - Math.exp(-dt * 4)
  ambience.forEach((audio, i) => {
    const target = levels[i] * preferences.ambience * 0.42
    const delta = target - audio.volume
    if (Math.abs(delta) > 0.0005) audio.volume += delta * fade
    else if (target === 0 && audio.volume) audio.volume = 0
  })
}
const controlKey = 'night.controls.v1'
const controls = nightControls(readLocal(controlKey))
const switches = ['walk', 'right', 'large', 'turn', 'tap'] as const
for (const key of switches) {
  const input = el(key + 'Stick') as HTMLInputElement
  input.checked = controls[key]
  el('instruments').classList.toggle(key + 'Stick', controls[key])
  input.onchange = () => {
    controls[key] = input.checked
    el('instruments').classList.toggle(key + 'Stick', input.checked)
    saveLocal(controlKey, controls)
  }
}
const lookSpeed = el('lookSpeed') as HTMLInputElement
lookSpeed.value = String(controls.speed * 100)
el('speedValue').textContent = lookSpeed.value + ' %'
lookSpeed.oninput = () => {
  controls.speed = lookSpeed.valueAsNumber / 100
  el('speedValue').textContent = lookSpeed.value + ' %'
}
lookSpeed.onchange = () => saveLocal(controlKey, controls)
el('resetControls').onclick = () => {
  Object.assign(controls, nightControls(null))
  for (const key of switches) {
    const input = el(key + 'Stick') as HTMLInputElement
    input.checked = controls[key]
    el('instruments').classList.toggle(key + 'Stick', controls[key])
  }
  lookSpeed.value = String(controls.speed * 100)
  el('speedValue').textContent = lookSpeed.value + ' %'
  saveLocal(controlKey, controls)
}
const stick = el('stick')
let tap: { x: number; y: number; at: number; action: string } | undefined
let xStick = 0,
  yStick = 0,
  thumb = -1,
  look = -1,
  lastX = 0,
  lastY = 0
let waypoints: Night['player'][] = []
let destination: Night['player'] | undefined
let floorTap: { x: number; y: number; start: number } | undefined
let stalledSeconds = 0
let detour = false
function auto(on: boolean, path: Night['player'][] = [], rerouting = false) {
  stalledSeconds = 0
  detour = rerouting
  floorTap = undefined
  waypoints = [...path]
  destination = waypoints.shift()
  if (on) watchingSince = undefined
  assist = on
  el('assist').setAttribute('aria-pressed', String(on))
  el('assist').textContent = on ? 'Anhalten' : 'Weg folgen'
}
function resetStick() {
  tap = undefined
  thumb = -1
  xStick = yStick = 0
  stick.firstElementChild!.setAttribute('style', '')
}
const plan = el('escapePlan') as HTMLDetailsElement
const sheet = el('letterSheet') as HTMLDetailsElement
const closing = el('closing') as HTMLSelectElement
const lines = {
  none: '',
  song: 'P. S. Weißt du noch, wie wir am Klavier immer um die rechte Hand gestritten haben? Diesmal gehört sie dir.',
  garden:
    'P. S. Heb mir im Garten ein kleines Beet auf. In meiner Tasche stecken noch die Samen der blauen Kornblumen.',
}
const replies = {
  none: 'Clara faltet das Blatt auseinander. Sie holt ihre Stifte und zeichnet eine kleine Möwe über die drei blauen Linien.',
  song: 'Clara setzt sich ans Klavier. Sie spielt die linke Hand und lässt rechts auf der Bank Platz für Emilie.',
  garden:
    'Clara steckt vier kleine Stäbe in die Erde. Auf ein Stück Holz schreibt sie „Emilies Kornblumen“ und stellt es ans Beet.',
}
function showLetter() {
  sheet.open = false
  sheet.hidden = game.letter !== 'carried' && game.letter !== 'delivered'
  el('letterChoices').hidden = game.letter !== 'carried' || !!game.ended
  closing.value = game.postscript
  el('postscript').textContent = lines[game.postscript]
}
closing.onchange = () => {
  if (running || game.ended || game.letter !== 'carried') return
  if (closing.value !== 'none' && closing.value !== 'song' && closing.value !== 'garden') return
  game.postscript = closing.value
  el('postscript').textContent = lines[game.postscript]
  el('saveStatus').textContent = storeNight(pauseKey)
    ? 'Brief in der letzten Pause gesichert.'
    : 'Automatisches Speichern nicht möglich.'
}
el('foldLetter').onclick = () => void begin(false)
const journal = el('journal') as HTMLDetailsElement
el('downloadJournal').onclick = () => {
  const lines = [
    'R.M.S. Titanic · Die letzte Nacht',
    'Mein Logbuch · Fiktive Reise · Bordzeit',
    '',
    ...game.logbook.map(({ at, text }) => clock(at) + '  ' + text),
  ]
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }))
  link.download = 'Titanic-Logbuch-' + clock(game.minutes).replace(':', '') + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
const mapTime = el('mapTime') as HTMLInputElement
const mapEvent = el('mapEvent') as HTMLSelectElement
const milestones = [
  { at: launches[0], title: 'Boot an Backbord' },
  { at: closedAt, title: 'Treppensperre' },
  { at: launches[1], title: 'Boot an Steuerbord' },
  { at: 146, title: 'Stromausfall' },
  { at: 160, title: 'Ende der Überfahrt' },
]
const mapStop = el('mapStop') as HTMLSelectElement
stops.forEach((stop, i) => mapStop.add(new Option(stop.name, String(i))))
mapStop.onchange = () => {
  const boat = mapStop.value ? stops[Number(mapStop.value)]?.boat : undefined
  if (boat !== undefined && !el('boatOptions').hidden) boatButtons[boat].click()
  else drawPlan()
}
let mapPath: Night['player'][] | undefined
const boatButtons = [el('choosePort'), el('chooseStarboard')]
function compareBoats(future: boolean) {
  const options = future ? [] : boatOptions(game, Number(pace.value))
  el('boatOptions').hidden = !options.length
  for (const [i, option] of options.entries()) {
    const button = boatButtons[i]
    button.setAttribute('aria-pressed', String(option.selected))
    const heading = document.createElement('strong')
    heading.textContent = (option.selected ? '✓ ' : '') + option.side
    const distance = !Number.isFinite(option.walk)
      ? 'Weg blockiert'
      : option.walk === 0
        ? 'Am Boot'
        : 'ca. ' + Math.ceil(option.walk) + ' s Fußweg'
    button.replaceChildren(heading, clock(option.launch), document.createElement('br'), distance)
    if (option.selected) {
      const remaining = Math.floor(option.seconds)
      const timeLeft = Math.floor(remaining / 60) + ' min ' + (remaining % 60) + ' s'
      const warning = option.seconds <= option.walk + 1 ? ' · Zeit zum Einsteigen knapp' : ''
      label('boatTiming', 'Bis zur Abfahrt bei diesem Tempo · ' + timeLeft + warning)
    }
  }
}
boatButtons.forEach(
  (button, i) =>
    (button.onclick = () => {
      if (running || loading || !game.canSwitchBoat || el('boatOptions').hidden) return
      if (i !== game.boat) game.switchBoat()
      mapStop.value = ''
      drawPlan()
      label('pausedGoal', game.target.text)
      if (!storeNight(pauseKey)) label('saveStatus', 'Automatisches Speichern nicht möglich.')
    }),
)
const routeTrial = el('routeTrial') as HTMLDetailsElement
const routeLeg = el('routeLeg') as HTMLSelectElement
const routeDelay = el('routeDelay') as HTMLInputElement
routeDelay.oninput = drawTrial
function drawTrial() {
  if (!routeTrial.open || routeTrial.hidden) return
  label('routeDelayValue', routeDelay.value + ' s')
  const previousLeg = routeLeg.selectedIndex
  const { legs, boat, seconds, reason, spare } = rehearseRoute(
    game,
    Number(pace.value),
    routeDelay.valueAsNumber,
  )
  const result =
    boat >= 0 ? 'Einstieg an ' + (boat === 0 ? 'Backbord' : 'Steuerbord') : reason || 'Keine Route gefunden'
  const reserve = routeReserve(spare)
  label(
    'routeResult',
    result +
      ' · ca. ' +
      Math.round(seconds) +
      ' s Spielzeit' +
      (boat >= 0 ? ' · ' + reserve + ' Reserve' : ''),
  )
  el('routeResult').classList.toggle('tight', boat < 0 || spare < 3)
  routeLeg.replaceChildren(
    ...legs.map((leg, i) => new Option(i + 1 + '. ' + clock(leg.at) + ' · ' + leg.action, String(i))),
  )
  if (previousLeg >= 0) routeLeg.selectedIndex = Math.min(previousLeg, legs.length - 1)
  function showLeg() {
    const leg = legs[routeLeg.selectedIndex]
    const elapsed = legs[routeLeg.selectedIndex - 1]?.seconds ?? 0
    label(
      'routeSplit',
      leg
        ? 'Etappe · ' + Math.round(leg.seconds - elapsed) + ' s · Gesamt ' + Math.round(leg.seconds) + ' s'
        : '',
    )
    el('routeChart').innerHTML = leg
      ? nightMap(leg.start, yaw, { name: leg.action, path: leg.path }).markup
      : ''
  }
  routeLeg.onchange = showLeg
  showLeg()
}
routeTrial.ontoggle = drawTrial
pace.addEventListener('change', () => {
  if (!plan.hidden && (game.canSwitchBoat || routeTrial.open)) drawPlan()
})
function drawPlan() {
  const preview = forecastNight(game, mapTime.valueAsNumber)
  const future = preview.minutes > game.minutes
  compareBoats(future)
  routeTrial.hidden = future || game.aboard >= 0 || game.boat < 0
  drawTrial()
  mapStop.hidden = future || game.aboard >= 0 || game.boat < 0
  const stop = mapStop.hidden || !mapStop.value ? undefined : stops[Number(mapStop.value)]
  mapPath = stop ? walkRoute(game.player, stop, game.minutes) : undefined
  const chart = nightMap(preview, yaw, stop ? { name: stop.name, path: mapPath } : undefined)
  label('mapGuide', stop ? 'Zum Ziel gehen' : 'Weg folgen')
  el('nightMap').innerHTML = chart.markup
  el('mapClock').textContent = clock(preview.minutes) + (future ? ' · Vorschau' : ' · jetzt')
  mapTime.setAttribute('aria-valuetext', el('mapClock').textContent!)
  mapEvent.value = !future
    ? 'now'
    : milestones.some((m) => m.at === preview.minutes)
      ? String(preview.minutes)
      : ''
  el('mapHint').textContent = future
    ? 'Am Standort · ' + Math.round(preview.water * 100) + ' cm Wasser'
    : 'Die Bordzeit bleibt stehen.'
  el('mapNow').hidden = !future
  el('mapGuide').hidden = future || !chart.canGuide
}
function resetPlan() {
  routeTrial.open = false
  routeLeg.replaceChildren()
  mapStop.value = ''
  el('forecast').hidden = game.aboard >= 0
  const custom = new Option('Eigene Vorschau', '')
  custom.disabled = true
  mapEvent.replaceChildren(
    new Option('Jetzt · ' + clock(game.minutes), 'now'),
    custom,
    ...milestones
      .filter((m) => m.at > game.minutes)
      .map((m) => new Option(clock(m.at) + ' · ' + m.title, String(m.at))),
  )
  mapTime.min = String(Math.floor(game.minutes))
  mapTime.value = mapTime.min
  drawPlan()
}
mapEvent.onchange = () => {
  mapTime.value = mapEvent.value === 'now' ? mapTime.min : mapEvent.value
  drawPlan()
}
mapTime.oninput = drawPlan
el('mapNow').onclick = resetPlan
function routeReserve(spare: number) {
  if (spare < 1) return 'unter 1 s'
  return spare >= 60
    ? Math.floor(spare / 60) + ' min ' + Math.floor(spare % 60) + ' s'
    : Math.floor(spare) + ' s'
}
const chapter = el('chapter') as HTMLSelectElement
el('suggestChapter').onclick = () => {
  const result = replay.latestRoute()
  if (result) {
    chapter.value = String(result.index)
    showChapter()
    const boat = result.boat === 0 ? 'Backbord' : 'Steuerbord'
    label(
      'chapterAdvice',
      'Probe ab ' +
        chapter.selectedOptions[0].text +
        ' · ' +
        boat +
        ' mit ' +
        routeReserve(result.spare) +
        ' Reserve bei einer Sekunde pro Aktion. Mit „Ab hier spielen“ startest du dort.',
    )
  } else {
    label(
      'chapterAdvice',
      'Bei einer Sekunde pro Aktion erreicht die Wegführung aus keinem gespeicherten Abschnitt ein Boot.',
    )
  }
  el('chapterAdvice').hidden = false
}
function showChapter() {
  el('chapterAdvice').hidden = true
  const info = replay.preview(Number(chapter.value))
  const preview = el('chapterPreview')
  preview.replaceChildren()
  if (!info) return
  for (const line of [info.location, info.gear, info.status, info.next]) {
    if (!line) continue
    const row = document.createElement('div')
    row.textContent = line
    preview.append(row)
  }
}
chapter.onchange = showChapter
const showTelegram = telegramDesk((card, title) => photoAlbum.store(card, title))
const trunk = el('trunk') as HTMLDetailsElement
const dialSymbols = ['☸', '≋', '⚓︎', '★']
const dialNames = ['Rad', 'Wellen', 'Anker', 'Stern']
const dials = [0, 0, 0]
const dialButtons = el('trunkDials').querySelectorAll('button')
const printButtons = el('harbourPrint').querySelectorAll('button')
function inspectPrint(index: number) {
  printButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)))
  label('harbourNote', harbourNotes[index] ?? 'Tippe auf eine Zahl, um Pauls Notizen zu lesen.')
}
printButtons.forEach((button, i) => (button.onclick = () => inspectPrint(i)))
function revealPrint() {
  if (!el('harbourPrint').querySelector('svg'))
    el('harbourPrint').insertAdjacentHTML('afterbegin', harbourPrint)
  inspectPrint(-1)
  el('trunkPicture').hidden = false
}
function showTrunk() {
  trunk.hidden = !game.trunkOpen
  trunk.open = false
  el('trunkPuzzle').hidden = game.trunkOpen
  if (game.trunkOpen) revealPrint()
  else el('trunkPicture').hidden = true
  el('trunkBack').hidden = !!game.ended
  label('trunkHint', '')
}
function resetDials() {
  dials.fill(0)
  dialButtons.forEach((button, i) => {
    function renderDial() {
      const value = dials[i]
      button.innerHTML = '<span aria-hidden="true">' + dialSymbols[value] + '</span>' + dialNames[value]
      button.setAttribute('aria-label', 'Scheibe ' + (i + 1) + ' · ' + dialNames[value])
    }
    button.onclick = () => {
      dials[i] = (dials[i] + 1) % dialNames.length
      label('trunkHint', '')
      renderDial()
    }
    renderDial()
  })
}
resetDials()
function inspectTrunk() {
  if (!running || !game.atTrunk) return
  if (!game.trunkOpen) rememberChapter('Pauls Reisekiste')
  pause()
  trunk.hidden = false
  trunk.open = true
  const first = game.trunkOpen ? printButtons[0] : dialButtons[0]
  first.focus({ preventScroll: true })
  trunk.scrollIntoView({ block: 'start' })
}
el('inspectTrunk').onclick = inspectTrunk
el('trunkBack').onclick = () => void begin(false)
el('trunkCheck').onclick = () => {
  if (running || !game.unlockTrunk(dials))
    return label('trunkHint', 'Das Schloss klemmt. Jede Zeile beschreibt ein anderes Zeichen.')
  el('trunkPuzzle').hidden = true
  revealPrint()
  refreshJournal()
  if (!storeNight(pauseKey)) label('saveStatus', 'Automatisches Speichern nicht möglich.')
  printButtons[0].focus({ preventScroll: true })
  trunk.scrollIntoView({ block: 'start' })
}
const guestBook = el('guestBook') as HTMLDetailsElement
const bookmarks = ['Roter Faden', 'Fahrkarte', 'Hafenzeichnung'].map((item) => {
  const row = document.createElement('label')
  const select = document.createElement('select')
  select.append(new Option('Wer?', ''), ...['Lina', 'Nora', 'Paul'].map((name) => new Option(name, name)))
  row.append(item, select)
  el('bookChoices').append(row)
  return select
})
function showBook() {
  guestBook.hidden = !game.bookSolved
  guestBook.open = false
  el('bookChoices').hidden = el('bookCheck').hidden = game.bookSolved
  el('bookEnd').hidden = !game.bookSolved
  el('bookResume').hidden = !!game.ended
  for (const select of bookmarks) select.value = ''
  label('bookHint', '')
}
function readBook() {
  if (!running || !game.atBook) return
  if (!game.bookSolved) rememberChapter('Gästebuch im Lesesalon')
  pause()
  guestBook.hidden = false
  guestBook.open = true
  guestBook.querySelector('summary')!.focus({ preventScroll: true })
  guestBook.scrollIntoView({ block: 'start' })
}
el('readBook').onclick = readBook
el('bookCheck').onclick = () => {
  if (running || !game.atBook || game.bookSolved) return
  const answers = bookmarks.map((select) => select.value)
  if (answers.includes('')) return label('bookHint', 'Wähle für jedes Lesezeichen einen Namen.')
  if (new Set(answers).size < 3) return label('bookHint', 'Jedes Kind hat ein anderes Lesezeichen.')
  if (!game.matchBookmarks(answers))
    return label('bookHint', 'Lies noch einmal, was Lina über Paul schreibt und woher Nora die Wolle hat.')
  el('bookChoices').hidden = el('bookCheck').hidden = true
  el('bookEnd').hidden = false
  label('bookHint', 'Alle drei gefunden. Du drehst die Zeichnung um.')
  refreshJournal()
  if (!storeNight(pauseKey))
    label('saveStatus', 'Automatisches Speichern nicht möglich. Du kannst weiterspielen.')
  el('bookEnd').scrollIntoView({ block: 'center' })
}
el('bookResume').onclick = () => void begin(false)
const album = el('album') as HTMLDetailsElement
function showSketches() {
  album.hidden = !game.sketchHunt
  if (album.hidden) return
  const found = sketches.filter((item) => game.journal.some((entry) => entry.key === item.key))
  el('sketchCount').textContent = found.length + ' / ' + sketches.length
  el('sketchPages').replaceChildren(
    ...sketches.map((item) => {
      const page = document.createElement('section')
      const unlocked = found.includes(item)
      page.id = 'page-' + item.key
      const title = document.createElement('strong')
      title.textContent = unlocked
        ? item.title
        : game.ended || game.aboard >= 0
          ? 'Nicht eingesammelt'
          : depth(item, game.minutes) >= item.y
            ? 'Unter Wasser'
            : 'Noch nicht gefunden'
      const note = document.createElement('p')
      note.textContent = unlocked ? item.note : item.hint
      page.append(title)
      if (unlocked) page.insertAdjacentHTML('beforeend', sketchArt(item.key))
      page.append(note)
      return page
    }),
  )
  el('sketchEnding').hidden = found.length !== sketches.length
  el('sketchResume').hidden = !!game.ended
  album.open = !!game.ended && found.length > 0
}
function findSketch() {
  if (!running || !game.nearbySketch) return
  rememberChapter('Skizze · ' + game.nearbySketch.title)
  const item = game.collectSketch()!
  pause()
  album.open = true
  album.querySelector('summary')!.focus({ preventScroll: true })
  el('page-' + item.key).scrollIntoView({ block: 'center' })
}
el('findSketch').onclick = findSketch
el('sketchResume').onclick = () => void begin(false)
const voyageTime = el('voyageTime') as HTMLInputElement
const voyagePrev = el('voyagePrev') as HTMLButtonElement
const voyageNext = el('voyageNext') as HTMLButtonElement
const voyagePlay = el('voyagePlay') as HTMLButtonElement
let voyageTimer: number | undefined
function stopVoyage() {
  window.clearTimeout(voyageTimer)
  voyageTimer = undefined
  voyagePlay.setAttribute('aria-pressed', 'false')
  label('voyagePlay', 'Abspielen')
}
journal.ontoggle = () => {
  if (!journal.open) stopVoyage()
}
window.addEventListener('pagehide', stopVoyage)
function refreshJournal() {
  stopVoyage()
  el('voyageArt').innerHTML = voyageArt()
  const svg = el('voyageArt').querySelector('svg')!

  const stops = voyageStops(game)
  voyageTime.max = String(stops.length - 1)
  const show = (index: number) => {
    const row = stops[index]
    voyageTime.value = String(index)
    voyagePrev.disabled = index === 0
    voyageNext.disabled = index === stops.length - 1
    showVoyageFrame(svg, row.at)
    label('voyageCount', index + 1 + ' / ' + stops.length)
    const date = row.at < 20 ? '14. April' : '15. April'
    const title = date + ' · ' + clock(row.at) + ' · ' + (row.personal ? 'Mein Logbuch' : 'Bordzeit')
    voyageTime.setAttribute('aria-valuetext', title + ' · ' + row.text)
    const head = document.createElement('strong')
    head.textContent = title
    el('voyageCaption').replaceChildren(head, row.text)
  }
  function select(index: number) {
    stopVoyage()
    show(index)
  }
  voyageTime.oninput = () => select(voyageTime.valueAsNumber)
  voyagePrev.onclick = () => select(voyageTime.valueAsNumber - 1)
  voyageNext.onclick = () => select(voyageTime.valueAsNumber + 1)
  voyagePlay.disabled = stops.length < 2
  voyagePlay.onclick = () => {
    if (voyageTimer !== undefined) return stopVoyage()
    if (voyageTime.valueAsNumber === stops.length - 1) show(0)
    label('voyagePlay', 'Anhalten')
    voyagePlay.setAttribute('aria-pressed', 'true')
    const advance = () => {
      if (!journal.open || document.hidden || el('overlay').hidden) return stopVoyage()
      const next = voyageTime.valueAsNumber + 1
      show(next)
      if (next === stops.length - 1) return stopVoyage()
      voyageTimer = window.setTimeout(advance, 3000)
    }
    voyageTimer = window.setTimeout(advance, 3000)
  }
  show(stops.length - 1)
  updateScenes()
  const found = skies.filter((figure) => game.journal.some((entry) => entry.key === figure.key)).length
  el('skyReward').hidden = !found
  el('skyPrint').hidden = found !== skies.length
  label(
    'skyCount',
    'Sternbilder · ' +
      found +
      ' / ' +
      skies.length +
      (found === skies.length ? ' · Sternkarte freigeschaltet' : ' · Finde alle drei für die Sternkarte.'),
  )
  label('skyStatus', '')
  el('memories').replaceChildren(
    ...game.logbook.map(({ at, text }) => {
      const row = document.createElement('li')
      const time = document.createElement('time')
      time.textContent = clock(at)
      row.append(time, text)
      return row
    }),
  )
}
function pause() {
  if (!running) return
  lowerGlasses()
  watchUntil = 0
  watchingSince = undefined
  running = false
  narrator.stop()
  cancelAnimationFrame(animation)
  keys.clear()
  resetStick()
  look = -1
  auto(false)
  for (const a of [...ambience, ...sounds.values()]) a.pause()
  spatial.pause()
  const info = el('renderInfo')
  info.hidden = !quality.fps
  info.textContent = 'Zuletzt ' + quality.fps + ' FPS · ' + canvas.width + ' × ' + canvas.height + ' Pixel'
  showLetter()
  showSketches()
  showBook()
  showTrunk()
  plan.open = false
  plan.hidden = !!game.ended
  if (!game.ended) resetPlan()
  el('overlay').hidden = false
  el('overlay').scrollTop = 0
  el('instruments').hidden = true
  el('intro').hidden = el('launch').hidden = true
  el('loadPause').hidden = el('loadNight').hidden = true
  el('saveNight').hidden = !!game.ended
  if (!game.ended) {
    const previousSave = restoreNight(readLocal(saveKey))
    el('saveNight').textContent = previousSave
      ? 'Stand von ' + clock(previousSave.game.minutes) + ' ersetzen'
      : 'Stand speichern'
  }
  el('saveStatus').hidden = !!game.ended
  if (!game.ended) {
    el('saveStatus').textContent = storeNight(pauseKey)
      ? 'Pause automatisch gesichert. Dein manueller Spielstand bleibt erhalten.'
      : 'Automatisches Speichern nicht möglich. Du kannst weiterspielen.'
  }
  el('again').hidden = false
  el('photoOpen').hidden = el('resume').hidden = !!game.ended
  el('options').hidden = el('controls').hidden = !!game.ended
  el('summary').hidden = false
  el('dawnOpen').hidden = !game.ended || game.aboard < 0
  showTelegram(!!game.ended && game.aboard >= 0)
  const labels = replay.labels
  const chapters = el('chapters') as HTMLDetailsElement
  chapters.hidden = !labels.length
  chapters.open = !!game.ended && game.aboard < 0
  chapter.replaceChildren(...labels.map((text, i) => new Option(text, String(i))).reverse())
  if (game.aboard < 0 && game.boat < 0 && replay.lastBoardingChance >= 0)
    chapter.value = String(replay.lastBoardingChance)
  showChapter()
  const savedSteps = el('checkpoints') as HTMLDetailsElement
  savedSteps.open = false
  journal.before(savedSteps)
  offerCheckpoints()
  journal.hidden = !game.logbook.length
  journal.open = !!game.ended
  refreshJournal()
  const log = el('summary')
  const check = (done: boolean, label: string) => (done ? '✓ ' : '– ') + label
  log.innerHTML =
    `<small>${clock(game.minutes)} · ${game.aboard >= 0 ? 'Rettungsboot' : area(game.player.z, game.player.x)}</small><p><b>${game.ended || 'Pause · ' + game.event.title}</b></p>
 <p>${check(game.jacket, 'Schwimmweste')} · ${check(game.bell, 'Nachbarn gewarnt')} · ${check(game.mustered, 'Sammelpunkt')} · ${check(game.aboard >= 0, 'Im Boot')}</p>` +
    (game.ended
      ? '<p>Hier endet deine fiktive Perspektive. Die Titanic sank am 15. April 1912 gegen 02:20 Uhr. Rund 1.500 Menschen verloren ihr Leben. Die Carpathia nahm Überlebende auf.</p>'
      : '<p id="pausedGoal">' + game.target.text + '</p>')
  if (game.rescue) log.append(rescueReport(game, startRescue))
  if (game.ended && game.rowing && game.aboard >= 0) {
    const result = document.createElement('p')
    result.id = 'rowingResult'
    result.textContent =
      game.strokes === strokeCount
        ? 'Mit sechs gemeinsamen Ruderschlägen habt ihr euch vom Schiff entfernt.'
        : 'Die anderen übernehmen die Ruder. Ruderschläge · ' + game.strokes + ' / ' + strokeCount
    if (game.strokes > 1) result.append(' · Im Takt ' + game.onBeat + ' / ' + (strokeCount - 1))
    if (game.onBeat === strokeCount - 1) result.append(' · Alle Schläge im Gleichklang!')
    log.append(result)
    const start = replay.rowingStart
    if (start >= 0) {
      const retry = document.createElement('button')
      retry.id = 'retryRowing'
      retry.textContent = 'Rudern wiederholen'
      retry.onclick = () => {
        chapter.value = String(start)
        el('replay').click()
      }
      log.append(retry)
    }
  }
  if (game.escort !== 'off') {
    const note = document.createElement('p')
    note.id = 'escortNote'
    note.textContent =
      game.escort === 'waiting'
        ? game.bell
          ? 'Nora wartet links vor A 20 auf dich.'
          : 'Nora wartet vor A 20 auf Hilfe. Läute zuerst die Glocke.'
        : game.escort === 'together'
          ? 'Nora folgt dir. Ihr Bruder wartet am Sammelpunkt.'
          : 'Am Sammelpunkt erkennt Nora den roten Schal ihres Bruders. „Da bist du ja!“ Sie nimmt ihn in den Arm. Die Gruppe ist angemeldet.'
    log.append(note)
  }
  if (game.letter !== 'off') {
    const note = document.createElement('p')
    note.textContent =
      game.letter === 'delivered'
        ? 'Der Steward hat den Brief an deine Schwester in Empfang genommen.'
        : game.letter === 'carried'
          ? 'Der Brief an deine Schwester steckt in deiner Tasche.'
          : 'Dein Brief liegt noch auf dem Schreibtisch.'
    log.append(note)
    if (game.ended && game.letter === 'delivered') {
      const ending = document.createElement('section')
      ending.id = 'letterEnding'
      const heading = document.createElement('small')
      heading.textContent = 'Fiktiver Epilog · Einige Wochen später'
      const reply = document.createElement('p')
      reply.textContent = replies[game.postscript]
      ending.append(
        heading,
        reply,
        claraDrawing((image, title) => photoAlbum.store(image, title)),
      )
      log.append(ending)
    }
  }
  el('log')
    .querySelectorAll('li')
    .forEach((li, i) => (li.style.opacity = events[i].at <= game.minutes ? '1' : '.6'))
  el(game.ended ? 'again' : 'resume').focus({ preventScroll: true })
  listenPausedPad()
}
let graphicsLost = false
const graphicsNotice = el('graphicsNotice')
function graphicsState(lost: boolean) {
  graphicsLost = lost
  const actions = '#fromBoard, #resume, #photoOpen, #mapResume, #mapGuide, #dawnOpen, #replay, #rescueRetry, #routeManual'
  for (const button of document.querySelectorAll<HTMLButtonElement>(actions)) button.disabled = lost
  graphicsNotice.hidden = false
  graphicsNotice.textContent = lost
    ? 'Grafik unterbrochen. Die Bordzeit steht still. Warte auf die Wiederherstellung. Prüfe vor einem Neuladen, ob dein Stand gesichert ist.'
    : 'Grafik wieder verfügbar. Die Bordzeit läuft erst weiter, wenn du das Spiel fortsetzt.'
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  if (photo) {
    photo.resume = false
    closePhoto()
  }
  closeMorning()
  pause()
  graphicsState(true)
  el('overlay').scrollTop = 0
})
canvas.addEventListener('webglcontextrestored', () => {
  graphicsState(false)
  reconnectPad()
})
async function begin(fresh: boolean, late = false) {
  if (loading || running || graphicsLost) return
  graphicsNotice.hidden = true
  el('routeBlocked').hidden = true
  stopTrial()
  const trialButton = el('trialPlay') as HTMLButtonElement
  trialButton.disabled = true
  stopVoyage()
  cancelAnimationFrame(menuPadFrame)
  photoAlbum.close()
  if (fresh) {
    game = new Night(Number(pace.value), late)
    if ((el('escort') as HTMLInputElement).checked) game.escort = 'waiting'
    game.sketchHunt = (el('sketchHunt') as HTMLInputElement).checked
    game.rowing = (el('rowing') as HTMLInputElement).checked
    if ((el('letterMission') as HTMLInputElement).checked) game.letter = 'desk'
    lantern = false
    el('lantern').setAttribute('aria-pressed', 'false')
    yaw = step = time = 0
    pitch = -0.13
    rememberChapter('Beginn der Reise')
  }
  game.duration = Number(pace.value)
  loading = true
  captionUntil = dialogueUntil = signalUntil = 0
  cues = new NightCues(game, time)
  signals = new SignalSounds(game)
  if (sound.checked) spatial.start(stereo.checked, preferences.effects > 0)
  if (sound.checked && preferences.ambience) {
    prepareAudio()
    for (const a of ambience) {
      a.volume = 0
      void a.play().catch(() => {})
    }
  }
  el('error').hidden = false
  el('error').textContent = 'Schiffsabschnitt wird eingerichtet …'
  try {
    quality.resume(nightMode(graphics.value))
    if (!draw) {
      const { nightScene } = await import('./nightScene.ts')
      draw = await nightScene(canvas, quality)
    }
    lastView.yaw = yaw
    lastView.pitch = pitch
    pad.reset()
    running = true
    el('error').hidden = true
    el('overlay').hidden = true
    el('overlay').classList.add('played')
    hud()
    el('instruments').hidden = false
    el('log').removeAttribute('open')
    previous = 0
    // A tab may have been hidden while the first scene was loading.
    if (document.hidden || graphicsLost) {
      pause()
      return
    }
    if (fresh) play(late ? 'creak' : 'impact', 0.62)
    else if (sheet.open && game.letter === 'carried') play('paper', 0.35)
    animation = requestAnimationFrame(frame)
  } catch (err) {
    for (const a of ambience) a.pause()
    spatial.pause()
    el('error').textContent =
      'Die 3D-Ansicht konnte nicht geladen werden. Prüfe WebGL 2 und lade die Seite neu.'
    console.error(err)
  } finally {
    trialButton.disabled = false
    loading = false
  }
}
function switchBoat() {
  if (!running || optics || !game.canSwitchBoat) return
  rememberChapter('Vor dem Bootswechsel')
  game.switchBoat()
  auto(false)
  caption = game.preferStarboard
    ? 'Steuerbord · Spätere Abfahrt um 02:05 Uhr'
    : 'Backbord · Frühere Abfahrt um 00:45 Uhr'
  captionUntil = dialogueUntil = time + 3
  hud()
}
el('switchBoat').onclick = switchBoat
function interact() {
  if (!running || !game.target.action) return
  watchingSince = undefined
  const letter = game.letter,
    escort = game.escort,
    warned = game.bell,
    aboard = game.aboard
  if (aboard < 0 || !game.strokes) rememberChapter(game.target.action)
  const before = game.journal.length
  game.act()
  auto(false)
  if (letter === 'desk' && game.letter === 'carried') {
    pause()
    sheet.open = true
    sheet.querySelector('summary')!.focus({ preventScroll: true })
    sheet.scrollIntoView({ block: 'start' })
    return
  }
  if (escort !== game.escort) {
    caption =
      game.escort === 'together'
        ? 'Nora „Mein Bruder trägt einen roten Schal.“'
        : 'Nora „Da bist du ja! Danke für die Hilfe.“'
    captionUntil = dialogueUntil = time + 4
  } else if (aboard >= 0) play('dip', 0.55)
  else if (game.letter !== letter) play('paper', 0.45)
  else if (game.bell !== warned) play('bell', 0.48)
  else if (aboard !== game.aboard) play('creak')
  else play(game.mustered ? 'door-02' : 'door-01', 0.25)
  if (aboard !== game.aboard) {
    yaw = game.aboard === 0 ? -Math.PI / 2 : Math.PI / 2
    pitch = -0.23
  }
  if (game.journal.length > before) {
    const key = game.journal.at(-1)?.key
    const milestone = checkpoints.find((point) => point.id === key)
    if (milestone) {
      const snapshot = nightSave(game, { yaw, pitch, lantern })
      if (storeNight(milestone.key, snapshot)) temporarySteps.delete(milestone.key)
      else temporarySteps.set(milestone.key, snapshot)
    }
  }
}
function forward() {
  if (!running) return
  watchingSince = undefined
  const jump =
    game.aboard >= 0
      ? launches[game.aboard]
      : ([25, 35, 65, 112, 130, 140, 145, 148, 153, 158, 160].find((v) => v > game.minutes + 0.05) ?? 160)
  const at =
    game.aboard >= 0 && jump <= game.minutes ? (game.rowing && !game.afloat ? jump + 3 : game.boatEnd) : jump
  rememberChapter('Vor dem Sprung auf ' + clock(at))
  spatial.stopSignal()
  signalUntil = 0
  game.advanceTo(at)
  if (game.ended) pause()
}
const progressKey = 'night.scenes.v1'
function updateScenes(source = game) {
  const stored = readLocal(progressKey)
  const done = completedScenes(stored, source)
  if (done.length && JSON.stringify(stored) !== JSON.stringify(done)) saveLocal(progressKey, done)
  label('sceneCount', done.length + ' / ' + sceneIds.length + ' abgeschlossen')
  for (const id of sceneIds) el('done-' + id).hidden = !done.includes(id)
  const progress = el('sceneProgress')
  progress.hidden = !done.length
  progress.textContent =
    'Über alle Reisen · ' +
    done.length +
    ' / ' +
    sceneIds.length +
    ' abgeschlossen · ' +
    done.map((id) => scenes[id].title).join(' · ')
}
for (const id of sceneIds) {
  const scene = scenes[id]
  const button = document.createElement('button')
  button.id = 'scene-' + id
  const heading = document.createElement('strong')
  heading.textContent = clock(scene.at) + ' · ' + scene.title
  const description = document.createElement('span')
  description.textContent = scene.hint
  const complete = document.createElement('small')
  complete.id = 'done-' + id
  complete.textContent = '✓ Abgeschlossen'
  const copy = document.createElement('div')
  copy.append(heading, description, complete)
  button.innerHTML = sceneIllustration(id)
  button.append(copy)
  button.onclick = async () => {
    if (running || loading) return
    applyNight(startScene(id, Number(pace.value)))
    rememberChapter(scene.title)
    await begin(false)
    if (running) {
      caption = scene.hint
      captionUntil = dialogueUntil = time + 6
    }
  }
  el('sceneList').append(button)
}
updateScenes()
el('rescueStart').onclick = startRescue
function startRescue() {
  if (graphicsLost || running || loading) return
  replay = new NightReplay()
  applyNight(rescueStart(Number(pace.value)))
  rememberChapter('Das letzte Boot')
  void begin(false)
}
el('start').onclick = () => void begin(true)
el('late').onclick = () => void begin(true, true)
el('resume').onclick = el('mapResume').onclick = () => void begin(false)
el('mapGuide').onclick = async () => {
  if (running || loading || game.ended) return
  await begin(false)
  if (running) auto(true, mapPath)
}
el('again').onclick = () => location.reload()
let lantern = false
const saveKey = 'night.v1'
const pauseKey = 'night.pause.v1'
const checkpoints = [
  ['jacket', 'Weste angelegt'],
  ['bell', 'Glocke geläutet'],
  ['muster', 'Am Sammelpunkt gemeldet'],
  ['port', 'Im Boot an Backbord'],
  ['starboard', 'Im Boot an Steuerbord'],
].map(([id, title]) => ({ id, title, key: 'night.checkpoint.' + id + '.v1' }))
const temporarySteps = new Map<string, ReturnType<typeof nightSave>>()
function storeNight(key: string, snapshot = nightSave(game, { yaw, pitch, lantern })) {
  snapshot.duration = Number(pace.value)
  saveLocal(key, snapshot)
  return JSON.stringify(readLocal(key)) === JSON.stringify(snapshot)
}
function applyNight(saved: NonNullable<ReturnType<typeof restoreNight>>) {
  resetDials()
  game = saved.game
  yaw = saved.yaw
  pitch = saved.pitch
  lantern = saved.lantern
  time = step = 0
  sheet.open = false
  el('lantern').setAttribute('aria-pressed', String(lantern))
  pace.value = String(game.duration)
}
el('replay').onclick = () => {
  if (running || loading) return
  const saved = replay.replay(Number(chapter.value))
  if (!saved) return
  applyNight(saved)
  void begin(false)
}
function offerNight(key: string, id: string, label: string) {
  const saved = restoreNight(readLocal(key))
  if (!saved) return
  updateScenes(saved.game)
  const load = el(id)
  load.hidden = false
  const location = saved.game.aboard >= 0 ? 'Rettungsboot' : area(saved.game.player.z, saved.game.player.x)
  load.textContent = label + ' · ' + clock(saved.game.minutes) + ' · ' + location
  load.onclick = () => {
    if (loading || running) return
    applyNight(saved)
    rememberChapter('Geladener Spielstand')
    void begin(false)
  }
}
function offerCheckpoints() {
  const list = el('checkpointList')
  list.replaceChildren()
  for (const point of checkpoints) {
    const temporary = temporarySteps.get(point.key)
    const saved = restoreNight(temporary ?? readLocal(point.key))
    if (!saved || saved.game.journal.at(-1)?.key !== point.id) continue
    const button = document.createElement('button')
    button.dataset.checkpoint = point.id
    const title = document.createElement('strong')
    title.textContent = clock(saved.game.minutes) + ' · ' + point.title
    const next = document.createElement('span')
    next.textContent = saved.game.target.text + ' · ' + saved.game.duration + ' Min. Spielzeit'
    if (temporary) title.textContent += ' · Nur bis zum Neuladen'
    button.append(title, next)
    button.onclick = () => {
      if (loading || running || graphicsLost) return
      replay = new NightReplay()
      applyNight(saved)
      rememberChapter(point.title)
      void begin(false)
    }
    list.append(button)
  }
  el('checkpoints').hidden = !list.childElementCount
  label('checkpointCount', list.childElementCount + ' / ' + checkpoints.length)
}
offerCheckpoints()
offerNight(saveKey, 'loadNight', 'Gespeicherter Stand')
function offerBoardTransfer() {
  const load = el('fromBoard') as HTMLButtonElement
  el('boardTransfer').hidden = false
  el('intro').prepend(el('boardTransfer'))
  el('boardTransfer').append(el('backToBoard'))
  let turns: unknown
  try {
    turns = JSON.parse(sessionStorage.getItem(boardKey) ?? 'null')
  } catch {
    // Private browsing may block this tab's map.
  }
  const arrival = boardDeparture(turns, Number(pace.value))
  if (!arrival) {
    load.hidden = true
    label('boardHeading', 'Keine aktive Kartenpartie')
    label('boardInfo', 'Öffne die Karte und spiele mindestens einen Zug im selben Tab.')
    return
  }
  label('backToBoard', 'Zurück zur Kartenpartie →')
  const position = arrival.game
  const place = position.aboard >= 0 ? 'Rettungsboot' : area(position.player.z, position.player.x)
  label('boardHeading', place + ' · ' + clock(position.minutes))
  label('boardInfo', position.target.text + '. Deine Kartenpartie bleibt erhalten.')
  load.textContent = 'Von der Karte übernehmen · ' + clock(position.minutes)
  load.onclick = async () => {
    if (loading || running || graphicsLost) return
    const saved = boardDeparture(turns, Number(pace.value))
    if (!saved) return
    replay = new NightReplay()
    applyNight(saved)
    rememberChapter('Von der Karte')
    label('boardInfo', '3D-Ansicht wird vorbereitet …')
    load.disabled = true
    await begin(false)
    load.disabled = graphicsLost
    if (!running && !graphicsLost) {
      label('boardInfo', '3D konnte nicht starten. Auf der Karte kannst du mit deinem letzten Zug weiterspielen.')
    }
  }
}
if (new URLSearchParams(location.search).get('karte') === '1') offerBoardTransfer()
const lastPause = readLocal(pauseKey)
if (JSON.stringify(lastPause) !== JSON.stringify(readLocal(saveKey))) {
  offerNight(pauseKey, 'loadPause', 'Letzte Pause')
}
el('saveNight').onclick = () => {
  if (running || loading || game.ended) return
  const status = el('saveStatus')
  status.hidden = false
  if (storeNight(saveKey)) {
    status.textContent = 'Auf diesem Gerät gespeichert · ' + clock(game.minutes)
    el('saveNight').textContent = 'Stand von ' + clock(game.minutes) + ' ersetzen'
  } else status.textContent = 'Speichern nicht möglich. Prüfe die Speichereinstellungen deines Browsers.'
}
let optics:
  | {
      yaw: number
      pitch: number
      zoom: number
      aim: boolean
      aligned: boolean
      check: boolean
      held: number
      chart?: number
      star?: number
      linesOnly?: boolean
    }
  | undefined
let message: LampSignal | undefined
let pulse = false
const marks = [...distress].map((mark) => {
  const node = document.createElement('span')
  node.textContent = mark === '.' ? '•' : '━'
  el('marks').append(node)
  return node
})
const telegraph = el('telegraph')
telegraph.onpointerdown = (e) => {
  if (e.button !== 0 || !message?.press(e.pointerId, e.timeStamp)) return
  telegraph.setPointerCapture(e.pointerId)
}
telegraph.onpointerup = (e) => message?.release(e.pointerId, e.timeStamp)
telegraph.onpointercancel = telegraph.onlostpointercapture = (e) => message?.release(e.pointerId)
telegraph.oncontextmenu = (e) => e.preventDefault()
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') message?.release('keyboard', e.timeStamp)
})
function closeMessage() {
  message = undefined
  pulse = false
  el('morse').hidden = true
  el('morseStart').hidden = true
  el('lens').classList.remove('sending')
}
function updateMessage(dt: number) {
  if (!message) return
  const { index, lit, done } = message.advance(dt)
  if (done) {
    game.remember('sos')
    closeMessage()
    label('sighting', 'SOS gesendet · Im Logbuch')
    return
  }
  const held = message.markAt(performance.now())
  telegraph.hidden = message.ready
  telegraph.classList.toggle('pressed', !!held)
  label(
    'keyText',
    held ? (held === '-' ? 'Lang · Loslassen' : 'Kurz · Loslassen') : 'Tippen oder halten · Leertaste',
  )
  pulse = lit && !reduced
  el('morse').classList.toggle('lit', pulse)
  marks.forEach((node, i) => {
    node.classList.toggle('filled', i < index)
    node.classList.toggle('next', i === index)
  })
  el('shortMark').hidden = el('longMark').hidden = message.ready
  label('cancelMark', message.ready ? 'Abbrechen' : 'Zurück')
  const next = distress[index] === '.' ? 'kurz' : 'lang'
  label(
    'morseHint',
    message.ready
      ? 'Sende SOS · ' + (index + 1) + ' / 9'
      : (message.mistake ? 'Noch einmal · ' : '') + (index + 1) + ' / 9 · ' + next,
  )
}
el('morseStart').onclick = () => {
  if (!optics || el('morseStart').hidden) return
  message = new LampSignal()
  el('morse').hidden = false
  el('lens').classList.add('sending')
  keys.clear()
  updateMessage(0)
}
el('shortMark').onclick = () => message?.enter('.')
el('longMark').onclick = () => message?.enter('-')
el('cancelMark').onclick = () => {
  closeMessage()
  el('morseStart').hidden = false
}
el('skyPrint').onclick = () => downloadImage(skyPrint(), 'Sternkarte', 'skyStatus')
const partialStars = new WeakMap<Night, number[]>()
const keepStars = el('keepStars') as HTMLButtonElement
const figureToggle = el('figureToggle')
figureToggle.onclick = () => {
  if (!optics || figureToggle.hidden) return
  optics.linesOnly = !optics.linesOnly
  figureToggle.setAttribute('aria-pressed', String(!optics.linesOnly))
}
function showFigure() {
  figureToggle.hidden = false
  figureToggle.setAttribute('aria-pressed', String(!optics?.linesOnly))
  keepStars.hidden = false
  label('horizon', 'Mitte · G')
  label('sighting', skies[optics?.chart ?? 0].title + ' · Im Logbuch')
}
keepStars.onclick = async () => {
  if (!optics || optics.star !== skies[optics.chart ?? 0].coordinates.length || keepStars.disabled) return
  const session = optics
  const chart = optics.chart
  keepStars.disabled = true
  try {
    draw!(game, optics.yaw, optics.pitch, time, 0, lantern, undefined, undefined, optics)
    await photoAlbum.store(canvas, skies[chart ?? 0].title + ' · Sternenhimmel')
    if (optics === session && optics.chart === chart && !keepStars.hidden)
      label('sighting', 'Im Fotoalbum gespeichert')
  } catch {
    if (optics === session && optics.chart === chart && !keepStars.hidden)
      label('sighting', 'Fotoalbum nicht verfügbar')
  } finally {
    keepStars.disabled = false
  }
}
el('nextSky').onclick = () => {
  if (optics?.star !== undefined) starMode(true, ((optics.chart ?? 0) + 1) % skies.length)
}
function starMode(active: boolean, chart = 0) {
  if (!optics || message) return
  keepStars.hidden = figureToggle.hidden = true
  optics.chart = chart
  const figure = skies[chart]
  const starCount = figure.coordinates.length
  el('nextSky').hidden = !active
  label('nextSky', 'Weiter · ' + skies[(chart + 1) % skies.length].title + ' · Y')
  const complete = active && game.journal.some((entry) => entry.key === figure.key)
  optics.star = active ? (complete ? starCount : (partialStars.get(game)?.[chart] ?? 0)) : undefined
  optics.zoom = 3
  optics.held = 0
  optics.check = false
  optics.aim = true
  el('morseStart').hidden = true
  el('starMode').setAttribute('aria-pressed', String(active))
  label('starMode', active ? 'Zum Meer · N' : 'Sterne · N')
  label('horizon', active ? 'Stern · G' : 'Horizont · G')
  label('magnify', '3×')
  label('sighting', '')
  if (complete) showFigure()
}
el('starMode').onclick = () => starMode(optics?.star === undefined)
function lowerGlasses() {
  if (!optics) return
  closeMessage()
  if (optics.star !== undefined) starMode(false)
  optics = undefined
  keys.clear()
  el('instruments').classList.remove('scanning')
  el('lens').hidden = true
  el('glasses').setAttribute('aria-pressed', 'false')
}
function toggleGlasses() {
  if (optics) return lowerGlasses()
  if (!running || (game.aboard < 0 && game.player.z > -10.3)) return
  auto(false)
  resetStick()
  keys.clear()
  watchingSince = undefined
  watchUntil = 0
  optics = { yaw, pitch, zoom: 3, aim: false, aligned: false, check: false, held: 0 }
  label('sighting', '')
  el('instruments').classList.add('scanning')
  el('lens').hidden = false
  el('glasses').setAttribute('aria-pressed', 'true')
  label('magnify', '3×')
}
el('glasses').onclick = toggleGlasses
el('lower').onclick = lowerGlasses
el('horizon').onclick = () => {
  if (optics) optics.aim = true
}
el('magnify').onclick = () => {
  if (!optics) return
  optics.zoom = optics.zoom === 3 ? 6 : 3
  label('magnify', optics.zoom + '×')
}
function toggleWatch() {
  if (!running || !freeView.checked) return
  watchingSince = undefined
  watchUntil = time < watchUntil ? 0 : time + 6
}
el('watchKey').onclick = toggleWatch
function toggleLantern() {
  if (!running) return
  lantern = !lantern
  el('lantern').setAttribute('aria-pressed', String(lantern))
}
let watchingSince: number | undefined
function watchSignal() {
  if (!running || !game.canWatchSignal) return
  auto(false)
  keys.clear()
  resetStick()
  if (watchingSince === undefined) game.remember('signal')
  watchingSince = watchingSince === undefined ? game.signalAge : undefined
}
el('signal').onclick = watchSignal
el('lantern').onclick = toggleLantern
el('pause').onclick = pause
el('use').onclick = interact
el('skip').onclick = forward
el('assist').onclick = () => auto(!assist)
el('log').querySelector('ol')!.innerHTML = events
  .map((e) => `<li><b>${clock(e.at)}</b> ${e.title}</li>`)
  .join('')
const photoAlbum = nightAlbum()
const photoBar = el('photoBar')
const card = el('postcard') as HTMLCanvasElement
const photoCard = el('photoCard') as HTMLInputElement
const photoStereo = el('photoStereo') as HTMLInputElement
const photoDepth = el('photoDepth') as HTMLInputElement
const photoZoom = el('photoZoom') as HTMLInputElement
const photoTools = el('photoTools')
const photoGrid = el('photoGrid')
const photoFold = el('photoFold')
const photoLines = el('photoLines')
const photoTouches = new Map<number, { x: number; y: number }>()
let pinchScale = 1
function pinchDistance() {
  const [a, b] = photoTouches.values()
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}
function setPhotoBar(open: boolean) {
  photoBar.hidden = !open
  photoFold.setAttribute('aria-expanded', String(open))
  photoFold.textContent = open ? 'Leiste aus · H' : 'Leiste ein · H'
  if (!open) photoFold.focus({ preventScroll: true })
}
photoFold.onclick = () => setPhotoBar(!!photoBar.hidden)
photoLines.onclick = () => {
  photoGrid.hidden = !photoGrid.hidden
  photoLines.setAttribute('aria-pressed', String(!photoGrid.hidden))
}
let photo: { yaw: number; pitch: number; resume: boolean } | undefined
const photoReset = el('photoReset')
photoReset.onclick = () => {
  if (!photo) return
  photo.yaw = lastView.yaw
  photo.pitch = lastView.pitch
  photoZoom.value = '1'
  renderPhoto()
}
let pendingPhoto = 0
function queuePhoto() {
  if (!pendingPhoto)
    pendingPhoto = requestAnimationFrame(() => {
      pendingPhoto = 0
      renderPhoto()
    })
}
function renderPhoto() {
  if (!photo) return
  el('depthControl').hidden = !photoStereo.checked
  draw!.setStereoPhoto(photoStereo.checked ? photoDepth.valueAsNumber / 100 : undefined)
  draw!(game, photo.yaw, photo.pitch, time, 0, lantern, undefined, photoZoom.valueAsNumber)
  card.hidden = !photoCard.checked
  const zoom = photoZoom.value.replace('.', ',') + '×'
  label('photoReset', '↺ ' + zoom)
  photoReset.setAttribute('aria-label', 'Blick und Zoom zurücksetzen · Aktuell ' + zoom)
  if (photoCard.checked) {
    postcard(canvas, card, game)
    const { edge, band } = postcardInsets(card.width, card.height)
    const y = 100 / card.height
    photoGrid.style.inset = band * y + '% ' + (edge * 100) / card.width + '% ' + edge * y + '%'
  } else photoGrid.style.inset = ''
}
function openPhoto() {
  stopTrial()
  stopVoyage()
  if (graphicsLost || !draw || game.ended || loading || photo) return
  photo = { ...lastView, resume: running }
  if (running) pause()
  el('overlay').hidden = true
  photoTools.hidden = false
  setPhotoBar(true)
  photoZoom.value = '1'
  el('photoStatus').textContent = 'Ziehen oder Pfeiltasten · Zwei Finger zum Zoomen'
  renderPhoto()
  el('photoSave').focus({ preventScroll: true })
}
function closePhoto() {
  if (!photo) return
  draw!.setStereoPhoto()
  photoStereo.checked = false
  const resume = photo.resume
  photo = undefined
  look = -1
  photoTouches.clear()
  cancelAnimationFrame(pendingPhoto)
  pendingPhoto = 0
  photoTools.hidden = photoGrid.hidden = true
  photoLines.setAttribute('aria-pressed', 'false')
  photoBar.hidden = true
  card.hidden = true
  card.width = card.height = 0
  el('overlay').hidden = false
  if (resume && !document.hidden) void begin(false)
  else {
    listenPausedPad()
    el('photoOpen').focus({ preventScroll: true })
  }
}
el('photoOpen').onclick = openPhoto
el('photoBack').onclick = closePhoto
photoCard.onchange = () => {
  if (photoCard.checked) photoStereo.checked = false
  label('photoStatus', '')
  renderPhoto()
}
photoStereo.onchange = () => {
  if (photoStereo.checked) photoCard.checked = false
  if (photoStereo.checked) showDepth()
  else label('photoStatus', '')
  renderPhoto()
}
function showDepth() {
  label('depthValue', photoDepth.value + ' %')
  label(
    'photoStatus',
    photoDepth.valueAsNumber ? '3D-Brille · Rot links, Cyan rechts' : 'Schwarzweiß ohne Tiefenwirkung',
  )
  photoDepth.setAttribute('aria-valuetext', photoDepth.value + ' Prozent')
}
photoDepth.oninput = () => {
  showDepth()
  queuePhoto()
}
photoZoom.oninput = queuePhoto
window.addEventListener('resize', () => {
  if (photo) queuePhoto()
})
const photoKeep = el('photoKeep') as HTMLButtonElement
photoKeep.onclick = async () => {
  if (!photo || photoKeep.disabled) return
  const session = photo
  photoKeep.disabled = true
  label('photoStatus', 'Bild wird gespeichert …')
  try {
    renderPhoto()
    const place = game.aboard >= 0 ? 'Rettungsboot' : area(game.player.z, game.player.x)
    const title =
      place +
      (game.minutes < 20 ? ' · 14. April · ' : ' · 15. April · ') +
      clock(game.minutes) +
      ' Uhr' +
      (photoCard.checked
        ? ' · Postkarte'
        : photoStereo.checked
          ? photoDepth.valueAsNumber
            ? ' · 3D Rot/Cyan'
            : ' · Schwarzweiß'
          : '')
    await photoAlbum.store(photoCard.checked ? card : canvas, title)
    if (photo === session) label('photoStatus', 'Im Fotoalbum gespeichert · Im Pausenmenü ansehen')
  } catch {
    if (photo === session)
      label('photoStatus', 'Album nicht verfügbar. Nutze „Foto speichern“ für den Download.')
  } finally {
    photoKeep.disabled = false
  }
}
el('photoSave').onclick = () => {
  // Capture in the same task as rendering, without preserving the WebGL buffer during play.
  renderPhoto()
  downloadImage(photoCard.checked ? card : canvas, clock(game.minutes).replace(':', ''), 'photoStatus')
}
function downloadImage(output: HTMLCanvasElement, name: string, status: string) {
  const link = document.createElement('a')
  link.download = 'Titanic-' + name + '.png'
  const dimensions = output.width + ' × ' + output.height
  output.toBlob((blob) => {
    if (!blob) {
      el(status).textContent = 'Foto konnte nicht erstellt werden.'
      return
    }
    link.href = URL.createObjectURL(blob)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    el(status).textContent = 'Foto erstellt · ' + dimensions
  })
}
const daybreak = el('daybreak') as HTMLInputElement
let morning:
  | { yaw: number; pitch: number; start: number; previous: number; playback: boolean; progress: number }
  | undefined
const mirror = { zoom: 1, aim: false, aligned: false, check: false, active: false, held: 0, replyAge: -1 }
function setMirror(active: boolean) {
  mirror.active = active
  mirror.aim = mirror.aligned = false
  mirror.held = 0
  el('mirrorOpen').setAttribute('aria-pressed', String(active))
  label('mirrorOpen', active ? 'Spiegel senken' : 'Signalspiegel')
  el('mirrorAim').hidden = el('mirrorRing').hidden = !active
  label('mirrorHint', '')
}
function updateMirror(dt: number) {
  if (mirror.replyAge >= 0) {
    mirror.replyAge += dt
    if (mirror.replyAge >= 0.35)
      label(
        'mirrorHint',
        mirror.replyAge >= 5.5 ? '' : 'Ein Licht auf der Brücke antwortet. Sie haben uns gesehen!',
      )
    return
  }
  if (!mirror.active) return
  const daylight = daybreak.valueAsNumber >= 25
  mirror.held = daylight && mirror.aligned ? Math.min(1, mirror.held + dt / 1.5) : 0
  el('mirrorRing').style.setProperty('--arc', mirror.held * 360 + 'deg')
  label(
    'mirrorHint',
    !daylight
      ? 'Schiebe das Morgengrauen auf mindestens 25 %.'
      : mirror.aligned
        ? 'Ruhig halten …'
        : 'Ziehe die Schiffsbrücke in den Ring oder wähle „Ausrichten“.',
  )
  if (mirror.held >= 1) {
    mirror.replyAge = 0
    if (el('mirrorBar').contains(document.activeElement)) el('dawnBack').focus({ preventScroll: true })
    setMirror(false)
    el('mirrorOpen').hidden = true
    label('mirrorHint', 'Signal gesendet …')
  }
}
el('mirrorOpen').onclick = () => setMirror(!mirror.active)
el('mirrorAim').onclick = () => {
  mirror.aim = true
}
function morningFrame(now: number) {
  if (!morning || !draw) return
  if (quality.present(now)) {
    const dt = Math.min(0.1, (now - morning.previous) / 1000)
    morning.previous = now
    morning.yaw += (key('ArrowLeft') - key('ArrowRight')) * dt
    morning.pitch = clamp(morning.pitch + (key('ArrowUp') - key('ArrowDown')) * dt, -1.35, 1.35)
    if (morning.playback) {
      morning.progress = Math.min(100, morning.progress + dt * 3)
      daybreak.valueAsNumber = morning.progress
      if (morning.progress >= 100) setPlayback(false)
    }
    const sun = daybreak.valueAsNumber / 100
    label('sunPercent', Math.floor(daybreak.valueAsNumber) + ' %')
    if (sound.checked && preferences.ambience) {
      const levels = [0, 0.16 * (1 - sun), 0.28 + 0.04 * Math.sin((now - morning.start) / 2600), 0.12 * sun]
      ambience.forEach((audio, i) => {
        audio.volume += (levels[i] * preferences.ambience - audio.volume) * (1 - Math.exp(-2 * dt))
      })
    }
    spatial.update(game, morning.yaw, true)
    renderMorning(now)
    updateMirror(dt)
  }
  animation = requestAnimationFrame(morningFrame)
}
function renderMorning(now: number, capture = false) {
  if (!morning || !draw) return
  const view = draw(
    game,
    morning.yaw,
    morning.pitch,
    (now - morning.start) / 1000,
    0,
    false,
    undefined,
    capture ? 1 : undefined,
    mirror.active || mirror.replyAge >= 0 ? mirror : undefined,
    daybreak.valueAsNumber / 100,
  )
  if (mirror.aim) {
    morning.yaw = view.y
    morning.pitch = view.x
    mirror.aim = false
  }
}
function setPlayback(playback: boolean) {
  if (!morning) return
  morning.playback = playback
  morning.progress = daybreak.valueAsNumber
  if (playback && morning.progress >= 100) morning.progress = 0
  el('dawnPlay').setAttribute('aria-pressed', String(playback))
  label('dawnPlay', playback ? 'Anhalten' : 'Abspielen')
}
daybreak.oninput = () => setPlayback(false)
el('dawnPlay').onclick = () => setPlayback(!morning?.playback)
function composeDawn() {
  setPlayback(false)
  renderMorning(performance.now(), true)
  postcard(canvas, card, game, true)
}
el('dawnCard').onclick = () => {
  if (!morning) return
  composeDawn()
  downloadImage(card, 'Morgengrauen', 'dawnStatus')
}
const dawnKeep = el('dawnKeep') as HTMLButtonElement
dawnKeep.onclick = async () => {
  if (!morning || dawnKeep.disabled) return
  const session = morning
  dawnKeep.disabled = true
  label('dawnStatus', 'Bild wird gespeichert …')
  try {
    composeDawn()
    await photoAlbum.store(card, 'Rettungsboot · Morgengrauen · Postkarte')
    if (morning === session) label('dawnStatus', 'Im Fotoalbum gespeichert')
  } catch {
    if (morning === session) label('dawnStatus', 'Album nicht verfügbar. Nutze „Postkarte“ für den Download.')
  } finally {
    dawnKeep.disabled = false
  }
}
function closeMorning() {
  if (!morning) return
  morning = undefined
  for (const a of ambience) a.pause()
  spatial.pause()
  card.width = card.height = 0
  cancelAnimationFrame(animation)
  keys.clear()
  look = -1
  el('mirrorBar').hidden = true
  setMirror(false)
  el('dawnBar').hidden = true
  el('overlay').hidden = false
  el('dawnOpen').focus({ preventScroll: true })
}
el('dawnOpen').onclick = () => {
  stopVoyage()
  if (!game.ended || game.aboard < 0 || morning || !draw) return
  const now = performance.now()
  morning = { yaw: 0, pitch: -0.085, start: now, previous: now, playback: false, progress: 0 }
  setPlayback(false)
  label('dawnStatus', '')
  if (sound.checked) spatial.start(stereo.checked)
  if (sound.checked && preferences.ambience) {
    prepareAudio()
    for (const a of ambience.slice(1)) {
      a.volume = 0
      void a.play().catch(() => {})
    }
  }
  quality.resume(nightMode(graphics.value))
  el('overlay').hidden = true
  mirror.replyAge = -1
  setMirror(false)
  el('mirrorBar').hidden = el('mirrorOpen').hidden = false
  el('dawnBar').hidden = false
  el('dawnBack').focus({ preventScroll: true })
  animation = requestAnimationFrame(morningFrame)
}
el('dawnBack').onclick = closeMorning
window.addEventListener('blur', closeMorning)
window.addEventListener('keydown', (e) => {
  if (photoAlbum.expanded() || graphicsLost) return
  if (morning) {
    if (e.code === 'Escape') closeMorning()
    else if (mirror.active && e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)
      mirror.aim = true
    else if (e.target !== daybreak && e.code.startsWith('Arrow')) {
      e.preventDefault()
      keys.add(e.code)
    }
    return
  }
  if (e.code === 'KeyP' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (photo) closePhoto()
    else openPhoto()
    return
  }
  if (photo) {
    if (e.code === 'Escape') closePhoto()
    else if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Digit0') photoReset.click()
    else if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyH') photoFold.click()
    else if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyG') photoLines.click()
    else if (e.target !== photoZoom && e.target !== photoDepth && e.code.startsWith('Arrow')) {
      e.preventDefault()
      const amount = 0.06 / photoZoom.valueAsNumber
      photo.yaw += (Number(e.code === 'ArrowLeft') - Number(e.code === 'ArrowRight')) * amount
      photo.pitch = clamp(
        photo.pitch + (Number(e.code === 'ArrowUp') - Number(e.code === 'ArrowDown')) * amount,
        -1.5,
        1.5,
      )
      renderPhoto()
    }
    return
  }
  if (running && !e.altKey && !e.metaKey && !e.ctrlKey) {
    if (e.code === 'KeyB' && !e.repeat) return toggleGlasses()
    if (optics) {
      if (message) {
        if (e.code === 'Space') {
          e.preventDefault()
          if (!e.repeat) message.press('keyboard', e.timeStamp)
        }
        if (!e.repeat && e.code === 'Escape') el('cancelMark').click()
        if (!e.repeat && e.code === 'Digit1') message.enter('.')
        if (!e.repeat && e.code === 'Digit2') message.enter('-')
        return
      }
      if (e.code === 'KeyI' && !e.repeat) return figureToggle.click()
      if (e.key.toLowerCase() === 'y' && !e.repeat) return el('nextSky').click()
      if (e.code === 'KeyN' && !e.repeat) return el('starMode').click()
      if (e.code === 'KeyK' && !e.repeat) return el('morseStart').click()
      if (e.code === 'Escape' && !e.repeat) return lowerGlasses()
      if (e.code === 'KeyG' && !e.repeat) return el('horizon').click()
      if (e.key.toLowerCase() === 'z' && !e.repeat) return el('magnify').click()
      if (e.code.startsWith('Arrow')) {
        e.preventDefault()
        keys.add(e.code)
      }
      return
    }
  }
  if ((e.code === 'KeyM' || e.code === 'KeyJ') && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey) {
    const panel = e.code === 'KeyM' ? plan : journal
    if (running) pause()
    if (panel.hidden) return
    if (panel.open && !game.ended) void begin(false)
    else {
      panel.open = true
      panel.querySelector('summary')!.focus({ preventScroll: true })
      panel.scrollIntoView({ block: 'start' })
    }
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (running) pause()
    else if (!el('resume').hidden) void begin(false)
    return
  }
  if (!running) return
  if (e.code === 'KeyU' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) speakGoal(true)
  if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) switchBoat()
  if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleWatch()
  if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) followView.click()
  if (e.code === 'KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) freeView.click()
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) watchSignal()
  if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleLantern()
  if (e.code === 'KeyE' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (game.atBook) readBook()
    else if (game.nearbySketch) findSketch()
    else inspectTrunk()
  }
  if (e.code === 'KeyR' && !e.repeat) interact()
  if (['KeyA', 'KeyD', 'KeyS', 'KeyW', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.code)) {
    e.preventDefault()
    auto(false)
    watchingSince = undefined
    keys.add(e.code)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopVoyage()
    closeMorning()
    pause()
  }
})
window.addEventListener('pagehide', closeMorning)
window.addEventListener('pagehide', pause)
function drag(e: PointerEvent) {
  if (thumb !== e.pointerId) return
  if (tap) {
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 9) return
    tap = undefined
  }
  const rect = stick.getBoundingClientRect(),
    a = e.clientX - rect.left - rect.width / 2,
    b = e.clientY - rect.top - rect.height / 2
  const radius = rect.width * 0.32
  const input = stickInput(a, b, radius)
  xStick = input.x
  yStick = input.y
  ;(stick.firstElementChild as HTMLElement).style.transform =
    `translate(${xStick * radius}px,${-yStick * radius}px)`
}
stick.onpointerdown = (e) => {
  if (thumb !== -1) return
  auto(false)
  watchingSince = undefined
  thumb = e.pointerId
  stick.setPointerCapture(thumb)
  if (controls.tap && game.target.action && e.button === 0 && look === -1) {
    const rect = stick.firstElementChild!.getBoundingClientRect()
    if (
      Math.hypot(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2) <=
      rect.width / 2
    )
      tap = { x: e.clientX, y: e.clientY, at: e.timeStamp, action: game.target.action }
  }
  drag(e)
}
stick.onpointermove = drag
stick.onpointerup = (e) => {
  if (thumb !== e.pointerId) return
  const activate =
    tap &&
    e.timeStamp - tap.at < 400 &&
    Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 9 &&
    tap.action === game.target.action
  resetStick()
  if (activate) interact()
}
stick.onpointercancel = stick.onlostpointercapture = (e) => {
  if (e.pointerId === thumb) resetStick()
}
window.addEventListener('resize', () => {
  resetStick()
  photoTouches.clear()
  look = -1
})
canvas.onpointerdown = (e) => {
  if (photo && e.pointerType === 'touch') {
    if (photoTouches.size >= 2) return
    photoTouches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    canvas.setPointerCapture(e.pointerId)
    if (photoTouches.size === 2) {
      pinchScale = photoZoom.valueAsNumber / pinchDistance()
      return
    }
  }
  if (look !== -1) return
  if (
    controls.walk &&
    running &&
    !optics &&
    watchingSince === undefined &&
    thumb === -1 &&
    game.aboard < 0 &&
    game.boat >= 0 &&
    e.button === 0
  )
    floorTap = { x: e.clientX, y: e.clientY, start: e.timeStamp }
  watchingSince = undefined
  tap = undefined
  look = e.pointerId
  canvas.setPointerCapture(look)
  lastX = e.clientX
  lastY = e.clientY
}
canvas.onpointermove = (e) => {
  const touch = photoTouches.get(e.pointerId)
  if (photo && touch) {
    touch.x = e.clientX
    touch.y = e.clientY
    if (photoTouches.size === 2) {
      const zoom = photoZoom.valueAsNumber
      photoZoom.valueAsNumber = clamp(pinchDistance() * pinchScale, 1, 3)
      if (zoom !== photoZoom.valueAsNumber) queuePhoto()
      return
    }
  }
  if (e.pointerId !== look || message) return
  if (floorTap) {
    if (Math.hypot(e.clientX - floorTap.x, e.clientY - floorTap.y) <= 8) return
    floorTap = undefined
  }
  const dx = (e.clientX - lastX) * 0.005 * controls.speed
  const dy = (e.clientY - lastY) * 0.004 * controls.speed
  if (morning) {
    morning.yaw -= dx
    morning.pitch = clamp(morning.pitch - dy, -1.35, 1.35)
  } else if (photo) {
    photo.yaw -= dx / photoZoom.valueAsNumber
    photo.pitch = clamp(photo.pitch - dy / photoZoom.valueAsNumber, -1.5, 1.5)
    queuePhoto()
  } else if (optics) {
    optics.yaw -= dx / optics.zoom
    optics.pitch = clamp(optics.pitch - dy / optics.zoom, -1.5, 1.5)
  } else {
    yaw -= dx
    pitch = clamp(pitch - dy, -1.2, 1.1)
  }
  lastX = e.clientX
  lastY = e.clientY
}
canvas.onpointerup = (e) => {
  if (e.pointerId !== look || !floorTap || !draw || !running) return
  const { x, y, start } = floorTap
  floorTap = undefined
  if (e.timeStamp - start > 420 || Math.hypot(e.clientX - x, e.clientY - y) > 8) return
  const point = draw.pickFloor(x, y)
  const path = point && walkRoute(game.player, point, game.minutes)
  if (path) auto(true, path)
  else {
    auto(false)
    caption = 'Kein freier Weg · Näher auf den Boden tippen'
    captionUntil = time + 2
  }
}
canvas.onlostpointercapture = (e) => {
  if (photo && photoTouches.delete(e.pointerId) && photoTouches.size) {
    const [[id, remaining]] = photoTouches
    look = id
    lastX = remaining.x
    lastY = remaining.y
    return
  }
  if (e.pointerId !== look) return
  floorTap = undefined
  look = -1
}
const key = (name: string) => Number(keys.has(name))
const pad = new NightPad()
let menuPadFrame = 0
function showPadPanel(panel: HTMLDetailsElement) {
  if (panel.hidden) return
  const other = panel === plan ? journal : plan
  other.open = false
  panel.open = true
  panel.querySelector('summary')!.focus({ preventScroll: true })
  panel.scrollIntoView({ block: 'start' })
}
function trunkPad() {
  const buttons = game.trunkOpen ? printButtons : dialButtons
  if (pad.hit(2) && !game.trunkOpen) return el('trunkCheck').click()
  const delta = Number(pad.hit(15)) - Number(pad.hit(14))
  if (!delta && !pad.hit(0)) return
  const current = Array.from(buttons).findIndex((button) => button === document.activeElement)
  const selected = buttons[current < 0 ? 0 : (current + delta + buttons.length) % buttons.length]
  selected.focus({ preventScroll: true })
  selected.scrollIntoView({ block: 'nearest' })
  if (pad.hit(0)) selected.click()
}
function listenPausedPad() {
  cancelAnimationFrame(menuPadFrame)
  if (
    !pad.connected ||
    running ||
    game.ended ||
    document.hidden ||
    !document.hasFocus() ||
    el('overlay').hidden
  )
    return
  menuPadFrame = requestAnimationFrame(() => {
    if (running || loading || document.hidden || !document.hasFocus() || el('overlay').hidden) return
    pad.poll()
    if (photoAlbum.expanded()) {
      if (pad.hit(1)) el('fullClose').click()
      else if (pad.hit(14)) el('fullPrev').click()
      else if (pad.hit(15)) el('fullNext').click()
      return listenPausedPad()
    }
    if (pad.hit(9) || pad.hit(1)) return void begin(false)
    if (pad.hit(12)) showPadPanel(plan)
    else if (pad.hit(13)) showPadPanel(journal)
    else if (trunk.open && !journal.open && !plan.open) trunkPad()
    else if (journal.open) {
      if (pad.hit(14)) voyagePrev.click()
      if (pad.hit(15)) voyageNext.click()
      if (pad.hit(0)) voyagePlay.click()
    } else if (plan.open && !el('forecast').hidden) {
      const direction = Number(pad.hit(15)) - Number(pad.hit(14))
      if (direction) {
        mapTime.valueAsNumber += direction * 5
        drawPlan()
      }
    }
    listenPausedPad()
  })
}
function reconnectPad() {
  if (running || loading || game.ended || el('resume').hidden || el('overlay').hidden) return
  pad.reset()
  pad.poll()
  listenPausedPad()
}
window.addEventListener('gamepadconnected', reconnectPad)
window.addEventListener('focus', reconnectPad)
function controller() {
  const active = pad.used ? pad.activeIndex : -1
  pad.poll()
  if (active >= 0 && pad.activeIndex !== active) return pause()
  if (pad.hit(12) || pad.hit(13)) {
    pause()
    showPadPanel(pad.hit(12) ? plan : journal)
    return
  }
  if (pad.hit(9)) return pause()
  if (message) {
    if (pad.hit(1)) el('cancelMark').click()
    else if (pad.hit(0)) message.enter('.')
    else if (pad.hit(2)) message.enter('-')
    return
  }
  if (pad.hit(5)) return toggleGlasses()
  if (optics) {
    if (pad.hit(1)) lowerGlasses()
    else if (pad.hit(4)) el('starMode').click()
    else if (pad.hit(0)) optics.aim = true
    else if (pad.hit(2)) el('magnify').click()
    else if (pad.hit(14) && !figureToggle.hidden) figureToggle.click()
    else if (pad.hit(15) && !keepStars.hidden) keepStars.click()
    else if (pad.hit(3) && optics.star !== undefined) el('nextSky').click()
    else if (pad.hit(3) && !el('morseStart').hidden) el('morseStart').click()
    return
  }
  if (pad.move.x || pad.move.y || pad.look.x || pad.look.y) {
    if (assist) auto(false)
    watchingSince = undefined
  }
  if (pad.hit(0)) interact()
  else if (pad.hit(2)) toggleLantern()
  else if (pad.hit(3) && game.aboard < 0 && game.boat >= 0) auto(!assist)
  else if (pad.hit(4)) followView.click()
  else if (pad.hit(15)) switchBoat()
  else if (pad.hit(1)) {
    if (game.atBook) readBook()
    else if (game.nearbySketch) findSketch()
    else inspectTrunk()
  }
}
el('routeMap').onclick = () => showPadPanel(plan)
el('routeChapters').onclick = () => {
  const chapters = el('chapters') as HTMLDetailsElement
  chapters.open = true
  chapter.focus({ preventScroll: true })
  chapters.scrollIntoView({ block: 'start' })
}
el('routeManual').onclick = () => void begin(false)
function routeBlocked() {
  const water = game.water
  pause()
  el('routeBlocked').hidden = false
  el('routeChapters').hidden = el('chapters').hidden
  label(
    'routeReason',
    water >= wadingLimit - 0.02
      ? 'Hier steht das Wasser ' +
          Math.round(water * 100) +
          ' cm hoch. Der Weg führt in zu tiefes Wasser. Suche einen höher gelegenen Weg.'
      : 'Die Wegführung kommt hier nicht weiter. Prüfe die Route auf der Karte oder lenke selbst.',
  )
  el('routeMap').focus({ preventScroll: true })
}
function walk(dt: number) {
  if (message) return
  if (optics) {
    const rate = (dt * 1.8) / optics.zoom
    optics.yaw += (key('ArrowLeft') - key('ArrowRight') - pad.look.x * controls.speed) * rate
    optics.pitch = clamp(
      optics.pitch + (key('ArrowUp') - key('ArrowDown') + pad.look.y * controls.speed) * rate,
      -1.5,
      1.5,
    )
    return
  }
  yaw += (key('ArrowLeft') - key('ArrowRight') - pad.look.x * controls.speed) * dt * 1.8
  if (pad.look.y) pitch = clamp(pitch + pad.look.y * controls.speed * dt * 1.45, -1.2, 1.1)
  if (game.aboard >= 0) return
  const p = game.player,
    goal = game.target
  const speed = (walkingSpeed * dt) / (1 + 2.8 * game.water)
  const forward = key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown') + yStick + pad.move.y
  if (controls.turn) yaw -= xStick * dt * 2.1 * controls.speed
  const right = key('KeyD') - key('KeyA') + (controls.turn ? 0 : xStick) + pad.move.x
  let dx = right * Math.cos(yaw) - forward * Math.sin(yaw),
    dz = -forward * Math.cos(yaw) - right * Math.sin(yaw)
  if (detour && goal.action) {
    auto(false)
    return
  }
  if (destination) {
    dx = destination.x - p.x
    dz = destination.z - p.z
    const length = Math.hypot(dx, dz)
    if (length < 0.001) {
      destination = waypoints.shift()
      if (!destination) auto(detour)
      return
    }
    if (game.boat < 0 || !walkableLine(p, destination, game.minutes)) {
      const path = game.boat >= 0 ? walkRoute(p, waypoints.at(-1) ?? destination, game.minutes) : undefined
      if (detour && !path && game.boat >= 0) return routeBlocked()
      auto(!!path, path, detour && !!path)
      caption = path ? 'Weg gesperrt · Ausweichroute gefunden' : 'Weg gesperrt · Angehalten'
      captionUntil = time + 2
      return
    }
    if (!reduced && (detour || stops.some((stop) => stop === (waypoints.at(-1) ?? destination)))) {
      const turn = Math.atan2(-dx, -dz) - yaw
      yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5)
    }
    const stride = Math.max(length, speed)
    dx /= stride
    dz /= stride
  } else if (assist) {
    if (goal.action || game.boat < 0) {
      auto(false)
      return
    }
    const direction = game.guidance()
    dx = direction.dx
    dz = direction.dz
    const target = Math.atan2(-dx, -dz) - yaw
    yaw += Math.atan2(Math.sin(target), Math.cos(target)) * Math.min(1, dt * 6)
  }
  const scale = speed / Math.max(1, Math.hypot(dx, dz))
  const before = { ...p }
  game.move(dx * scale, dz * scale)
  const distance = Math.hypot(p.x - before.x, p.z - before.z)
  if (assist && (!destination || detour)) {
    // Sliding at a flooded stair can produce tiny sideways movements indefinitely.
    stalledSeconds = distance < speed * 0.05 ? stalledSeconds + dt : 0
    if (stalledSeconds >= 0.5) {
      const path = detour ? undefined : walkRoute(p, goal, game.minutes)
      if (!path) return routeBlocked()
      auto(true, path, true)
      caption = 'Weg blockiert · Ausweichroute gefunden'
      captionUntil = time + 3
    }
  } else if (destination && speed > 0 && distance === 0) {
    auto(false)
    caption = 'Weg blockiert · Neues Ziel wählen'
    captionUntil = time + 2
  }
  const previousStep = Math.floor(step / Math.PI)
  step += distance * 4.6
  if (Math.floor(step / Math.PI) !== previousStep)
    play(game.water > 0.08 ? 'dip' : 'step' + (1 + (previousStep % 4)), game.water > 0.08 ? 0.22 : 0.74)
}
function label(id: string, value: string) {
  if (el(id).textContent !== value) el(id).textContent = value
}
const repeatGoal = el('repeatGoal')
repeatGoal.onclick = () => speakGoal(true)
function speakGoal(repeat = false) {
  const muted = !sound.checked || !spoken.checked || spoken.disabled
  if (repeatGoal.hidden !== muted) repeatGoal.hidden = muted
  if (!running || repeatGoal.hidden || document.hidden) return
  const objective = el('objective').textContent ?? ''
  const action = el('use') as HTMLButtonElement
  // Stroke counts and recovery prompts change faster than a spoken sentence.
  const rowing = game.rowing && game.afloat
  const instruction = rowing ? 'Vom Schiff wegrudern' : objective
  const verb = rowing || action.hidden || action.disabled ? '' : action.textContent
  let detail = ''
  if (repeat && !el('arrow').hidden) {
    const aim = destination ?? game.target
    const dx = aim.x - game.player.x
    const dz = game.player.z - aim.z
    const distance = Math.hypot(dx, dz)
    const direction = guideCue(Math.atan2(dx, dz) + yaw, distance).text
    detail = (destination ? '. Nächste Etappe. ' : '. ') + direction + ', ' + Math.ceil(distance) + ' Meter.'
  }
  narrator.announce(verb ? instruction + '. ' + verb : instruction, repeat, detail)
}
const cadence = el('cadence')
const beatBar = cadence.querySelector('i')!
function showCadence() {
  const visible = game.rowing && game.afloat
  if (cadence.hidden === visible) cadence.hidden = !visible
  if (!visible) return
  const recovering = game.strokeAge < strokeSeconds
  const ready = !recovering && game.beatLeft > 0
  cadence.classList.toggle('ready', ready)
  const fill = recovering ? game.strokeAge / strokeSeconds : game.beatLeft / beatWindow
  beatBar.style.transform = 'scaleX(' + (reduced ? Number(ready) : fill) + ')'
  let cue = 'Takt neu setzen'
  if (!game.strokes) cue = 'Gib den Takt vor'
  else if (game.strokes === strokeCount) cue = 'Geschafft'
  else if (ready) cue = 'Jetzt ziehen!'
  else if (recovering) cue = 'Bei Gold ziehen'
  label('beatHint', cue + ' · Im Takt ' + game.onBeat + '/' + (strokeCount - 1))
}
// Avoid invalidating selectors on the entire HUD for unchanged controls.
function hideHud(node: HTMLElement, hidden: boolean) {
  if (node.hidden !== hidden) node.hidden = hidden
}
function hud() {
  showCadence()
  const goal = game.target,
    p = game.player
  if (!game.canWatchSignal) watchingSince = undefined
  if (watchingSince !== undefined) watchUntil = 0
  const open = time < watchUntil
  if (el('watch').hidden === open) {
    el('watch').hidden = !open
    el('watchKey').setAttribute('aria-expanded', String(open))
  }
  if (open) {
    const minutes = 1420 + game.minutes
    el('hourHand').setAttribute('transform', 'rotate(' + minutes / 2 + ')')
    el('minuteHand').setAttribute('transform', 'rotate(' + minutes * 6 + ')')
    const boat = game.aboard >= 0 ? game.aboard : game.boat
    const remaining = Math.ceil(launches[boat] - game.minutes)
    label(
      'watchTime',
      clock(game.minutes) + (remaining > 0 ? ' · Ablegen in ' + remaining + ' Min.' : ' · Bordzeit'),
    )
  }
  hideHud(el('glasses'), game.aboard < 0 && p.z > -10.3)
  hideHud(el('signal'), !game.canWatchSignal || watchingSince !== undefined)
  hideHud(el('compass'), watchingSince !== undefined)
  const nearby = watchingSince === undefined && !!game.nearbySketch
  hideHud(el('readBook'), !game.atBook)
  hideHud(el('findSketch'), !nearby)
  hideHud(el('inspectTrunk'), nearby || !game.atTrunk)
  hideHud(el('switchBoat'), !game.canSwitchBoat || nearby)
  if (!el('switchBoat').hidden)
    label('switchBoat', game.preferStarboard ? 'Zu Backbord · 00:45' : 'Zu Steuerbord · 02:05')
  const countdown = game.rescue && game.aboard < 0
  el('clock').classList.toggle('countdown', countdown)
  el('clock').classList.toggle('urgent', countdown && launches[1] - game.minutes <= 3)
  const completed = countdown ? rescueProgress(game) : 0
  if (countdown) {
    label('clock', rescueClock(game) + ' bis Abfahrt · ' + completed + '/' + rescueSteps.length)
  } else label('clock', clock(game.minutes))
  hideHud(stick, game.aboard >= 0)
  label('zone', game.aboard >= 0 ? 'Rettungsboot' : area(p.z, p.x))
  label('angle', 'Trimm ' + ((game.scene.trim * 180) / Math.PI).toFixed(1) + '°')
  label('water', 'Wasser ' + Math.round(game.water * 100) + ' cm')
  label('power', 'Licht ' + Math.round(game.scene.voltage * 100) + ' %')
  const salonHint = p.z > 3.5 && p.z < 5.9 && p.x > -1.65 && !game.bookSolved && game.boat >= 0
  const blackout = game.scene.voltage === 0 && !lantern && game.aboard < 0
  const hearingSignal = time < signalUntil
  hideHud(
    el('event'),
    !hearingSignal &&
      (nearby || game.atBook || ((freeView.checked || !!optics) && !blackout && time >= captionUntil)),
  )
  el('lantern').classList.toggle('needed', blackout)
  label(
    'event',
    hearingSignal
      ? '[' + signalCaption + ']'
      : time < captionUntil
        ? (blackout ? 'Stromausfall · Licht mit L · ' : '') + '[' + caption + ']'
        : blackout
          ? 'Stromausfall · Handlampe mit L oder Symbol einschalten'
          : countdown && rescueSteps[completed]
            ? clock(game.minutes) + ' · ' + rescueSteps[completed][0]
            : salonHint
              ? 'Lesesalon A 22 · Offene Tür an Backbord'
              : clock(game.event.at) + ' · ' + game.event.title,
  )
  el('elapsed').style.transform = 'scaleX(' + (game.minutes / 160).toFixed(4) + ')'
  const aim = destination ?? goal
  const angle = Math.atan2(aim.x - p.x, p.z - aim.z) + yaw
  el('arrow').style.transform = 'rotate(' + angle + 'rad)'
  hideHud(el('arrow'), (!destination && !!goal.action) || game.aboard >= 0 || game.boat < 0)
  const cue =
    audioGuide.checked && !el('arrow').hidden && !optics && watchingSince === undefined
      ? guideCue(angle, Math.hypot(aim.x - p.x, aim.z - p.z))
      : undefined
  spatial.guide(cue, sound.checked ? preferences.effects : 0)
  label(
    'distance',
    cue
      ? Math.ceil(Math.hypot(aim.x - p.x, aim.z - p.z)) + ' m · ' + cue.text
      : destination
        ? Math.ceil(Math.hypot(destination.x - p.x, destination.z - p.z)) + ' m · Etappe'
        : game.aboard >= 0
          ? game.rowing && game.afloat
            ? Math.round(game.rowDistance) + ' m gerudert'
            : 'Rettungsboot'
          : game.boat < 0
            ? 'Letzte Minuten'
            : goal.action
              ? controls.tap
                ? 'Kreismitte oder R'
                : 'R · Interaktion'
              : Math.ceil(Math.hypot(p.x - goal.x, p.z - goal.z)) + ' m · Wegweiser',
  )
  label(
    'objective',
    detour
      ? 'Ausweichroute · ' + goal.text
      : destination
        ? (stops.find((stop) => stop === (waypoints.at(-1) ?? destination))?.name ?? 'Markierter Punkt')
        : goal.text,
  )
  stick.classList.toggle('ready', controls.tap && !!goal.action && game.aboard < 0)
  const recovering = game.rowing && game.afloat && !goal.action
  const use = el('use') as HTMLButtonElement
  hideHud(use, !goal.action && !recovering)
  if (use.disabled !== recovering) use.disabled = recovering
  label('use', recovering ? 'Ruder zurückholen …' : goal.action)
  speakGoal()
  hideHud(el('assist'), game.aboard >= 0 || game.boat < 0)
  label(
    'skip',
    game.aboard < 0
      ? 'Zeit vor'
      : game.minutes < launches[game.aboard]
        ? 'Zum Ablegen'
        : game.rowing && !game.afloat
          ? 'Zum Rudern'
          : 'Zum Epilog',
  )
}
function frame(now: number) {
  if (!running) return
  if (!quality.present(now)) {
    animation = requestAnimationFrame(frame)
    return
  }
  const elapsed = previous ? Math.max(0, (now - previous) / 1000) : 0
  const dt = Math.min(0.2, elapsed)
  previous = now
  time += dt
  if (game.bell) game.alarmAge = Math.min(10, game.alarmAge + dt)
  controller()
  if (!running) return
  // A delayed frame must not consume more rescue time than movement permits.
  const recoveringOar = game.strokeAge < strokeSeconds
  game.advance(dt)
  if (recoveringOar && game.strokeAge >= strokeSeconds && game.beatLeft > 0 && !game.ended && sound.checked)
    spatial.oarReady(preferences.effects)
  walk(dt)
  if (!running) return
  mix(dt)
  hud()
  if (message && optics) {
    // Keep the target in frame while the lifeboat moves during transmission.
    optics.aim = true
    updateMessage(dt)
  }
  const shake = !reduced && game.minutes < 0.6 ? 0.014 * Math.sin(time * 38) * (1 - game.minutes / 0.6) : 0
  const view = draw!(
    game,
    optics?.yaw ?? yaw,
    optics?.pitch ?? pitch + shake,
    time,
    reduced || optics ? 0 : step,
    message && !reduced ? pulse : lantern,
    watchingSince,
    undefined,
    optics,
    -1,
    destination,
    followView.checked,
  )
  if (optics) {
    if (optics.aim) {
      optics.yaw = view.y
      optics.pitch = view.x
      optics.aim = false
    }
    if (!message) updateSighting(optics, dt)
  }
  lastView.yaw = view.y
  lastView.pitch = view.x
  if (game.ended) pause()
  else animation = requestAnimationFrame(frame)
}

function updateSighting(scope: NonNullable<typeof optics>, dt: number) {
  if (scope.star !== undefined) {
    const figure = skies[scope.chart ?? 0]
    const starCount = figure.coordinates.length
    if (scope.star === starCount) return
    if (scope.check && scope.aligned) {
      scope.star++
      const progress = partialStars.get(game) ?? []
      progress[scope.chart ?? 0] = scope.star
      partialStars.set(game, progress)
      scope.check = false
      scope.held = 0
      if (scope.star === starCount) {
        game.remember(figure.key)
        scope.aim = true
        scope.zoom = 3
        label('magnify', '3×')
        showFigure()
        return
      }
      scope.aligned = false
    } else if (scope.check) {
      label('sighting', 'Sicht versperrt · Standort wechseln')
      scope.held = -1
      scope.check = false
      return
    }
    if (!scope.aligned) scope.held = 0
    else if (scope.held < 0) return
    else scope.held += dt
    scope.check = scope.held >= 0.75
    label(
      'sighting',
      scope.star +
        1 +
        ' / ' +
        starCount +
        ' · ' +
        (scope.aligned ? 'Ruhig halten …' : 'Goldenen Ring anvisieren'),
    )
    return
  }
  if (scope.check) {
    if (scope.aligned) {
      game.remember('steamer')
      updateScenes()
      el('morseStart').hidden = game.journal.some((entry) => entry.key === 'sos')
      label('sighting', 'Dampfer gesichtet · Im Logbuch')
    } else label('sighting', 'Sicht versperrt · Standort wechseln')
    scope.held = -1
    scope.check = false
  } else if (!scope.aligned) {
    el('morseStart').hidden = true
    scope.held = 0
    label('sighting', '')
  } else if (scope.held >= 0) {
    scope.held += dt
    scope.check = scope.held >= 1
    label('sighting', 'Horizont beobachten …')
  }
}
