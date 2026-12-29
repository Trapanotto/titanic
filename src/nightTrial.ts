import { Night } from './night.ts'
import { nightLevels, soundCaption } from './nightAudio.ts'
import { clipUrl } from './clips.ts'
import { guideCue, type NightStereo } from './nightStereo.ts'

const places = [
  { text: 'Maschinen und gedämpftes Meer', action: 'Papier', clip: 'paper', gain: 0.45 },
  { text: 'Wind und Wellen an Deck', action: 'Glocke', clip: 'bell', gain: 0.48 },
  { text: 'Wasser an der Bordwand', action: 'Ruder', clip: 'dip', gain: 0.55 },
]

// Reuse the four game loops, but never change the active voyage or its clock.
export function soundTrial(
  spatial: NightStereo,
  loops: HTMLAudioElement[],
  prepare: () => void,
  mix: { ambience: number; effects: number },
) {
  const input = (id: string) => document.getElementById(id) as HTMLInputElement
  const sound = input('sound'),
    stereo = input('stereo')
  const panel = document.querySelector<HTMLDetailsElement>('#nightMix')!
  const place = document.querySelector<HTMLSelectElement>('#trialPlace')!
  const play = document.querySelector<HTMLButtonElement>('#trialPlay')!
  const effect = document.querySelector<HTMLButtonElement>('#trialEffect')!
  const hint = document.getElementById('trialHint')!
  const stage = document.getElementById('trialStage')!
  const compass = document.getElementById('trialCompass')!
  const elapsed = document.querySelector<HTMLProgressElement>('#trialTime')!
  const turn = input('trialTurn')
  const heading = document.getElementById('trialHeading')!
  const guide = input('audioGuide')
  const direction = document.getElementById('trialGuide')!
  const yaw = () => (-turn.valueAsNumber * Math.PI) / 180
  function showDirection() {
    compass.hidden = !stereo.checked || stereo.hidden
    const angle = turn.valueAsNumber
    const label =
      angle === 0
        ? 'Voraus'
        : Math.abs(angle) === 180
          ? 'Achteraus'
          : Math.abs(angle) + '° ' + (angle < 0 ? 'links' : 'rechts')
    heading.textContent = label
    turn.setAttribute('aria-valuetext', label)
    direction.hidden = !guide.checked
    direction.textContent = 'Übungsziel am Bug · ' + guideCue(yaw(), 5).text
  }
  turn.oninput = showDirection
  const clips = new Map<string, HTMLAudioElement>()
  let sample: Night | undefined
  let start = 0,
    timer = 0
  function stop() {
    if (!sample) return
    sample = undefined
    clearInterval(timer)
    stage.hidden = true
    for (const audio of [...loops, ...clips.values()]) audio.pause()
    spatial.pause()
    play.textContent = 'Anhören'
    play.setAttribute('aria-pressed', 'false')
    effect.disabled = true
    hint.textContent = ''
  }
  function refresh() {
    if (!sample) return
    const seconds = (performance.now() - start) / 1000
    if (seconds >= 15) return stop()
    elapsed.value = seconds
    const levels = nightLevels(sample, seconds)
    loops.forEach((audio, i) => (audio.volume = levels[i] * mix.ambience * 0.42))
    const current = places[place.selectedIndex]
    const clip = clips.get(current.clip)
    if (clip) clip.volume = current.gain * mix.effects
    spatial.update(sample, yaw())
    spatial.guide(guide.checked ? guideCue(yaw(), 5) : undefined, mix.effects)
  }
  function begin() {
    stop()
    if (!sound.checked) {
      hint.textContent = 'Aktiviere zuerst „Ton“.'
      return
    }
    const scene = place.selectedIndex
    const session = (sample = new Night(160))
    if (scene > 0) {
      session.player = { x: 0, z: -16 }
      if (scene === 2) session.aboard = 0
      session.advanceTo(scene === 2 ? 69 : 58)
    }
    stage.hidden = false
    showDirection()
    spatial.start(stereo.checked)
    prepare()
    start = performance.now()
    refresh()
    for (const audio of loops) {
      void audio.play().catch(() => {
        if (sample !== session) return
        stop()
        hint.textContent = 'Hörprobe konnte nicht gestartet werden.'
      })
    }
    timer = window.setInterval(refresh, 80)
    play.textContent = 'Stopp'
    play.setAttribute('aria-pressed', 'true')
    effect.disabled = false
    hint.textContent = places[scene].text
  }
  play.onclick = () => (sample ? stop() : begin())
  effect.onclick = () => {
    if (!sample) return
    const session = sample
    const current = places[place.selectedIndex]
    let audio = clips.get(current.clip)
    if (!audio) {
      audio = new Audio(clipUrl(current.clip))
      clips.set(current.clip, audio)
    }
    spatial.attach(audio, current.clip, sample, yaw())
    audio.volume = current.gain * mix.effects
    audio.currentTime = 0
    hint.textContent = soundCaption(current.clip, sample)
    void audio.play().catch(() => {
      if (session === sample) hint.textContent = 'Geräusch nicht verfügbar.'
    })
  }
  place.onchange = () => {
    effect.textContent = places[place.selectedIndex].action
    if (sample) begin()
    else hint.textContent = ''
  }
  sound.addEventListener('change', () => {
    stop()
    hint.textContent = ''
  })
  for (const box of [stereo, guide])
    box.addEventListener('change', () => {
      if (!sample) return
      showDirection()
      spatial.start(stereo.checked)
      prepare()
      refresh()
    })
  panel.addEventListener('toggle', () => {
    if (!panel.open) stop()
  })
  window.addEventListener('pagehide', stop)
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  return stop
}
