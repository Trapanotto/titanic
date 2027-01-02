/** Listening quiz: which room does the sound belong to? Every sound can be read as well. */
import { button, sheet } from '../ui.ts'
import { clip, hush } from '../clips.ts'
import { noises } from './noises.ts'

let run: (() => void) | undefined
export function open() { (run ??= setup())() }
function setup() {
  const s = sheet('Hörquiz', `<p class="note" id="soundStatus" role="status"></p><div class="rows" id="answers"></div>
<div class="acts" style="margin-top:14px"><button class="b" id="listen">Wiederholen</button><button class="b" id="read">Ton lesen</button><button class="b" id="practice"></button><button class="b main" id="advance"></button></div>`)
  const status = s.get('soundStatus'), answers = s.get<HTMLElement>('answers'), listen = s.get('listen'), read = s.get('read'), practice = s.get('practice'), advance = s.get('advance')
  let round = 0, score = 0, order: number[] = [], answered = false, missed: number[] = [], training = false
  const shuffled = () => {
    const l = noises.map((_, i) => i)
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] }
    return l
  }
  function play() {
    const n = noises[order[round]]
    status.textContent = 'Wo an Bord bist du?'
    clip(n.clip, () => { if (s.dialog.open && !answered) status.textContent = 'Ton nicht verfügbar. ' + n.text })
  }
  function ask() {
    answered = false
    listen.hidden = read.hidden = false; advance.hidden = practice.hidden = true
    s.title(`${training ? 'Übung' : 'Hörquiz'} · ${round + 1} / ${order.length}`)
    const right = order[round], options = new Set([right, ...shuffled().filter(i => i !== right).slice(0, 2)])
    answers.replaceChildren(...shuffled().filter(i => options.has(i)).map(i => button(noises[i].place, () => {
      if (answered) return
      answered = true
      hush()
      if (i === right) score++; else missed.push(right)
      status.textContent = (i === right ? 'Richtig! ' : `Gesucht war „${noises[right].place}“. `) + noises[right].story
      for (const b of answers.querySelectorAll('button')) { b.disabled = true; if (b.textContent === noises[right].place) { b.textContent += ' ✓'; b.style.opacity = '1' } }
      listen.hidden = read.hidden = true
      advance.hidden = false; advance.textContent = round === order.length - 1 ? 'Ergebnis' : 'Nächster Ton'
      advance.focus({ preventScroll: true })
    })))
    play()
  }
  function start(retry = false) {
    round = score = 0; training = retry
    order = shuffled().filter(i => !retry || missed.includes(i))
    missed = []
    ask()
    s.focus()
  }
  practice.onclick = () => { if (missed.length) start(true) }
  listen.onclick = play
  read.onclick = () => { hush(); status.textContent = noises[order[round]].text }
  advance.onclick = () => {
    if (round === order.length) return start()
    if (++round < order.length) { ask(); return s.focus() }
    s.title(training ? 'Deine Übung' : 'Dein Gehör für das Schiff')
    status.textContent = `${score} von ${order.length} richtig zugeordnet.`
    practice.hidden = !missed.length
    practice.textContent = missed.length === 1 ? 'Einen Ton üben' : missed.length + ' Töne üben'
    answers.replaceChildren()
    advance.textContent = training ? 'Alle fünf' : 'Noch einmal'
  }
  s.dialog.onclose = hush
  return () => { s.open(); start() }
}
