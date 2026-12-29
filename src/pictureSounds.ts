import { pictureEcho } from './pictureEcho.ts'
import { pictureMedia } from './pictureMedia.ts'
import { clipUrl } from './clips.ts'

const sounds = [
  [
    'Freitreppe',
    'wood',
    'Holz knarrt unter deinen Füßen.',
    'Das Holz der großen Treppe knarrt bei jedem Schritt.',
  ],
  ['Speisesaal', 'china', 'Porzellan klirrt.', 'Im Speisesaal deckt die Mannschaft die Tische.'],
  [
    'Funkraum',
    'paper',
    'Ein Blatt Papier raschelt.',
    'Im Funkraum wartet ein Telegramm auf seinen Empfänger.',
  ],
  ['Brücke', 'bell', 'Eine Glocke schlägt.', 'Auf der Brücke ertönt ein Signal.'],
  ['Reling', 'wave1', 'Eine Welle rauscht vorbei.', 'An der Reling hörst du die Wellen am Schiff.'],
] as const

// One clip at a time, requested only during a tap. Keep the same media
// element across rounds so mobile browsers retain playback permission.
export function pictureSounds(open: HTMLButtonElement) {
  const dialog = document.querySelector('dialog')!
  const replay = dialog.querySelector<HTMLButtonElement>('#listen')!
  const caption = dialog.querySelector<HTMLButtonElement>('#caption')!
  const advance = dialog.querySelector<HTMLButtonElement>('#advance')!
  const practice = dialog.querySelector<HTMLButtonElement>('#practice')!
  const status = dialog.querySelector<HTMLElement>('#soundStatus')!
  const title = dialog.querySelector<HTMLElement>('h2')!
  const choices = dialog.querySelector<HTMLElement>('#answers')!
  const audio = new Audio()
  audio.preload = 'none'
  let round = 0
  let score = 0
  let generation = 0
  let waiting = 0
  let order: number[] = []
  let answered = false
  let missed: number[] = []
  let training = false

  function stop() {
    clearTimeout(waiting)
    ++generation
    audio.pause()
    audio.currentTime = 0
  }
  pictureEcho(
    sounds.map(([place, clip]) => ({ place, clip })),
    stop,
  )
  function play() {
    stop()
    const request = generation
    const [, name, description] = sounds[order[round]]
    const url = pictureMedia[name] ?? clipUrl(name)
    if (audio.getAttribute('src') !== url || audio.error) audio.src = url
    status.textContent = 'Wo an Bord bist du?'
    const fallback = () => {
      if (generation !== request || !dialog.open) return
      stop()
      status.textContent = 'Ton nicht verfügbar. ' + description
    }
    // A stalled mobile request may never reject. Don't let it start playing
    // unexpectedly after the player has moved on to the text clue.
    waiting = window.setTimeout(fallback, 5000)
    void audio.play().then(() => {
      if (generation === request) clearTimeout(waiting)
    }, fallback)
  }
  function shuffled() {
    const list = sounds.map((_, i) => i)
    for (let i = list.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  function ask() {
    answered = false
    replay.disabled = caption.disabled = false
    title.textContent = (training ? 'Übung' : 'Hörquiz') + ' · ' + (round + 1) + ' / ' + order.length
    choices.replaceChildren()
    advance.hidden = false
    advance.disabled = true
    advance.textContent = round === order.length - 1 ? 'Ergebnis' : 'Nächster Ton'
    const correct = order[round]
    const options = new Set([
      correct,
      ...shuffled()
        .filter((i) => i !== correct)
        .slice(0, 2),
    ])
    for (const i of shuffled().filter((i) => options.has(i))) {
      const option = document.createElement('button')
      option.textContent = sounds[i][0]
      option.onclick = () => {
        if (answered) return
        answered = true
        replay.disabled = caption.disabled = true
        stop()
        if (i === correct) score++
        else missed.push(correct)
        status.textContent =
          (i === correct ? 'Richtig! ' : 'Gesucht war „' + sounds[correct][0] + '“. ') + sounds[correct][3]
        for (const button of choices.querySelectorAll('button')) {
          button.disabled = true
          if (button.textContent === sounds[correct][0]) button.classList.add('correct')
        }
        advance.disabled = false
        advance.focus({ preventScroll: true })
      }
      choices.append(option)
    }
    play()
  }
  function start(retry = false) {
    round = score = 0
    training = retry
    order = shuffled().filter((index) => !retry || missed.includes(index))
    missed = []
    practice.hidden = true
    replay.hidden = caption.hidden = false
    ask()
    replay.focus({ preventScroll: true })
  }
  practice.onclick = () => {
    if (missed.length) start(true)
  }
  open.onclick = () => {
    dialog.showModal()
    start()
  }
  replay.onclick = () => {
    if (!answered) play()
  }
  caption.onclick = () => {
    if (!answered) {
      stop()
      status.textContent = sounds[order[round]][2]
    }
  }
  advance.onclick = () => {
    if (round === order.length) return start()
    if (++round < order.length) {
      ask()
      replay.focus({ preventScroll: true })
    } else {
      title.textContent = training ? 'Deine Übung' : 'Dein Gehör für das Schiff'
      status.textContent = score + ' von ' + order.length + ' richtig zugeordnet.'
      if (missed.length) {
        practice.textContent = missed.length === 1 ? 'Einen Ton üben' : missed.length + ' Töne üben'
        practice.hidden = false
      }
      choices.replaceChildren()
      replay.hidden = caption.hidden = true
      advance.textContent = training ? 'Alle fünf' : 'Noch einmal'
    }
  }
  dialog.onclose = () => {
    if (!dialog.open) stop()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  window.addEventListener('pagehide', stop)
}
