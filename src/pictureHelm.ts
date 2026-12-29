const orders = [
  [45, 'Nordost · 045°. Richte die rote Spitze auf die grüne Marke.'],
  [350, 'Drehe auf 350°. Der kürzere Weg führt über Nord.'],
  [20, 'Vom letzten Kurs 30° nach Steuerbord (rechts).'],
  [315, 'Vom letzten Kurs 65° nach Backbord (links).'],
] as const
const degrees = (value: number) => String(value).padStart(3, '0') + '°'

export function pictureHelm(open: HTMLElement) {
  const panel = document.querySelector<HTMLDialogElement>('#helm')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const rose = panel.querySelector<SVGSVGElement>('#rose')!
  const confirm = get('helmConfirm')
  const feedback = get('helmFeedback')
  const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-turn]')
  let heading = 0,
    round = 0,
    firstTry = 0,
    missed = false
  get('ticks').innerHTML = Array.from(
    { length: 72 },
    (_, i) => `<path transform="rotate(${5 * i})" d="M0 -94V-${i % 9 === 0 ? 81 : i % 3 === 0 ? 85 : 90}"/>`,
  ).join('')
  function draw() {
    const complete = round === orders.length
    get('helmTitle').textContent = complete
      ? 'Wache beendet'
      : 'Ruderwache · ' + (round + 1) + ' / ' + orders.length
    rose.classList.toggle('finished', complete)
    get('previousHeading').setAttribute('visibility', round >= 2 && !complete ? 'visible' : 'hidden')
    if (round >= 2) get('previousHeading').setAttribute('transform', 'rotate(' + orders[round - 1][0] + ')')
    showHeading()
    get('bearing').setAttribute('visibility', round < 2 ? 'visible' : 'hidden')
    if (round < 2) get('bearing').setAttribute('transform', 'rotate(' + orders[round][0] + ')')
    get('helmOrder').textContent = complete ? 'Alle vier Kurse erreicht.' : orders[round][1]
    for (const button of buttons) button.disabled = complete
    confirm.textContent = complete ? 'Noch mal' : 'Bestätigen'
    guidance()
  }
  function showHeading() {
    get('heading').textContent = degrees(heading)
    get('needle').setAttribute('transform', 'rotate(' + heading + ')')
  }
  function guidance() {
    feedback.textContent =
      round === orders.length
        ? firstTry + ' von 4 Kursen auf Anhieb richtig.'
        : round < 2
          ? 'Tippe oder ziehe am Kompassrand. Mit ±5° stellst du den Kurs fein ein.'
          : 'Goldpunkt · letzter Kurs ' + degrees(orders[round - 1][0])
  }
  function turn(delta: number) {
    if (round >= orders.length) return
    heading = (heading + delta + 360) % 360
    showHeading()
    guidance()
  }
  let pointer: number | undefined
  function aim(event: PointerEvent) {
    if (event.pointerId !== pointer || round === orders.length) return
    const rect = rose.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    if (Math.hypot(x, y) < rect.width * 0.12) return
    const value = (Math.round((Math.atan2(x, -y) * 36) / Math.PI) * 5 + 360) % 360
    if (value === heading) return
    heading = value
    showHeading()
  }
  rose.onpointerdown = (event) => {
    if (pointer !== undefined || event.button !== 0 || round === orders.length) return
    pointer = event.pointerId
    rose.setPointerCapture(pointer)
    guidance()
    aim(event)
  }
  rose.onpointermove = aim
  rose.onpointerup = (event) => {
    aim(event)
    if (pointer === event.pointerId) pointer = undefined
  }
  rose.onpointercancel = rose.onlostpointercapture = (event) => {
    if (pointer === event.pointerId) pointer = undefined
  }
  panel.onclose = () => {
    pointer = undefined
  }
  for (const button of buttons) button.onclick = () => turn(Number(button.dataset.turn))
  confirm.onclick = () => {
    if (round === orders.length) {
      heading = round = firstTry = 0
    } else {
      const difference = ((orders[round][0] - heading + 540) % 360) - 180
      if (difference) {
        missed = true
        feedback.textContent =
          'Noch ' +
          Math.abs(difference) +
          '° nach ' +
          (difference < 0 ? 'Backbord (links).' : 'Steuerbord (rechts).')
        return
      }
      if (!missed) firstTry++
      round++
    }
    missed = false
    draw()
  }
  panel.onkeydown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    turn((event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 45 : 5))
  }
  open.onclick = () => {
    draw()
    panel.showModal()
  }
  get('helmClose').onclick = () => panel.close()
}
