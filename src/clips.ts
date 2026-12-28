// Shared by the tour and the independent night scene. Invalidate the previous
// samples even when a browser still has their original filenames cached.
export const clipUrl = (name: string) => './audio/' + name + '.mp3?v=atlantic-1'

export const effects = [
  'wind',
  'engine',
  'splash',
  'dip',
  'wood',
  'door-01',
  'door-02',
  'bell',
  'impact',
  'whistle',
  'paper',
  'valve',
  'china',
  'creak',
  ...[1, 2, 3, 4].flatMap((i) => ['step' + i, 'wave' + i, 'ocean' + i]),
]

export function cue(
  c: BaseAudioContext,
  out: AudioNode,
  buffer: AudioBuffer | undefined,
  at: number,
  level: number,
  rate = 1,
) {
  if (!buffer) return false
  const source = c.createBufferSource()
  const gain = c.createGain()
  source.buffer = buffer
  source.playbackRate.value = rate
  gain.gain.value = level
  source.connect(gain).connect(out)
  source.start(at)
  return true
}
