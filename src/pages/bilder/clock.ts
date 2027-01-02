/** Clockwork: three keys turn two or three hands each, all have to point to twelve. */
import { calm, count, icon, plain, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { presets, remaining, wind, type Dials } from './clockwork.ts'

let run: (() => void) | undefined
export function open(done: () => void) { (run ??= setup(done))() }
function setup(done: () => void) {
  const disk = store('titanic.bilder.')
  const s = sheet('Uhrwerk', `
<div><div id="faces" class="vis">${['I', 'II', 'III'].map(n => `<div><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="rgba(255,255,255,.05)" stroke="rgba(246,240,228,.35)" stroke-width="2"/><path d="M50 8v8M92 50h-6M50 92v-6M8 50h6" stroke="#f6f0e4" stroke-width="2.5" stroke-linecap="round"/><g class="hand"><path d="M50 56V20" stroke="#f3cf8a" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="5" fill="#f3cf8a"/></g></svg>${n} · <output></output></div>`).join('')}</div></div>
<div><p class="note" id="windStatus" role="status"></p>
<div class="keys" id="windKeys"><button>A<span>I + II</span></button><button>B<span>II + III</span></button><button>C<span>I + II + III</span></button></div>
<div class="acts" style="margin-top:12px"><button class="round" id="windUndo" aria-label="Zurück">${icon.undo}</button><button class="b" id="windHint">Tipp</button><button class="b main" id="windNext"></button></div></div>`, true)
  const keys = [...s.dialog.querySelectorAll<HTMLButtonElement>('#windKeys button')], faces = s.get<HTMLElement>('faces'), dials = [...faces.children] as HTMLElement[]
  const undo = s.get('windUndo'), hint = s.get('windHint'), next = s.get('windNext'), status = s.get('windStatus')
  let level = 0, state = presets[0], moves = 0, history: Dials[] = []
  const valid = (v: unknown): v is Dials => Array.isArray(v) && v.length === 3 && v.every(n => isInt(n, 0, 3))
  const old = disk.read('uhrwerk', 'titanic.clockwork.v1') as Record<string, unknown> | null
  if (old && isInt(old.level, 0, presets.length - 1) && valid(old.state) && isInt(old.moves, 0, 1e6) && Array.isArray(old.history) && old.history.length <= Math.min(old.moves, 50) && old.history.every(valid)) {
    level = old.level; state = old.state; moves = old.moves; history = old.history
  }
  let angles = [...state]
  const sum = (d: Dials) => d[0] + d[1] + d[2]
  function draw(turn = 0) {
    disk.write('uhrwerk', { level, state, moves, history })
    faces.classList.toggle('turning', !!turn && !calm())
    if (!turn) angles = [...state]
    const solved = sum(state) === 0, last = level === presets.length - 1
    if (solved && last) done()
    s.title(`Uhrwerk · ${level + 1} / ${presets.length}`)
    dials.forEach((dial, i) => {
      if (((angles[i] % 4) + 4) % 4 !== state[i]) angles[i] += turn
      dial.querySelector<SVGGElement>('.hand')!.style.transform = `rotate(${angles[i] * 90}deg)`
      dial.querySelector('output')!.textContent = String(state[i] * 3 || 12)
      dial.classList.toggle('ok', state[i] === 0)
    })
    for (const k of keys) { k.disabled = solved; k.classList.remove('suggest') }
    undo.disabled = !history.length
    hint.hidden = solved; next.hidden = !solved
    next.textContent = last ? 'Noch einmal' : 'Weiter'
    status.textContent = solved ? `Alle Zeiger auf zwölf! ${count(moves, 'Drehung', 'Drehungen')}.`
      : moves ? `${count(moves, 'Drehung', 'Drehungen')} · bestmöglich ${sum(remaining(presets[level]))}`
        : 'Stelle alle Zeiger auf zwölf. Jeder Schlüssel dreht seine Zeiger um 90° nach rechts.'
  }
  keys.forEach((k, i) => (k.onclick = () => {
    if (history.length === 50) history.shift()
    history.push(state); state = wind(state, i); moves++
    draw(1)
    if (!next.hidden) next.focus()
  }))
  undo.onclick = () => { const was = history.pop(); if (was) { state = was; moves--; draw(-1) } }
  hint.onclick = () => {
    const left = remaining(state), k = left.findIndex(n => n > 0)
    if (k < 0) return
    keys[k].classList.add('suggest')
    status.textContent = `Drehe Schlüssel ${'ABC'[k]} noch ${left[k]}-mal. Insgesamt fehlen ${count(sum(left), 'Drehung', 'Drehungen')}.`
  }
  next.onclick = () => { level = (level + 1) % presets.length; state = presets[level]; history = []; moves = 0; draw(); keys[0].focus() }
  s.dialog.onkeydown = e => { const i = ['a', 'b', 'c'].indexOf(e.key.toLowerCase()); if (i >= 0 && plain(e) && !e.repeat) keys[i].click() }
  return () => { draw(); s.open() }
}
