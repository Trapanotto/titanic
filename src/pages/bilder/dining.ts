/** Table 7: seat six guests by the clues, once for dinner and once for dessert. */
import { icon, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { clues, conflicts, dessertClues, guests } from './diningPlan.ts'

let run: (() => void) | undefined
export function open(done: () => void) { (run ??= setup(done))() }
function setup(done: () => void) {
  const disk = store('titanic.bilder.')
  const s = sheet('Tisch 7', `
<ol id="clues"></ol>
<div><div id="places" role="group" aria-label="Sechs Plätze"><button></button><button></button><button></button><div>Tisch 7</div><button></button><button></button><button></button></div>
<p class="note" id="tableStatus" role="status"></p>
<div class="acts"><button class="round" id="tableUndo" aria-label="Zurück">${icon.undo}</button><button class="b main" id="tableCheck"></button></div></div>`, true)
  const places = [...s.dialog.querySelectorAll<HTMLButtonElement>('#places button')], status = s.get('tableStatus'), check = s.get('tableCheck'), undo = s.get('tableUndo')
  let dessert = false, plan: string[] = [], selected = -1, swaps = 0, solved = false, history: string[][] = [], list: HTMLLIElement[] = []
  const valid = (v: unknown): v is string[] => Array.isArray(v) && v.length === guests.length && guests.every(n => v.includes(n))
  function hints() {
    s.title(dessert ? 'Tisch 7 · Dessert' : 'Tisch 7 · Abendessen')
    list = (dessert ? dessertClues : clues).map(text => { const li = document.createElement('li'); li.textContent = text; return li })
    s.get('clues').replaceChildren(...list)
  }
  function draw(changed = true) {
    if (changed) { disk.write('tisch7', { dessert, plan, swaps, history, solved }); for (const li of list) li.classList.remove('miss') }
    places.forEach((b, i) => {
      b.textContent = plan[i]
      b.setAttribute('aria-pressed', String(selected === i))
      b.setAttribute('aria-label', `${plan[i]} · ${i < 3 ? 'oben' : 'unten'} ${['links', 'Mitte', 'rechts'][i % 3]}`)
      b.disabled = solved
    })
    if (solved && dessert) done()
    check.textContent = solved ? (dessert ? 'Noch einmal' : 'Zum Dessert') : 'Prüfen'
    undo.disabled = solved || !history.length
    status.textContent = solved ? `Alle sitzen richtig. ${swaps} Mal getauscht.` : selected < 0 ? 'Tippe zwei Namen an, um ihre Plätze zu tauschen.' : plan[selected] + ' tauscht mit wem?'
  }
  function reset() {
    hints()
    plan = [...guests]
    for (let i = plan.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [plan[i], plan[j]] = [plan[j], plan[i]] }
    if (conflicts(plan, dessert).length < 3) plan = ['Nora', 'Clara', 'Emil', 'Ben', 'Leo', 'Ada']
    history = []; selected = -1; solved = false; swaps = 0
    draw()
  }
  places.forEach((b, i) => (b.onclick = () => {
    const swap = selected !== -1 && selected !== i
    if (swap) {
      if (history.length >= 50) history.shift()
      history.push([...plan]);
      [plan[selected], plan[i]] = [plan[i], plan[selected]]
      swaps++
    }
    selected = selected === -1 ? i : -1
    draw(swap)
  }))
  undo.onclick = () => { const last = history.pop(); if (last) { plan = last; swaps--; selected = -1; draw() } }
  check.onclick = () => {
    if (solved) { dessert = !dessert; return reset() }
    selected = -1
    const miss = conflicts(plan, dessert)
    solved = !miss.length
    draw()
    if (!solved) { list[miss[0]].classList.add('miss'); status.textContent = `Prüfe Hinweis ${miss[0] + 1} noch einmal. ${miss.length} von ${list.length} offen.` }
  }
  const old = disk.read('tisch7', 'titanic.table7.v1') as Record<string, unknown> | null
  if (old && valid(old.plan) && typeof old.dessert === 'boolean' && isInt(old.swaps, 0, 1e6) && Array.isArray(old.history) && old.history.length <= Math.min(50, old.swaps) && old.history.every(valid)) {
    plan = old.plan; swaps = old.swaps; dessert = old.dessert; history = old.history
    solved = old.solved === true && !conflicts(plan, dessert).length
    hints(); draw()
  } else reset()
  return () => s.open()
}
