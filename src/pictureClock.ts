import { presets, remaining, wind, type Dials } from './clockwork.ts'
export function pictureClock(open: HTMLElement) {
  const panel = document.querySelector<HTMLDialogElement>('#clockwork')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const keyButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('#windKeys button'))
  const undo = panel.querySelector<HTMLButtonElement>('#windUndo')!
  const help = panel.querySelector<HTMLButtonElement>('#windHint')!
  const next = get('windNext')
  const status = get('windStatus')
  const dials = ['I', 'II', 'III'].map((label) => {
    const dial = document.createElement('div')
    dial.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true">
 <circle r="44" fill="#142b38" stroke="#ba915b" stroke-width="5"/>
 <circle r="40" fill="none" stroke="#efd7a2"/>
 <path d="M-5 -39L0 -32L5 -39Z" fill="#89ecd8"/>
 <path d="M-39 0h6M39 0h-6M0 39v-6" stroke="#efd7a2" stroke-width="3"/>
 <g><path fill="#f1c37b" d="M0 -31L5 -19H2V9H-2V-19H-5Z"/><circle r="4" fill="#fff0c8"/></g>
 </svg><span>${label}</span> · <output></output>`
    get('clockFaces').append(dial)
    return dial
  })
  let level = 0
  let state = presets[0]
  const history: Dials[] = []
  let moves = 0
  function draw() {
    const solved = state.every((v) => v === 0)
    get('windTitle').textContent = 'Uhrwerk · ' + (level + 1) + ' / ' + presets.length
    dials.forEach((dial, i) => {
      dial.querySelector('g')!.setAttribute('transform', 'rotate(' + state[i] * 90 + ')')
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
      : 'Drehungen · ' + moves + ' · Jeder Schlüssel dreht seine Zeiger um eine Vierteldrehung nach rechts.'
  }
  keyButtons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (history.length === 50) history.shift()
        history.push(state)
        state = wind(state, i)
        moves++
        draw()
      }),
  )
  undo.onclick = () => {
    const previous = history.pop()
    if (!previous) return
    state = previous
    moves--
    draw()
  }
  help.onclick = () => {
    const counts = remaining(state)
    const key = counts.findIndex((n) => n > 0)
    if (key < 0) return
    keyButtons[key].classList.add('suggest')
    status.textContent =
      'Drehe Schlüssel ' +
      String.fromCharCode(65 + key) +
      ' noch ' +
      counts[key] +
      '-mal. Insgesamt fehlen mindestens ' +
      counts.reduce((a, b) => a + b, 0) +
      ' Drehungen.'
  }
  next.onclick = () => {
    level = (level + 1) % presets.length
    state = presets[level]
    history.length = 0
    moves = 0
    draw()
    keyButtons[0].focus()
  }
  get('windClose').onclick = () => panel.close()
  open.onclick = () => {
    draw()
    panel.showModal()
  }
}
