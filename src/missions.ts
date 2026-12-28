import { assignments } from './assignments.ts'
import { RadioDrill, lessons, radioDesk } from './radioDrill.ts'
import { ProvisionRound, orders } from './provisions.ts'
import { BathRound, bathRoundStops } from './bathRound.ts'
import { BridgeDrill, drillSteps } from './bridgeDrill.ts'
import { FireRound, fireStops } from './fireRound.ts'
import { GymRound, exercises } from './gymRound.ts'
import { MailRound, mailStops } from './mailRound.ts'
import type { Navigator } from './navigator.ts'
import { savedView, type SavedView } from './preferences.ts'
import { WatchRoute, watchStops, wheel } from './watch.ts'

export const missions = [
  {
    id: 'post',
    title: 'Postdienst',
    deck: 'G · Orlop',
    route: MailRound,
    start: mailStops[0].point,
    count: mailStops.length,
    description: 'Sortiere eine Sendung für New York und bediene den Kettenzug.',
    drawing: '<rect x="3" y="7" width="26" height="18" rx="2"/><path d="m4 9 12 9L28 9M4 24l9-8m6 0 9 8"/>',
  },
  {
    id: 'wache',
    title: 'Brückenwache',
    deck: 'Bootsdeck',
    route: BridgeDrill,
    start: wheel,
    count: drillSteps.length,
    description: 'Übernimm das Ruder, lies die Karte und sende ein Lichtsignal.',
    drawing:
      '<circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="3"/><path d="M16 2v11m0 6v11M2 16h11m6 0h11M6 6l8 8m4 4 8 8m0-20-8 8m-4 4-8 8"/>',
  },
  {
    id: 'funk',
    title: 'Funkübung',
    deck: 'Bootsdeck',
    route: RadioDrill,
    start: radioDesk,
    count: lessons.length,
    description: 'Entziffere zwei Rufzeichen und morse die Antwort der Titanic.',
    drawing:
      '<circle cx="16" cy="11" r="2"/><path d="M11 6a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M7 2a13 13 0 0 0 0 18M25 2a13 13 0 0 1 0 18M10 30l6-17 6 17M12 25h8"/>',
  },
  {
    id: 'proviant',
    title: 'Frühstücksdienst',
    deck: 'Orlopdeck',
    route: ProvisionRound,
    start: orders[0].point,
    count: orders.length,
    description: 'Packe im Vorratsraum den Wagen für die Frühstücksküche.',
    drawing: '<path d="M3 13h26l-4 14H7zM8 13l6-9m10 9-6-9M11 17l1 6m4-6v6m5-6-1 6"/>',
  },
  {
    id: 'heizer',
    title: 'Heizerrunde',
    deck: 'Kesselraum 3',
    route: FireRound,
    start: fireStops[0].point,
    count: fireStops.length,
    description: 'Prüfe die Feuertüren an drei Feuerständen zwischen den Kesseln.',
    drawing:
      '<path d="M15 29C5 27 3 19 9 11q0 5 3 6c-1-7 6-8 4-15 7 5 8 11 7 15q3-1 3-6c6 12-2 18-9 18 6-4 2-8-1-12 1 5-7 6-1 12Z"/>',
  },
  {
    id: 'baeder',
    title: 'Bäderrunde',
    deck: 'F-Deck',
    route: BathRound,
    start: bathRoundStops[0],
    count: bathRoundStops.length,
    description: 'Öffne den Trinkbrunnen und gehe vom Dampfbad zum Schwimmbecken.',
    drawing:
      '<path d="M9 22V7a3 3 0 0 1 6 0m3 15V7a3 3 0 0 1 6 0M9 11h9m-9 6h9M2 22q4-3 7 0t7 0 7 0 7 0M2 27q4-3 7 0t7 0 7 0 7 0"/>',
  },
  {
    id: 'training',
    title: 'Training',
    deck: 'Bootsdeck',
    route: GymRound,
    start: exercises[0].point,
    count: exercises.length,
    description: 'Teste vier Turngeräte, vom Fahrrad bis zum mechanischen Pferd.',
    drawing:
      '<circle cx="8" cy="21" r="6"/><circle cx="24" cy="21" r="6"/><path d="M8 21l5-10 5 10H8m10 0 4-10h-9l-2-4m-3 0h6m10 14L21 6h5"/>',
  },
  {
    id: 'bruecke',
    title: 'Brückenrundgang',
    deck: 'Bootsdeck · A',
    route: WatchRoute,
    start: wheel,
    count: watchStops.length,
    description: 'Folge dem Weg durch die Offiziersräume bis zur Großen Freitreppe.',
    drawing:
      '<circle cx="16" cy="16" r="13"/><path d="m23 9-4 10-10 4 4-10zM13 13l6 6M16 3v3m0 20v3M3 16h3m20 0h3"/>',
  },
  ...assignments,
]

export type Mission = (typeof missions)[number]
type Progress = { index: number; position: SavedView }
export class MissionBook {
  readonly finished = new Set<string>()
  readonly open = new Map<string, Progress>()

  constructor(raw: unknown) {
    if (!raw || typeof raw !== 'object') return
    for (const m of missions) {
      const entry = (raw as Record<string, unknown>)[m.id]
      if (!entry || typeof entry !== 'object') continue
      const { done, index, position } = entry as Record<string, unknown>
      if (done === true) this.finished.add(m.id)
      const p = savedView(position)
      if (p && typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < m.count)
        this.open.set(m.id, { index, position: p })
    }
  }

  save(route: Navigator | undefined, position: SavedView) {
    for (const m of missions) {
      if (route instanceof m.route) {
        this.open.set(m.id, { index: route.index, position })
        return true
      }
    }
    return false
  }

  finish(route: Navigator) {
    for (const m of missions) {
      if (route instanceof m.route && route.index === m.count - 1) {
        this.finished.add(m.id)
        this.open.delete(m.id)
        return true
      }
    }
    return false
  }

  data() {
    return Object.fromEntries(
      missions.map(({ id }) => [id, { done: this.finished.has(id), ...this.open.get(id) }]),
    )
  }
}

export function missionPanel(book: MissionBook) {
  const cards = missions
    .map((m) => {
      const progress = book.open.get(m.id)
      const done = book.finished.has(m.id)
      const current = progress && new m.route(progress.index).mark!.label
      const label = progress ? 'Fortsetzen' : done ? 'Erneut spielen' : 'Starten'
      return `<article data-open="${!!progress}" data-done="${done}">
      <div class="mission-top"><svg viewBox="0 0 32 32" aria-hidden="true">${m.drawing}</svg>
        <span>${m.deck}</span>${done ? '<b>✓ Erledigt</b>' : ''}</div>
      <h3>${m.title}</h3><p>${m.description}</p>
      <div class="mission-progress">${current ?? m.count + ' Stationen'}</div>
      <div class="mission-actions">
        <button data-mission="${m.id}" aria-label="${m.title} · ${label}">${label} →</button>
        ${progress ? `<button data-restart="${m.id}" aria-label="${m.title} · Neu starten">Neu starten</button>` : ''}
      </div></article>`
    })
    .join('')
  return `<small>R.M.S. Titanic</small><h2 id="modalTitle">Missionen</h2>
    <div id="mission-tally">${book.finished.size} von ${missions.length} abgeschlossen · Jede Mission hat ihren eigenen Spielstand.</div>
    <button data-action="pass">Mein Bordpass · ${book.finished.size} / ${missions.length} Stempel →</button>
    <div id="mission-filters" role="group" aria-label="Missionen filtern">
      <button aria-pressed="true" data-filter="all">Alle</button>
      <button aria-pressed="false" data-filter="open">Begonnen</button>
      <button aria-pressed="false" data-filter="todo">Offen</button>
      <button aria-pressed="false" data-filter="done">Erledigt</button>
    </div>
    <div id="missions">${cards}</div><p role="status" id="no-missions" hidden></p>`
}

export function filterMissions(root: HTMLElement, filter: string) {
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-filter]'))
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter))
  let visible = 0
  for (const card of root.querySelectorAll<HTMLElement>('#missions article')) {
    const done = card.dataset.done === 'true'
    card.hidden =
      filter === 'open'
        ? card.dataset.open !== 'true'
        : filter === 'todo'
          ? done
          : filter === 'done'
            ? !done
            : false
    if (!card.hidden) visible++
  }
  const note = root.querySelector<HTMLElement>('#no-missions')!
  note.hidden = visible > 0
  note.textContent = visible
    ? ''
    : filter === 'open'
      ? 'Keine laufenden Missionen.'
      : filter === 'todo'
        ? 'Alle Missionen abgeschlossen.'
        : 'Noch keine Mission abgeschlossen.'
}
