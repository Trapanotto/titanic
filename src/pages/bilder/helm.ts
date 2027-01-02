/** Four courses to steer: two shown on the compass, two relative to the last one. */
import { plain, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { degrees, offCourse, orders } from './courses.ts'

let run: (() => void) | undefined
export function open(done: () => void) { (run ??= setup(done))() }
function setup(done: () => void) {
  const disk = store('titanic.bilder.')
  const ticks = Array.from({ length: 72 }, (_, i) => `<path transform="rotate(${5 * i})" d="M0-96V-${i % 9 === 0 ? 84 : i % 3 === 0 ? 88 : 92}"/>`).join('')
  const s = sheet('Ruderwache', `
<svg id="rose" class="vis" viewBox="-110 -110 220 220" aria-hidden="true"><circle r="104" fill="rgba(255,255,255,.05)" stroke="rgba(246,240,228,.35)" stroke-width="2"/><g stroke="#f6f0e4" stroke-opacity=".6" stroke-width="1.5">${ticks}</g><path id="mark" d="M-8-109H8L0-95Z" fill="#8fd6e8"/><g id="before"><path d="M0-76V-12" stroke="#f3cf8a" stroke-width="2" stroke-dasharray="4 5"/><circle cy="-80" r="5" fill="#f3cf8a"/></g><g font-size="15" text-anchor="middle" fill="#f6f0e4" font-family="system-ui"><text y="-64">N</text><text x="70" y="5">O</text><text y="75">S</text><text x="-70" y="5">W</text></g><g id="needle"><path d="M0-84L9 0H-9Z" fill="#e2604a"/><path d="M0 46L9 0H-9Z" fill="#f6f0e4"/><circle r="5" fill="#0c141f"/></g></svg>
<div><p class="note"><output id="heading" class="gold" style="font-weight:600;font-size:20px;margin-right:6px"></output><span id="order" aria-live="polite"></span></p>
<div class="seg"><button data-turn="-45" aria-label="45 Grad nach links">−45°</button><button data-turn="-5" aria-label="5 Grad nach links">−5°</button><button data-turn="5" aria-label="5 Grad nach rechts">+5°</button><button data-turn="45" aria-label="45 Grad nach rechts">+45°</button></div>
<p class="note dim small" id="helmStatus" role="status"></p>
<div class="acts"><button class="b main" id="helmOk"></button></div></div>`, true)
  const rose = s.dialog.querySelector<SVGSVGElement>('#rose')!, part = (id: string) => s.dialog.querySelector<SVGElement>('#' + id)!
  const turns = s.dialog.querySelectorAll<HTMLButtonElement>('[data-turn]'), ok = s.get('helmOk'), status = s.get('helmStatus')
  let heading = 0, round = 0, first = 0, missed = false, pointer = -1
  const old = disk.read('ruder', 'titanic.helm.v1') as Record<string, unknown> | null
  if (old && isInt(old.round, 0, orders.length) && isInt(old.firstTry, 0, old.round) && isInt(old.heading, 0, 359) && old.heading % 5 === 0) {
    heading = old.heading; round = old.round; first = old.firstTry; missed = old.missed === true
  }
  const keep = () => disk.write('ruder', { heading, round, firstTry: first, missed })
  const over = () => round === orders.length
  function needle() { s.get('heading').textContent = degrees(heading); part('needle').setAttribute('transform', `rotate(${heading})`) }
  function advise() {
    status.textContent = over() ? `${first} von 4 Kursen auf Anhieb richtig.` : round < 2 ? 'Tippe oder ziehe am Kompassrand.' : 'Goldpunkt: letzter Kurs ' + degrees(orders[round - 1].course)
  }
  function draw() {
    if (over()) done()
    s.title(over() ? 'Wache beendet' : `Ruderwache · ${round + 1} / ${orders.length}`)
    const before = round >= 2 && !over()
    part('before').setAttribute('visibility', before ? 'visible' : 'hidden')
    if (before) part('before').setAttribute('transform', `rotate(${orders[round - 1].course})`)
    part('mark').setAttribute('visibility', round < 2 ? 'visible' : 'hidden')
    if (round < 2) part('mark').setAttribute('transform', `rotate(${orders[round].course})`)
    s.get('order').textContent = over() ? 'Alle vier Kurse erreicht.' : orders[round].text
    for (const b of turns) b.disabled = over()
    ok.textContent = over() ? 'Noch einmal' : 'Kurs bestätigen'
    needle(); advise()
  }
  function turn(by: number) { if (over()) return; heading = (heading + by + 360) % 360; needle(); advise(); keep() }
  function aim(e: PointerEvent) {
    if (e.pointerId !== pointer || over()) return
    const r = rose.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2
    if (Math.hypot(x, y) < r.width * 0.12) return
    heading = (Math.round((Math.atan2(x, -y) * 36) / Math.PI) * 5 + 360) % 360
    needle()
  }
  const drop = (e: PointerEvent) => { if (e.pointerId === pointer) { pointer = -1; keep() } }
  rose.onpointerdown = e => { if (pointer !== -1 || e.button !== 0 || over()) return; pointer = e.pointerId; rose.setPointerCapture(pointer); advise(); aim(e) }
  rose.onpointermove = aim
  rose.onpointerup = e => { aim(e); drop(e) }
  rose.onpointercancel = rose.onlostpointercapture = drop
  s.dialog.onclose = () => { pointer = -1; keep() }
  for (const b of turns) b.onclick = () => turn(Number(b.dataset.turn))
  ok.onclick = () => {
    if (over()) heading = round = first = 0
    else {
      const off = offCourse(round, heading)
      if (off) {
        missed = true; keep()
        status.textContent = `Noch ${Math.abs(off)}° nach ${off < 0 ? 'Backbord (links)' : 'Steuerbord (rechts)'}.`
        return
      }
      if (!missed) first++
      round++
    }
    missed = false
    keep(); draw()
  }
  s.dialog.onkeydown = e => {
    if (!plain(e) || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    turn((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 45 : 5))
  }
  return () => { draw(); s.open() }
}
