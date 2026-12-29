import { presets, remaining, wind, type Dials } from './clockwork.ts'
export function pictureClock(open: HTMLElement, completeWatch: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#clockwork')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const keyButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('#windKeys button'))
  const undo = panel.querySelector<HTMLButtonElement>('#windUndo')!
  const help = panel.querySelector<HTMLButtonElement>('#windHint')!
  const next = get('windNext')
  const status = get('windStatus')
  const dials = ['I', 'II', 'III'].map((label) => {
    const dial = document.createElement('div')
    dial.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(50 50)">
 <circle r="44" fill="#142b38" stroke="#ba915b" stroke-width="5"/>
 <circle r="40" fill="none" stroke="#efd7a2"/>
 <path d="M-5 -39L0 -32L5 -39Z" fill="#89ecd8"/>
 <path d="M-39 0h6M39 0h-6M0 39v-6" stroke="#efd7a2" stroke-width="3"/>
 </g><g class="hand"><g transform="translate(50 50)"><path fill="#f1c37b" d="M0 -31L5 -19H2V9H-2V-19H-5Z"/><circle r="4" fill="#fff0c8"/></g></g>
 </svg><span>${label}</span> · <output></output>`
    get('clockFaces').append(dial)
    return dial
  })
  let level = 0
  let state = presets[0]
  const history: Dials[] = []
  let moves = 0
  const key = 'titanic.clockwork.v1'
  const valid = (v: unknown): v is Dials =>
    Array.isArray(v) && v.length === 3 && v.every((n) => Number.isInteger(n) && n >= 0 && n < 4)
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (
      saved &&
      Number.isInteger(saved.level) &&
      presets[saved.level] &&
      valid(saved.state) &&
      Number.isSafeInteger(saved.moves) &&
      saved.moves >= 0 &&
      Array.isArray(saved.history) &&
      saved.history.length <= Math.min(saved.moves, 50) &&
      saved.history.every(valid)
    ) {
      level = saved.level
      state = saved.state
      moves = saved.moves
      history.push(...saved.history)
    }
  } catch {
    // Begin at the first clock when storage is unavailable.
  }
  let angles = [...state]
  function draw(direction = 0) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ level, state, moves, history }))
    } catch {
      // In-memory undo is still available.
    }
    get('clockFaces').classList.toggle('turning', !!direction)
    if (!direction) angles = [...state]
    const solved = state.every((v) => v === 0)
    if (solved && level === presets.length - 1) completeWatch()
    get('windTitle').textContent = 'Uhrwerk · ' + (level + 1) + ' / ' + presets.length
    dials.forEach((dial, i) => {
      if (((angles[i] % 4) + 4) % 4 !== state[i]) angles[i] += direction
      dial.querySelector<SVGGElement>('.hand')!.style.transform = 'rotate(' + angles[i] * 90 + 'deg)'
      dial.querySelector('output')!.textContent = String(state[i] * 3 || 12)
      dial.classList.toggle('aligned', state[i] === 0)
    })
    keyButtons.forEach((b) => {
      b.disabled = solved
      b.classList.remove('suggest')
    })
    undo.disabled = !history.length
    help.hidden = solved
    next.hidden = !solved
    next.textContent = level === presets.length - 1 ? 'Noch mal' : 'Weiter'
    status.textContent = solved
      ? 'Alle Zeiger auf zwölf! ' + moves + ' Drehungen.'
      : 'Drehungen · ' +
        moves +
        ' · Bestmöglich mit ' +
        remaining(presets[level]).reduce((a, b) => a + b, 0) +
        ' Zügen.'
  }
  keyButtons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (history.length === 50) history.shift()
        history.push(state)
        state = wind(state, i)
        moves++
        draw(1)
        if (!next.hidden) next.focus()
      }),
  )
  undo.onclick = () => {
    const previous = history.pop()
    if (!previous) return
    state = previous
    moves--
    draw(-1)
  }
  help.onclick = () => {
    const counts = remaining(state)
    const key = counts.findIndex((n) => n > 0)
    if (key < 0) return
    keyButtons[key].classList.add('suggest')
    const total = counts.reduce((a, b) => a + b, 0)
    status.textContent =
      'Drehe Schlüssel ' +
      String.fromCharCode(65 + key) +
      ' noch ' +
      counts[key] +
      '-mal. Minimum · ' +
      total +
      (total === 1 ? ' Drehung.' : ' Drehungen.')
  }
  next.onclick = () => {
    level = (level + 1) % presets.length
    state = presets[level]
    history.length = 0
    moves = 0
    draw()
    keyButtons[0].focus()
  }
  panel.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    const index = ['a', 'b', 'c'].indexOf(e.key.toLowerCase())
    if (index !== -1) keyButtons[index].click()
  }
  get('windClose').onclick = () => panel.close()
  open.onclick = () => {
    draw()
    panel.showModal()
  }
}
