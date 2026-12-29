const codes: Record<string, string> = {
  C: '-.-.',
  D: '-..',
  E: '.',
  G: '--.',
  I: '..',
  M: '--',
  Q: '--.-',
  S: '...',
  Y: '-.--',
}
const messages = [
  ['EIS', 'Eis voraus! Gib die Warnung an die Brücke weiter.'],
  ['MGY', 'Du erkennst das Rufzeichen der Titanic.'],
  ['CQD', 'Das ist ein Notruf. Halte die Frequenz frei.'],
]
const printed = (code: string) => code.replaceAll('.', '•').replaceAll('-', '━')

const spoken = (code: string) => [...code].map((m) => (m === '.' ? 'kurz' : 'lang')).join(' ')

export function pictureRadio(open: HTMLElement, completeWatch: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#radio')!
  const keys = panel.querySelector<HTMLElement>('#radioKeys')!
  const tape = panel.querySelector<HTMLElement>('#tape')!
  const status = panel.querySelector<HTMLElement>('#radioStatus')!
  const repeat = panel.querySelector<HTMLButtonElement>('#repeatSignal')!
  const next = panel.querySelector<HTMLButtonElement>('#nextSignal')!
  const ear = panel.querySelector<HTMLButtonElement>('#ear')!
  const quiet = panel.querySelector<HTMLButtonElement>('#quiet')!
  let listening = false
  let muted = false
  let firstTry = 0
  let mistaken = false
  let round = 0
  let decoded = ''
  let audio: AudioContext | undefined
  let tone: OscillatorNode | undefined

  function silence() {
    tone?.disconnect()
    tone = undefined
  }
  function play() {
    silence()
    if (muted) return
    try {
      audio ??= new AudioContext()
      const context = audio
      void context.resume().catch(() => {
        if (audio === context) fallback()
      })
      const gain = audio.createGain()
      gain.connect(audio.destination)
      tone = audio.createOscillator()
      tone.frequency.value = 640
      tone.connect(gain)
      let start = audio.currentTime + 0.03
      gain.gain.value = 0
      tone.start(start)
      for (const mark of codes[messages[round][0][decoded.length]]) {
        const end = start + (mark === '.' ? 0.14 : 0.42)
        gain.gain
          .setValueAtTime(0, start)
          .linearRampToValueAtTime(0.065, start + 0.01)
          .setValueAtTime(0.065, end - 0.01)
          .linearRampToValueAtTime(0, end)
        start = end + 0.14
      }
      tone.stop(start)
    } catch {
      fallback()
    }
  }
  function fallback() {
    silence()
    listening = false
    muted = true
    show()
    status.textContent = 'Ton nicht verfügbar. Lies die Zeichen auf dem Streifen.'
  }
  function show() {
    const [word, result] = messages[round]
    const complete = decoded === word
    panel.querySelector('h2')!.textContent = 'Funkdienst · ' + (round + 1) + ' / 3'
    if (complete && round === messages.length - 1) completeWatch()
    ear.setAttribute('aria-pressed', String(listening))
    quiet.setAttribute('aria-pressed', String(muted))
    ear.disabled = complete
    quiet.disabled = complete
    repeat.hidden = complete || muted
    next.hidden = !complete
    next.textContent = round === messages.length - 1 ? 'Noch mal' : 'Weiter'
    for (const key of keys.querySelectorAll('button')) key.disabled = complete
    if (complete) {
      silence()
      tape.textContent = decoded
      tape.removeAttribute('aria-label')
      status.textContent =
        result + (round === messages.length - 1 ? ' ' + firstTry + ' von 9 Zeichen auf Anhieb erkannt.' : '')
      next.focus()
      return
    }
    const code = codes[word[decoded.length]]
    tape.textContent = decoded.padEnd(word.length, '_') + '  ' + (listening ? '?' : printed(code))
    tape.setAttribute('aria-label', decoded + ' ' + (listening ? 'Signal anhören' : spoken(code)))
    status.textContent = listening
      ? 'Welchen Buchstaben hörst du? „Nur hören“ blendet die Zeichen wieder ein.'
      : 'Welcher Buchstabe passt zum Signal? Vergleiche Punkte und Striche.'
    play()
  }
  for (const letter of Object.keys(codes)) {
    const key = document.createElement('button')
    key.setAttribute('aria-keyshortcuts', letter)
    key.textContent = letter + ' ' + printed(codes[letter])
    key.setAttribute('aria-label', letter + ' · ' + spoken(codes[letter]))
    key.onclick = () => {
      if (letter !== messages[round][0][decoded.length]) {
        mistaken = true
        status.textContent = letter + ' passt nicht. Ein Punkt klingt kurz, ein Strich dreimal so lang.'
        return
      }
      if (!mistaken) firstTry++
      mistaken = false
      decoded += letter
      show()
    }
    keys.append(key)
  }
  panel.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing) return
    const letter = event.key.toUpperCase()
    if (!Object.hasOwn(codes, letter)) return
    event.preventDefault()
    keys.querySelector<HTMLButtonElement>(`[aria-keyshortcuts="${letter}"]`)?.click()
  }
  ear.onclick = () => {
    listening = !listening
    muted = false
    show()
  }
  quiet.onclick = () => {
    muted = !muted
    listening = false
    show()
  }
  repeat.onclick = play
  next.onclick = () => {
    round = (round + 1) % messages.length
    if (!round) firstTry = 0
    decoded = ''
    show()
    keys.querySelector('button')!.focus()
  }
  open.onclick = () => {
    panel.showModal()
    show()
  }
  panel.onclose = () => {
    if (panel.open) return
    silence()
    void audio?.close().catch(() => {})
    audio = undefined
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence()
  })
}
