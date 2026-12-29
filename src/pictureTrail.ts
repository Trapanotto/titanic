import { openSketch } from './pictureSketch'

// A fictional trail through the five existing pictures. Only a correct choice
// changes the picture, so reading a hint never costs another image download.
const pages = [
  {
    stop: 0,
    note: 'Unter der großen Uhr liegt ein roter Bleistift. Auf einem Zettel steht „Für Clara, die heute früh die gefalteten Servietten gezeichnet hat.“ Wo hat sie wohl gefrühstückt?',
    choices: [2, 1, 4],
    hint: 'Folge dem Klirren der Teller.',
  },
  {
    stop: 1,
    note: 'Ein Steward legt dir eine Skizze auf den Tisch. Ein Rad mit acht Speichen, dahinter das offene Meer. „Clara wollte wissen, wer den Kurs bestimmt.“ Wo wird das Schiff gesteuert?',
    choices: [3, 0, 2],
    hint: 'Suche das Steuerrad.',
  },
  {
    stop: 3,
    note: 'Ein Offizier reicht dir ein Blatt. Auf der Rückseite stehen drei Buchstaben, M G Y. „Das Zeichen für unser Schiff“, sagt er. „Nebenan schicken sie es über den Atlantik.“ Wo hörst du die kurzen und langen Töne?',
    choices: [1, 4, 2],
    hint: 'Ein Telegraphist arbeitet dort.',
  },
  {
    stop: 2,
    note: 'Zwischen zwei Telegrammen steckt eine Zeichnung mit einer weißen Bootswand. Darunter steht „Hier zieht der Wind immer an den Seiten meines Buchs.“ Wo zeichnet Clara jetzt?',
    choices: [0, 4, 1],
    hint: 'Suche draußen auf dem Bootsdeck.',
  },
  {
    stop: 4,
    note: 'Clara sitzt an der Reling. Sie drückt ein offenes Skizzenbuch mit dem Ellbogen fest. „Mein roter Stift! Jetzt fehlt nur noch eins.“ Mit einem einzigen Strich zeichnet sie deinen Schal in den Wind.',
    choices: [],
    hint: '',
  },
]

export function pictureTrail(visit: (i: number) => void, titles: string[]) {
  const panel = document.querySelector<HTMLDialogElement>('#trail')!
  const title = document.getElementById('trailTitle')!
  const note = document.getElementById('trailNote')!
  const choices = document.getElementById('trailChoices')!
  const feedback = document.getElementById('trailFeedback')!
  const open = document.getElementById('trailOpen')!
  const key = 'titanic.pictureTrail.v1'
  let step = 0
  try {
    const saved = Number(sessionStorage.getItem(key))
    if (Number.isInteger(saved) && pages[saved]) step = saved
  } catch {
    // Keep the story playable without storage.
  }
  const listen = document.getElementById('trailListen')!
  const synth = window.speechSynthesis
  let voice: SpeechSynthesisVoice | undefined
  let active: SpeechSynthesisUtterance | undefined
  function stop() {
    if (!active) return
    active = undefined
    listen.textContent = 'Vorlesen'
    synth.cancel()
  }
  function refreshVoice() {
    try {
      voice = synth.getVoices().find((v) => v.localService && /^de([-_]|$)/i.test(v.lang))
    } catch {
      voice = undefined
    }
    listen.hidden = !voice
    if (!voice) stop()
  }
  if (synth && window.SpeechSynthesisUtterance) {
    refreshVoice()
    synth.addEventListener('voiceschanged', refreshVoice)
  }
  listen.onclick = () => {
    if (active) return stop()
    if (!voice) return
    const line = new SpeechSynthesisUtterance(titles[pages[step].stop] + '. ' + pages[step].note)
    line.voice = voice
    line.lang = voice.lang
    active = line
    listen.textContent = 'Stopp'
    const finish = () => {
      if (active !== line) return
      active = undefined
      listen.textContent = 'Vorlesen'
    }
    line.onend = finish
    const unavailable = () => {
      if (active !== line) return
      finish()
      feedback.textContent = 'Vorlesen ist gerade nicht verfügbar. Du kannst direkt weiterlesen.'
    }
    line.onerror = unavailable
    try {
      synth.speak(line)
    } catch {
      unavailable()
    }
  }
  panel.onclose = stop
  window.addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  function label() {
    open.textContent =
      step === 0
        ? 'Claras Spur'
        : step === pages.length - 1
          ? 'Claras Spur ✓'
          : 'Claras Spur · ' + (step + 1) + '/5'
  }
  label()
  function show() {
    stop()
    label()
    try {
      sessionStorage.setItem(key, String(step))
    } catch {
      // Keep the current chapter in memory.
    }
    const page = pages[step]
    visit(page.stop)
    title.textContent = step + 1 + ' / ' + pages.length + ' · ' + titles[page.stop]
    note.textContent = page.note
    feedback.textContent = ''
    choices.replaceChildren()
    for (const stop of page.choices) {
      const answer = document.createElement('button')
      answer.textContent = titles[stop]
      answer.onclick = () => {
        if (stop !== pages[step + 1].stop) {
          feedback.textContent = page.hint
          answer.disabled = true
          return
        }
        step++
        show()
        title.focus()
      }
      choices.append(answer)
    }
    if (!page.choices.length) {
      feedback.textContent = 'Du hast Clara gefunden und ihr den Stift zurückgebracht.'
      const again = document.createElement('button')
      again.textContent = 'Von vorn beginnen'
      again.onclick = () => {
        step = 0
        show()
        title.focus()
      }
      const draw = document.createElement('button')
      draw.textContent = 'Postkarte zeichnen'
      draw.onclick = () => {
        stop()
        openSketch()
      }
      choices.append(draw, again)
    }
  }
  open.onclick = () => {
    show()
    panel.showModal()
    title.focus()
  }
  document.getElementById('trailClose')!.onclick = () => panel.close()
}
