import { decks } from './catalog.ts'
import { code } from './manifest.ts'
import { Navigator } from './navigator.ts'
import { readLocal, saveLocal } from './preferences.ts'
import { destinationId, restorePlan, type Destination } from './directory.ts'

export class CustomTour extends Navigator {
  readonly stops: readonly Destination[]
  readonly index: number
  readonly label: string

  constructor(plan: readonly Destination[], index = 0) {
    const { goal, point, name } = plan[index]
    super(goal, point)
    this.stops = index === 0 ? plan.slice() : plan
    this.index = index
    this.label = index + 1 + '/' + plan.length + ' · ' + (goal.number && !point ? code(goal) : name)
  }

  following() {
    if (this.index + 1 < this.stops.length) return new CustomTour(this.stops, this.index + 1)
  }
}

// Carry only catalogue IDs. Neither the sender's entry point nor their
// current progress, Telegram, or other URL parameters belong in the link.
export function tourLink(base: string, stops: readonly Destination[]) {
  const url = new URL(base)
  url.search = url.hash = ''
  for (const stop of stops) url.searchParams.append('rundgang', destinationId(stop))
  return url.href
}

async function copyTour(button: HTMLButtonElement) {
  const link = tourLink(location.href, draft)
  try {
    await navigator.clipboard.writeText(link)
    button.textContent = 'Link kopiert'
  } catch {
    // Insecure origins and denied clipboard permission still allow manual copy.
    if (!button.isConnected) return
    const input = document.createElement('input')
    input.readOnly = true
    input.value = link
    input.setAttribute('aria-label', 'Link zum Rundgang manuell kopieren')
    button.replaceWith(input)
    input.focus()
    input.select()
    input.onclick = () => input.select()
  }
}

// The draft survives closing the map. Starting a walk takes a snapshot so
// editing the next walk never changes the current bearing.
const draft = restorePlan(readLocal('draft'))
function saveDraft() {
  saveLocal('draft', draft.map(destinationId))
}

export function mountPlanner(panel: HTMLElement, start: (route: CustomTour) => void) {
  const draw = () => {
    panel.hidden = !draft.length
    panel.innerHTML = draft.length
      ? `<div><strong aria-live="polite">Mein Rundgang · ${draft.length}</strong>
      <button class="inline" data-copy-tour>Link kopieren</button>
      <button class="inline" data-start>Rundgang starten</button></div>
      <ol>${draft
        .map(
          ({ goal, name }, i) => `<li><span>${i + 1}. ${name} · ${decks[goal.deck]}</span>
      <button data-up="${i}" aria-label="${name} nach oben" ${i ? '' : 'disabled'}>↑</button>
      <button data-down="${i}" aria-label="${name} nach unten" ${i + 1 === draft.length ? 'disabled' : ''}>↓</button>
      <button data-remove="${i}" aria-label="${name} entfernen">×</button></li>`,
        )
        .join('')}</ol>`
      : ''
  }
  panel.onclick = (e) => {
    const button = (e.target as Element).closest('button')
    if (!button) return
    if (button.hasAttribute('data-copy-tour')) return void copyTour(button)
    const { start: launch, up, down, remove } = button.dataset
    if (launch !== undefined) return start(new CustomTour(draft))
    const from = Number(up ?? down ?? remove)
    const to = up !== undefined ? from - 1 : from + 1
    if (remove !== undefined) draft.splice(from, 1)
    else [draft[from], draft[to]] = [draft[to], draft[from]]
    saveDraft()
    draw()
    const index = remove === undefined ? to : Math.min(from, draft.length - 1)
    const row = panel.querySelectorAll('li')[index]
    const action = remove !== undefined ? 'remove' : up !== undefined ? 'up' : 'down'
    const next =
      row?.querySelector<HTMLButtonElement>('[data-' + action + ']:enabled') ??
      row?.querySelector<HTMLButtonElement>('button:enabled')
    ;(next ?? document.getElementById('finder'))?.focus()
  }
  draw()
  return (stop: Destination) => {
    draft.push(stop)
    saveDraft()
    draw()
    const list = panel.querySelector('ol')!
    list.scrollTop = list.scrollHeight
  }
}
