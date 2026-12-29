import { pictureMedia } from './pictureMedia.ts'
import { clipUrl } from './clips.ts'

export function pictureEcho(sounds: { place: string; clip: string }[], stopQuiz: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>('#echo')!
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#echo' + id)!
  const play = button('Play')
  const mute = button('Mute')
  const reverse = button('Reverse')
  let backwards = false
  let mistakes = 0
  const status = document.getElementById('echoStatus')!
  const title = document.getElementById('echoTitle')!
  const audio = new Audio()
  audio.preload = 'none'
  const names = ['Holz', 'Porzellan', 'Papier', 'Glocke', 'Welle']
  let sequence: number[] = []
  let phase: 'watch' | 'repeat' | 'paused' | 'next' | 'done' = 'paused'
  let cursor = 0
  let timer = 0
  let light = 0
  let muted = false
  const pads = sounds.map(({ place }, index) => {
    const pad = document.createElement('button')
    pad.textContent = place
    const label = document.createElement('span')
    label.textContent = names[index]
    pad.append(label)
    pad.onclick = () => answer(index)
    document.getElementById('echoPads')!.append(pad)
    return pad
  })
  function clear() {
    clearTimeout(timer)
    clearTimeout(light)
    audio.pause()
    for (const pad of pads) pad.classList.remove('flash')
  }
  function lock(locked: boolean) {
    for (const pad of pads) pad.disabled = locked
  }
  function signal(index: number, duration: number) {
    clear()
    pads[index].classList.add('flash')
    if (!muted) {
      const clip = sounds[index].clip
      audio.src = pictureMedia[clip] ?? clipUrl(clip)
      void audio.play().catch(() => {}) // The lit pad and its caption also show each cue.
    }
    light = window.setTimeout(() => {
      pads[index].classList.remove('flash')
      audio.pause()
    }, duration)
  }
  function extend() {
    const options = pads.map((_, i) => i).filter((i) => i !== sequence.at(-1))
    sequence.push(options[Math.floor(Math.random() * options.length)])
  }
  function show() {
    phase = 'watch'
    reverse.disabled = false
    lock(true)
    play.textContent = 'Wiederholen'
    title.textContent = 'Bordecho · Runde ' + (sequence.length - 1) + ' / 4'
    cursor = 0
    function tick() {
      if (cursor === sequence.length) {
        cursor = 0
        phase = 'repeat'
        status.textContent = backwards
          ? 'Tippe die ' + sequence.length + ' Orte rückwärts an. Beginne mit dem letzten.'
          : 'Tippe die ' + sequence.length + ' Orte in derselben Reihenfolge an.'
        lock(false)
        return
      }
      const index = sequence[cursor++]
      signal(index, 850)
      status.textContent =
        (backwards ? 'Rückwärts merken · ' : '') + cursor + ' / ' + sequence.length + ' · ' + names[index]
      timer = window.setTimeout(tick, 1100)
    }
    tick()
  }
  function answer(index: number) {
    if (phase !== 'repeat') return
    signal(index, 420)
    const expected = sequence[backwards ? sequence.length - 1 - cursor : cursor]
    if (expected !== index) {
      mistakes++
      status.textContent = 'Hier kam ' + names[expected] + '. Versuch es noch einmal.'
      phase = 'paused'
      lock(true)
      play.focus()
      return
    }
    cursor++
    if (cursor < sequence.length) {
      status.textContent = cursor + ' von ' + sequence.length + ' richtig. Was folgt?'
      return
    }
    lock(true)
    reverse.disabled = true
    const won = sequence.length === 5
    phase = won ? 'done' : 'next'
    status.textContent = won
      ? 'Alle vier Folgen geschafft! ' +
        (mistakes === 0
          ? 'Fehlerfrei gespielt.'
          : mistakes === 1
            ? 'Ein Fehlversuch.'
            : mistakes + ' Fehlversuche.')
      : 'Richtig! Jetzt kommt ein Geräusch dazu.'
    play.textContent = won ? 'Neu spielen' : 'Weiter'
    play.focus()
  }
  function start() {
    mistakes = 0
    sequence = []
    extend()
    extend()
    show()
  }
  button('Open').onclick = () => {
    stopQuiz()
    dialog.showModal()
    start()
  }
  play.onclick = () => {
    if (phase === 'done') return start()
    if (phase === 'next') extend()
    show()
  }
  reverse.onclick = () => {
    backwards = !backwards
    reverse.setAttribute('aria-pressed', String(backwards))
    show()
  }
  mute.onclick = () => {
    muted = !muted
    mute.setAttribute('aria-pressed', String(muted))
    mute.textContent = muted ? 'Ton an' : 'Stumm'
    if (muted) audio.pause()
  }
  button('Close').onclick = () => {
    clear()
    dialog.close()
  }
  dialog.onclose = () => {
    if (!dialog.open) clear()
  }
  function pause() {
    if (!dialog.open) return
    clear()
    if (phase === 'watch' || phase === 'repeat') {
      phase = 'paused'
      lock(true)
      status.textContent = 'Pausiert. Wiederhole die Folge, wenn du bereit bist.'
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('pagehide', pause)
}
