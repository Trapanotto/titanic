// A ship's bell: hum, prime, tierce, quint and nominal, each dying away at its
// own pace.
const partials = [
  [0.5, 0.1, 2.6],
  [1, 0.17, 2.1],
  [1.19, 0.1, 1.6],
  [1.51, 0.06, 1.2],
  [2.01, 0.1, 1],
  [2.74, 0.05, 0.6],
  [4.1, 0.03, 0.3],
]
export function strike(c: BaseAudioContext, to: AudioNode, at: number, force: number, hz = 742, ring = 1) {
  for (const [ratio, gain, length] of partials) {
    const osc = c.createOscillator(),
      v = c.createGain(),
      end = at + length * ring
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz * ratio, at)
    osc.frequency.exponentialRampToValueAtTime(hz * ratio * 0.997, end)
    v.gain.setValueAtTime(0.0001, at)
    v.gain.linearRampToValueAtTime(force * gain, at + 0.003)
    v.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(v).connect(to)
    osc.start(at)
    osc.stop(end)
  }
}
