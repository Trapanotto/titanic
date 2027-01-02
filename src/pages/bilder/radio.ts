/** Read three Morse messages by eye or by ear. */
import { plain, sheet } from '../ui.ts'
import { beats, codes, messages, printed, spoken } from './morse.ts'

let run: (() => void) | undefined
export function open(done: () => void) { (run ??= setup(done))() }
function setup(done: () => void) {
  const s = sheet('Funkdienst', `
<div><output id="tape"></output><p class="note" id="radioStatus" role="status"></p>
<div class="acts"><button class="b" id="ear">Nur hören</button><button class="b" id="quiet">Stumm</button><button class="b" id="repeat">Anhören</button><button class="b main" id="radioNext"></button></div></div>
<div class="keys" id="radioKeys" style="margin-top:12px"></div>`, true)
  const tape = s.get<HTMLElement>('tape'), status = s.get('radioStatus'), keys = s.get<HTMLElement>('radioKeys'), ear = s.get('ear'), quiet = s.get('quiet'), repeat = s.get('repeat'), next = s.get('radioNext')
  let listening = false, muted = false, first = 0, mistaken = false, round = 0, decoded = ''
  let ac: AudioContext | undefined, tone: OscillatorNode | undefined
  const letter = () => messages[round][0][decoded.length]
  function silence() { tone?.disconnect(); tone = undefined }
  function deaf() {
    silence()
    listening = false; muted = true
    show()
    status.textContent = 'Ton nicht verfügbar. Lies die Zeichen auf dem Streifen.'
  }
  function play() {
    silence()
    if (muted) return
    try {
      ac ??= new AudioContext()
      const mine = ac
      void mine.resume().catch(() => { if (ac === mine) deaf() })
      const gain = ac.createGain(), t = ac.currentTime + 0.03, b = beats(codes[letter()])
      gain.gain.value = 0; gain.connect(ac.destination)
      tone = ac.createOscillator(); tone.frequency.value = 640; tone.connect(gain); tone.start(t)
      for (const [on, off] of b) gain.gain.setValueAtTime(0, t + on).linearRampToValueAtTime(0.065, t + on + 0.01).setValueAtTime(0.065, t + off - 0.01).linearRampToValueAtTime(0, t + off)
      tone.stop(t + b.at(-1)![1] + 0.1)
    } catch { deaf() }
  }
  function show() {
    const [word, result] = messages[round], complete = decoded === word, last = round === messages.length - 1
    s.title(`Funkdienst · ${round + 1} / 3`)
    if (complete && last) done()
    ear.setAttribute('aria-pressed', String(listening)); quiet.setAttribute('aria-pressed', String(muted))
    ear.hidden = quiet.hidden = complete; repeat.hidden = complete || muted
    next.hidden = !complete; next.textContent = last ? 'Noch einmal' : 'Weiter'
    for (const k of keys.querySelectorAll('button')) k.disabled = complete
    if (complete) {
      silence()
      tape.textContent = decoded; tape.removeAttribute('aria-label')
      status.textContent = result + (last ? ` ${first} von 9 Zeichen auf Anhieb erkannt.` : '')
      next.focus()
      return
    }
    const code = codes[letter()]
    tape.textContent = decoded.padEnd(word.length, '_') + '  ' + (listening ? '?' : printed(code))
    tape.setAttribute('aria-label', decoded + ' ' + (listening ? 'Signal anhören' : spoken(code)))
    status.textContent = listening ? 'Welchen Buchstaben hörst du?' : 'Welcher Buchstabe passt zu diesem Zeichen?'
    play()
  }
  for (const [l, code] of Object.entries(codes)) {
    const k = document.createElement('button')
    k.innerHTML = `${l}<span>${printed(code)}</span>`
    k.dataset.letter = l
    k.setAttribute('aria-keyshortcuts', l); k.setAttribute('aria-label', `${l} · ${spoken(code)}`)
    k.onclick = () => {
      if (l !== letter()) { mistaken = true; status.textContent = `${l} passt nicht. Ein Punkt klingt kurz, ein Strich dreimal so lang.`; return }
      if (!mistaken) first++
      mistaken = false
      decoded += l
      show()
    }
    keys.append(k)
  }
  s.dialog.onkeydown = e => {
    const l = e.key.toUpperCase()
    if (!plain(e) || e.repeat || !Object.hasOwn(codes, l)) return
    e.preventDefault()
    keys.querySelector<HTMLButtonElement>(`[data-letter="${l}"]`)?.click()
  }
  ear.onclick = () => { listening = !listening; muted = false; show() }
  quiet.onclick = () => { muted = !muted; listening = false; show() }
  repeat.onclick = play
  next.onclick = () => {
    round = (round + 1) % messages.length
    if (!round) first = 0
    decoded = ''; mistaken = false
    show()
    keys.querySelector('button')!.focus()
  }
  s.dialog.onclose = () => { silence(); void ac?.close().catch(() => {}); ac = undefined }
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence() })
  return () => { s.open(); show() }
}
