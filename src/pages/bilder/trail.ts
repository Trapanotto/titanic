/** Clara's trail: an invented story through the five rooms. */
import { button, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { stops } from './stops.ts'

const pages = [
  { stop: 0, note: 'Unter der großen Uhr liegt ein roter Bleistift. Auf einem Zettel steht „Für Clara, die heute früh die gefalteten Servietten gezeichnet hat.“ Wo hat sie wohl gefrühstückt?', choices: [2, 1, 4], hint: 'Folge dem Klirren der Teller.' },
  { stop: 1, note: 'Ein Steward legt dir eine Skizze auf den Tisch. Ein Rad mit vielen Speichen, dahinter das offene Meer. „Clara wollte wissen, wer den Kurs bestimmt.“ Wo wird das Schiff gesteuert?', choices: [3, 0, 2], hint: 'Suche das Steuerrad.' },
  { stop: 3, note: 'Ein Offizier reicht dir ein Blatt. Auf der Rückseite stehen drei Buchstaben, M G Y. „Das Zeichen für unser Schiff“, sagt er. „Nebenan schicken sie es über den Atlantik.“ Wo hörst du die kurzen und langen Töne?', choices: [1, 4, 2], hint: 'Ein Telegraphist arbeitet dort.' },
  { stop: 2, note: 'Zwischen zwei Telegrammen steckt eine Zeichnung mit einer weißen Bootswand. Darunter steht „Hier zieht der Wind immer an den Seiten meines Buchs.“ Wo zeichnet Clara jetzt?', choices: [0, 4, 1], hint: 'Suche draußen auf dem Bootsdeck.' },
  { stop: 4, note: 'Clara sitzt an der Reling. Sie drückt ein offenes Skizzenbuch mit dem Ellbogen fest. „Mein roter Stift! Jetzt fehlt nur noch eins.“ Mit einem einzigen Strich zeichnet sie deinen Schal in den Wind.', choices: [], hint: '' },
]
let run: (() => void) | undefined
export function open(visit: (i: number) => void) { (run ??= setup(visit))() }
function setup(visit: (i: number) => void) {
  const disk = store('titanic.bilder.')
  const s = sheet('Claras Spur', `<p class="dim small">Claras Spur · eine erfundene Geschichte</p><p id="trailNote" style="margin:10px 0"></p>
<p class="note gold" id="trailStatus" role="status" style="min-height:1.5em"></p><div class="rows" id="choices"></div>
<div class="acts" style="margin-top:12px"><button class="b" id="aloud" hidden>Vorlesen</button></div>`)
  const note = s.get('trailNote'), status = s.get('trailStatus'), choices = s.get<HTMLElement>('choices'), aloud = s.get('aloud')
  const old = disk.read('spur', 'titanic.pictureTrail.v1')
  let step = isInt(old, 0, pages.length - 1) ? old : 0

  // Only voices that live on the device: nothing is sent away.
  const synth = window.speechSynthesis
  let voice: SpeechSynthesisVoice | undefined, active: SpeechSynthesisUtterance | undefined
  function stop() { if (active) { active = undefined; aloud.textContent = 'Vorlesen'; synth.cancel() } }
  function voices() {
    try { voice = synth.getVoices().find(v => v.localService && /^de([-_]|$)/i.test(v.lang)) } catch { voice = undefined }
    aloud.hidden = !voice
    if (!voice) stop()
  }
  if (synth && window.SpeechSynthesisUtterance) { voices(); synth.addEventListener?.('voiceschanged', voices) }
  aloud.onclick = () => {
    if (active) return stop()
    if (!voice) return
    const line = new SpeechSynthesisUtterance(stops[pages[step].stop].title + '. ' + pages[step].note)
    line.voice = voice; line.lang = voice.lang
    active = line
    aloud.textContent = 'Stopp'
    const end = (text = '') => { if (active === line) { active = undefined; aloud.textContent = 'Vorlesen'; if (text) status.textContent = text } }
    line.onend = () => end()
    line.onerror = () => end('Vorlesen ist gerade nicht verfügbar.')
    try { synth.speak(line) } catch { end('Vorlesen ist gerade nicht verfügbar.') }
  }
  s.dialog.onclose = stop
  addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })

  function show() {
    stop()
    disk.write('spur', step)
    const page = pages[step]
    visit(page.stop)
    s.title(`${step + 1} / ${pages.length} · ${stops[page.stop].title}`)
    note.textContent = page.note
    status.textContent = ''
    const to = (n: number) => { step = n; show(); s.dialog.scrollTop = 0; s.focus() }
    if (page.choices.length) {
      choices.replaceChildren(...page.choices.map(i => {
        const b = button(stops[i].title, () => {
          if (i === pages[step + 1].stop) return to(step + 1)
          status.textContent = page.hint
          b.disabled = true
        })
        return b
      }))
      return
    }
    status.textContent = 'Du hast Clara gefunden und ihr den Stift zurückgebracht.'
    choices.replaceChildren(
      button('Postkarte zeichnen', () => { stop(); import('./sketch.ts').then(m => m.open()).catch(() => { status.textContent = 'Laden fehlgeschlagen. Bitte noch einmal tippen.' }) }, 'b main'),
      button('Von vorn beginnen', () => to(0)),
    )
  }
  return () => { show(); s.open() }
}
