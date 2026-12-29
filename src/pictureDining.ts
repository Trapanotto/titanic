import { guests, clues, dessertClues, conflicts } from './diningPlan.ts'

export function pictureDining(open: HTMLElement, completeWatch: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#dining')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const check = panel.querySelector<HTMLButtonElement>('#checkTable')!
  const places = Array.from(panel.querySelectorAll<HTMLButtonElement>('#places button'))
  const status = get('diningStatus')
  let dessert = false
  let list: HTMLLIElement[] = []
  function setClues() {
    get('diningTitle').textContent = dessert ? 'Tisch 7 · Zum Dessert' : 'Tisch 7 · Die Abendgesellschaft'
    list = (dessert ? dessertClues : clues).map((text) => {
      const line = document.createElement('li')
      line.textContent = text
      return line
    })
    get('clues').replaceChildren(...list)
  }
  let plan: string[] = []
  let selected = -1
  let swaps = 0
  let solved = false
  const history: string[][] = []
  const undo = panel.querySelector<HTMLButtonElement>('#tableUndo')!
  const key = 'titanic.table7.v1'
  function valid(value: unknown): value is string[] {
    return (
      Array.isArray(value) && value.length === guests.length && guests.every((name) => value.includes(name))
    )
  }
  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (
        !valid(saved?.plan) ||
        typeof saved.dessert !== 'boolean' ||
        !Number.isSafeInteger(saved.swaps) ||
        saved.swaps < 0 ||
        !Array.isArray(saved.history) ||
        saved.history.length > Math.min(50, saved.swaps) ||
        !saved.history.every(valid)
      )
        return false
      plan = saved.plan
      swaps = saved.swaps
      dessert = saved.dessert
      history.push(...saved.history)
      solved = saved.solved === true && !conflicts(plan, dessert).length
      setClues()
      draw()
      return true
    } catch {
      return false
    }
  }
  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify({ dessert, plan, swaps, history, solved }))
    } catch {
      // Keep playing in memory when session storage is blocked.
    }
  }
  function draw(changed = true) {
    if (changed) save()
    places.forEach((button, i) => {
      button.textContent = plan[i]
      button.setAttribute('aria-pressed', String(selected === i))
      button.setAttribute(
        'aria-label',
        plan[i] + ' · ' + (i < 3 ? 'oben' : 'unten') + ' ' + ['links', 'Mitte', 'rechts'][i % 3],
      )
      button.disabled = solved
    })
    if (changed) list.forEach((li) => li.classList.remove('miss'))
    if (solved && dessert) completeWatch()
    check.textContent = solved ? (dessert ? 'Noch mal' : 'Dessert') : 'Prüfen'
    undo.disabled = solved || !history.length
    status.textContent = solved
      ? 'Alle sitzen richtig. Platzwechsel insgesamt · ' + swaps
      : selected < 0
        ? 'Tippe zwei Namen an, um ihre Plätze zu tauschen.'
        : plan[selected] + ' tauscht mit wem?'
  }
  function reset() {
    setClues()
    plan = [...guests]
    for (let i = plan.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[plan[i], plan[j]] = [plan[j], plan[i]]
    }
    if (conflicts(plan, dessert).length < 3) plan = ['Nora', 'Clara', 'Emil', 'Ben', 'Leo', 'Ada']
    history.length = 0
    selected = -1
    solved = false
    swaps = 0
    draw()
  }
  places.forEach((button, i) => {
    button.onclick = () => {
      const changed = selected !== -1 && selected !== i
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
      draw(changed)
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
    if (solved) {
      dessert = !dessert
      return reset()
    }
    selected = -1
    const missing = conflicts(plan, dessert)
    solved = !missing.length
    draw()
    if (!solved) {
      list[missing[0]].classList.add('miss')
      status.textContent =
        'Prüfe Hinweis ' +
        (missing[0] + 1) +
        ' noch einmal. ' +
        missing.length +
        ' von ' +
        list.length +
        ' offen.'
    }
  }
  open.onclick = () => {
    if (!plan.length && !restore()) reset()
    panel.showModal()
  }
  get('diningClose').onclick = () => panel.close()
}
