/** Remember a growing sequence of sounds, forwards or backwards. */
import { sheet } from '../ui.ts'
import { clip, hush } from '../clips.ts'
import { noises } from './noises.ts'

let run: (() => void) | undefined
export function open() { (run ??= setup())() }
function setup() {
  const s = sheet('Bordecho', `<div class="pads" id="pads">${noises.map(n => `<button>${n.place}<span>${n.name}</span></button>`).join('')}</div>
<p class="note" id="echoStatus" role="status"></p>
<div class="acts"><button class="b" id="reverse" aria-pressed="false">Rückwärts</button><button class="b" id="mute" aria-pressed="false">Stumm</button><button class="b main" id="echoPlay"></button></div>`)
  const pads = [...s.dialog.querySelectorAll<HTMLButtonElement>('#pads button')], status = s.get('echoStatus'), play = s.get('echoPlay'), reverse = s.get('reverse'), mute = s.get('mute')
  let sequence: number[] = [], phase: 'watch' | 'repeat' | 'paused' | 'next' | 'done' = 'paused'
  let cursor = 0, timer = 0, light = 0, muted = false, backwards = false, mistakes = 0
  function clear() { clearTimeout(timer); clearTimeout(light); hush(); for (const p of pads) p.classList.remove('flash') }
  const lock = (v: boolean) => { for (const p of pads) p.disabled = v }
  /** The lit pad and its caption show every sound, too. */
  function signal(i: number, ms: number) {
    clear()
    pads[i].classList.add('flash')
    if (!muted) clip(noises[i].clip)
    light = window.setTimeout(() => { pads[i].classList.remove('flash'); hush() }, ms)
  }
  function extend() { const o = pads.map((_, i) => i).filter(i => i !== sequence.at(-1)); sequence.push(o[Math.floor(Math.random() * o.length)]) }
  function show() {
    phase = 'watch'; cursor = 0
    reverse.disabled = false
    lock(true)
    play.textContent = 'Wiederholen'
    s.title(`Bordecho · ${sequence.length - 1} / 4`)
    const tick = () => {
      if (cursor === sequence.length) {
        cursor = 0; phase = 'repeat'
        status.textContent = backwards ? `Tippe die ${sequence.length} Orte rückwärts an. Beginne mit dem letzten.` : `Tippe die ${sequence.length} Orte in derselben Reihenfolge an.`
        return lock(false)
      }
      const i = sequence[cursor++]
      signal(i, 850)
      status.textContent = `${backwards ? 'Rückwärts merken · ' : ''}${cursor} / ${sequence.length} · ${noises[i].name}`
      timer = window.setTimeout(tick, 1100)
    }
    tick()
  }
  function answer(i: number) {
    if (phase !== 'repeat') return
    signal(i, 420)
    const want = sequence[backwards ? sequence.length - 1 - cursor : cursor]
    if (want !== i) {
      mistakes++; phase = 'paused'
      status.textContent = `Hier kam ${noises[want].name}. Versuch es noch einmal.`
      lock(true)
      return play.focus()
    }
    if (++cursor < sequence.length) { status.textContent = `${cursor} von ${sequence.length} richtig. Was folgt?`; return }
    lock(true)
    reverse.disabled = true
    const won = sequence.length === 5
    phase = won ? 'done' : 'next'
    status.textContent = won ? 'Alle vier Folgen geschafft! ' + (mistakes === 0 ? 'Fehlerfrei gespielt.' : mistakes === 1 ? 'Ein Fehlversuch.' : mistakes + ' Fehlversuche.') : 'Richtig! Jetzt kommt ein Geräusch dazu.'
    play.textContent = won ? 'Neu spielen' : 'Weiter'
    play.focus()
  }
  pads.forEach((p, i) => (p.onclick = () => answer(i)))
  function start() { mistakes = 0; sequence = []; extend(); extend(); show() }
  play.onclick = () => { if (phase === 'done') return start(); if (phase === 'next') extend(); show() }
  reverse.onclick = () => { backwards = !backwards; reverse.setAttribute('aria-pressed', String(backwards)); show() }
  mute.onclick = () => { muted = !muted; mute.setAttribute('aria-pressed', String(muted)); if (muted) hush() }
  function pause() {
    if (!s.dialog.open) return
    clear()
    if (phase === 'watch' || phase === 'repeat') { phase = 'paused'; lock(true); status.textContent = 'Pausiert. Wiederhole die Folge, wenn du bereit bist.' }
  }
  s.dialog.onclose = clear
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  addEventListener('pagehide', pause)
  return () => { s.open(); start() }
}
