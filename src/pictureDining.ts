import { guests, clues, conflicts } from './diningPlan.ts'

export function pictureDining(open: HTMLElement) {
  const panel = document.querySelector<HTMLDialogElement>('#dining')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const check = panel.querySelector<HTMLButtonElement>('#checkTable')!
  const places = Array.from(panel.querySelectorAll<HTMLButtonElement>('#places button'))
  const status = get('diningStatus')
  const list = clues.map((text) => {
    const line = document.createElement('li')
    line.textContent = text
    get('clues').append(line)
    return line
  })
  let plan: string[] = []
  let selected = -1
  let swaps = 0
  let solved = false
  const history: string[][] = []
  const undo = panel.querySelector<HTMLButtonElement>('#tableUndo')!
  function draw() {
    places.forEach((button, i) => {
      button.textContent = plan[i]
      button.setAttribute('aria-pressed', String(selected === i))
      button.setAttribute(
        'aria-label',
        plan[i] + ' · ' + (i < 3 ? 'oben' : 'unten') + ' ' + ['links', 'Mitte', 'rechts'][i % 3],
      )
      button.disabled = solved
    })
    list.forEach((li) => li.classList.remove('miss'))
    check.textContent = solved ? 'Noch mal' : 'Prüfen'
    undo.disabled = solved || !history.length
    status.textContent = solved
      ? 'Alle sitzen richtig. Platzwechsel insgesamt · ' + swaps
      : selected < 0
        ? 'Tippe zwei Namen an, um ihre Plätze zu tauschen.'
        : plan[selected] + ' tauscht mit wem?'
  }
  function reset() {
    plan = [...guests]
    for (let i = plan.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[plan[i], plan[j]] = [plan[j], plan[i]]
    }
    if (conflicts(plan).length < 3) plan = ['Nora', 'Clara', 'Emil', 'Ben', 'Leo', 'Ada']
    history.length = 0
    selected = -1
    solved = false
    swaps = 0
    draw()
  }
  places.forEach((button, i) => {
    button.onclick = () => {
      if (selected === -1) selected = i
      else {
        if (selected !== i) {
          if (history.length >= 50) history.shift()
          history.push([...plan])
          ;[plan[selected], plan[i]] = [plan[i], plan[selected]]
          swaps++
        }
        selected = -1
      }
      draw()
    }
  })
  undo.onclick = () => {
    const last = history.pop()
    if (!last) return
    plan = last
    swaps--
    selected = -1
    draw()
  }
  check.onclick = () => {
    if (solved) return reset()
    selected = -1
    const missing = conflicts(plan)
    solved = !missing.length
    draw()
    if (!solved) {
      list[missing[0]].classList.add('miss')
      status.textContent =
        'Prüfe Hinweis ' + (missing[0] + 1) + ' noch einmal. ' + missing.length + ' von 5 offen.'
    }
  }
  open.onclick = () => {
    if (!plan.length) reset()
    panel.showModal()
  }
  get('diningClose').onclick = () => panel.close()
}
