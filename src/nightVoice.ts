// Keep guidance on the device, even when the browser also offers cloud voices.
export function nightVoice(setting: HTMLInputElement, hint: HTMLElement) {
  const synth = window.speechSynthesis
  let voice: SpeechSynthesisVoice | undefined
  let current: SpeechSynthesisUtterance | undefined
  let last = ''
  function stop() {
    last = ''
    if (!current) return
    current = undefined
    synth.cancel()
  }
  function refresh() {
    voice = synth?.getVoices().find((v) => v.localService && /^de([-_]|$)/i.test(v.lang))
    setting.disabled = !voice
    hint.textContent = voice
      ? 'Lokale Stimme · ' + voice.name + '. Tippe auf den Lautsprecher oder drücke U für Ziel und Richtung.'
      : 'Keine lokale deutsche Stimme verfügbar.'
    if (!voice) stop()
  }
  if (synth && window.SpeechSynthesisUtterance) {
    refresh()
    synth.addEventListener('voiceschanged', refresh)
  } else {
    setting.parentElement!.hidden = hint.hidden = true
    setting.disabled = true
  }
  function announce(text: string, repeat = false, detail = '') {
    if (!voice || !setting.checked || !text || (!repeat && text === last)) return
    stop()
    last = text
    const line = new SpeechSynthesisUtterance((text + detail).replaceAll(' · ', '. '))
    line.voice = voice
    line.lang = voice.lang
    current = line
    line.onend = line.onerror = () => {
      if (current === line) current = undefined
    }
    synth.speak(line)
  }
  return { stop, announce }
}
