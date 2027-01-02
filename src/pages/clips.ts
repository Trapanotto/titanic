/**
 * Short sounds of the ship, one at a time, made by the synthesiser of the 3D ship (src/play/synth-job.ts).
 * It is loaded with the first tap. Whatever goes wrong, only `silent` is called: every sound is also written out.
 */
let ac: AudioContext | undefined, now: AudioBufferSourceNode | undefined, gain: GainNode | undefined, turn = 0
const made = new Map<string, AudioBuffer>()
export function hush() {
  turn++
  if (now && gain && ac) { gain.gain.setTargetAtTime(0, ac.currentTime, 0.03); now.stop(ac.currentTime + 0.2) }
  now = undefined
}
async function buffer(name: string, to: AudioContext) {
  let b = made.get(name)
  if (!b) {
    const { ch, rate } = (await import('../play/synth-job.ts')).job(name, true)
    b = to.createBuffer(ch.length, ch[0].length, rate)
    ch.forEach((c, i) => b!.copyToChannel(c, i))
    made.set(name, b)
  }
  return b
}
export function clip(name: string, silent?: () => void) {
  hush()
  const mine = turn
  const fail = () => { if (mine === turn) { hush(); silent?.() } }
  try {
    // Created and woken inside the tap, as phones demand.
    const to = (ac ??= new AudioContext()), awake = to.state === 'running' ? null : to.resume()
    const late = setTimeout(fail, 5000)
    Promise.all([buffer(name, to), awake]).then(([b]) => {
      clearTimeout(late)
      if (mine !== turn) return
      gain = to.createGain(); gain.gain.value = 0.8; gain.connect(to.destination)
      now = to.createBufferSource(); now.buffer = b; now.connect(gain); now.start()
    }).catch(e => { console.warn(e); clearTimeout(late); fail() })
  } catch { fail() }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hush() })
addEventListener('pagehide', hush)
