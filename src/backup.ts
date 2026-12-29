import { clock } from './night.ts'
import { nightSave, restoreNight } from './nightSave.ts'
import { sceneIds } from './nightStarts.ts'
import { restoreTravels } from './travel.ts'
import { restorePlan, destinationId } from './directory.ts'
import { pinData, restorePins } from './floorChart.ts'
import { Journal } from './journal.ts'
import { MissionBook } from './missions.ts'
import { readLocal, savedView, storagePrefix } from './preferences.ts'
import { rememberTour, restoreTour } from './tourMemory.ts'

const format = 'titanic.1912'
const limit = 2 * 1024 * 1024
const keys = ['view', 'missions', 'draft', 'journal', 'pins', 'travels'] as const
const nightKeys = ['night.v1', 'night.pause.v1', 'night.scenes.v1'] as const
type Fields = Record<(typeof keys)[number], unknown> & Partial<Record<(typeof nightKeys)[number], unknown>>

function cleanNight(data: Fields) {
  const result: {
    'night.v1'?: ReturnType<typeof nightSave>
    'night.pause.v1'?: ReturnType<typeof nightSave>
    'night.scenes.v1'?: typeof sceneIds
  } = {}
  for (const key of ['night.v1', 'night.pause.v1'] as const) {
    const restored = restoreNight(data[key])
    if (!restored) continue
    const { game, yaw, pitch, lantern } = restored
    result[key] = nightSave(game, { yaw, pitch, lantern })
  }
  const scenes = data['night.scenes.v1']
  if (Array.isArray(scenes)) {
    const completed = sceneIds.filter((id) => scenes.includes(id))
    if (completed.length) result['night.scenes.v1'] = completed
  }
  return result
}

// Only transfer progress. The other device keeps its own performance and
// accessibility settings. Rebuild catalogue references rather than trusting labels.
function clean(data: Fields) {
  const pins = restorePins(data.pins)
  const position = savedView(data.view)
  const travels = restoreTravels(data.travels)
  const tour = restoreTour(data.view, pins, travels)
  const missions = new MissionBook(data.missions)
  if (!data.missions && position) missions.save(tour, position)
  return {
    ...cleanNight(data),
    travels,
    view: position ? { ...position, tour: rememberTour(tour, pins) } : null,
    missions: missions.data(),
    draft: restorePlan(data.draft).map(destinationId),
    journal: new Journal(data.journal).done,
    pins: pins.map(pinData),
  }
}
type Progress = ReturnType<typeof clean>
export function currentProgress() {
  return clean({
    ...Object.fromEntries(nightKeys.map((key) => [key, readLocal(key)])),
    travels: readLocal('travels'),
    view: readLocal('view'),
    missions: readLocal('missions'),
    draft: readLocal('draft'),
    journal: readLocal('journal'),
    pins: readLocal('pins'),
  })
}
export function encodeProgress(data: Progress) {
  const version = nightKeys.some((key) => data[key] !== undefined) ? 3 : 2
  const text = JSON.stringify({ format, version, data })
  if (new Blob([text]).size > limit) throw Error('Die Sicherung ist größer als 2 MB.')
  return text
}

export function decodeProgress(text: string) {
  if (text.length > limit) throw Error()
  const raw = JSON.parse(text)
  if (raw?.format !== format || ![1, 2, 3].includes(raw.version) || !raw.data || typeof raw.data !== 'object')
    throw Error()
  if ((raw.version === 3) !== nightKeys.some((key) => Object.hasOwn(raw.data, key))) throw Error()
  if (raw.version === 1) {
    if (Object.hasOwn(raw.data, 'travels')) throw Error()
    raw.data.travels = {}
  }
  // Phase 1 files contain exactly the original eight mission records.
  const old = raw.data.missions
  if (
    raw.version === 1 &&
    old &&
    Object.keys(old).length === 8 &&
    ['post', 'wache', 'funk', 'proviant', 'heizer', 'baeder', 'training', 'bruecke'].every((id) =>
      Object.hasOwn(old, id),
    )
  ) {
    raw.data.missions = { ...new MissionBook(null).data(), ...old }
  }
  const data = clean(raw.data)
  // A partial restore could erase a mission or redirect a pin. Compare all
  // expected fields after validation; object key order is irrelevant.
  const ordered = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(ordered)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([k, x]) => [k, ordered(x)]),
          )
        : v
  if (JSON.stringify(ordered(raw.data)) !== JSON.stringify(ordered(JSON.parse(JSON.stringify(data)))))
    throw Error()
  return data
}

export function replaceProgress(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  data: Progress,
) {
  // Missing night slots, including those absent from legacy exports, stay untouched.
  const included = [...keys, ...nightKeys.filter((key) => data[key] !== undefined)]
  const writes = included.map((k) => ({
    key: storagePrefix + k,
    before: storage.getItem(storagePrefix + k),
    after: JSON.stringify(data[k]),
  }))
  let count = 0
  try {
    for (const w of writes) {
      storage.setItem(w.key, w.after)
      count++
    }
  } catch (error) {
    for (const { key, before } of writes.slice(0, count).reverse()) {
      if (before === null) storage.removeItem(key)
      else storage.setItem(key, before)
    }
    throw error
  }
}

export const backupPanel = `<small>R.M.S. Titanic</small><h2 id="modalTitle">Spielstand</h2>
<section id="backup">
<p>Die Datei enthält Rundgang, Reisen und vorhandene Spielstände und Szenen aus „Die letzte Nacht“. Fotos bleiben im Browser. Lade sie im Fotoalbum einzeln als PNG herunter.</p>
<strong>Auf diesem Gerät</strong><p id="backup-now"></p>
<button id="backup-save">Spielstand herunterladen</button>
<button id="backup-open">JSON-Datei auswählen</button>
<input type="file" accept=".json,application/json" hidden id="backup-file">
<div role="status" id="backup-info"></div>
<div id="backup-check" hidden>
<strong>Aus der Datei</strong><p id="backup-next"></p>
<p>Der Import ersetzt den Rundgang, die Reisen und nur die aufgeführten Nachtstände. Danach lädt das Spiel neu. Sichere vorher deinen bisherigen Spielstand. Grafik, Ton und Bedienung bleiben unverändert.</p>
<button id="backup-apply">Spielstand ersetzen</button>
<button id="backup-cancel">Abbrechen</button>
</div></section>`

function summary(data: Progress) {
  const book = new MissionBook(data.missions)
  return [
    data.view?.label ?? 'Kein gespeicherter Standort',
    Object.keys(data.travels).length + ' Reisen',
    book.finished.size + ' abgeschlossen',
    book.open.size + ' begonnen',
    data.journal.length + ' Erlebnisse',
    data.pins.length + ' Markierungen',
    data.draft.length + ' geplante Ziele',
    ...(data['night.v1'] ? ['Nacht manuell ' + clock(data['night.v1'].minutes)] : []),
    ...(data['night.pause.v1'] ? ['Letzte Pause ' + clock(data['night.pause.v1'].minutes)] : []),
    ...(data['night.scenes.v1'] ? [data['night.scenes.v1'].length + ' Nachtszenen'] : []),
  ].join(' · ')
}

export function mountBackup(root: HTMLElement) {
  const get = (id: string) => root.querySelector<HTMLElement>('#backup-' + id)!
  const input = root.querySelector<HTMLInputElement>('#backup-file')!
  const info = get('info'),
    check = get('check')
  let pending: Progress | undefined
  let revision = 0
  const reset = () => {
    revision++
    pending = undefined
    input.value = ''
    check.hidden = true
    info.textContent = ''
  }
  try {
    localStorage.getItem(storagePrefix + 'view')
    get('now').textContent = summary(currentProgress())
  } catch {
    get('now').textContent = 'Der Browserspeicher ist gesperrt. Bitte erlaube das Speichern für diese Seite.'
    get('save').hidden = get('open').hidden = true
    return
  }
  get('save').onclick = () => {
    try {
      const text = encodeProgress(currentProgress())
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      a.download = 'Titanic-Spielstand-' + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
      info.textContent = 'Download gestartet.'
    } catch {
      info.textContent = 'Sicherung fehlgeschlagen. Bitte prüfe den Browserspeicher.'
    }
  }
  get('open').onclick = () => {
    reset()
    input.click()
  }
  get('cancel').onclick = reset
  input.onchange = async () => {
    const file = input.files?.[0]
    reset()
    if (!file) return
    const token = revision
    try {
      if (file.size > limit) throw Error()
      const data = decodeProgress(await file.text())
      if (revision !== token) return
      pending = data
      get('next').textContent = summary(data)
      check.hidden = false
      get('cancel').focus()
    } catch {
      if (revision === token)
        info.textContent =
          'Ungültige oder inkompatible Sicherung (max. 2 MB). Dein Spielstand bleibt erhalten.'
    }
  }
  get('apply').onclick = () => {
    if (!pending) return
    try {
      replaceProgress(localStorage, pending)
      location.reload()
    } catch {
      info.textContent = 'Import fehlgeschlagen. Bitte prüfe den freien Browserspeicher.'
    }
  }
}
