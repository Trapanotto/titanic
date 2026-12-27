// Only for continuous ambience with a single writer and no queued ramps.
// An exponential approach continues on the audio thread until its target
// or time constant changes. Repeating it every video frame adds no motion.
const targets = new WeakMap<AudioParam, { value: number; timeConstant: number }>()

export function ambientTarget(param: AudioParam, value: number, now: number, timeConstant: number) {
  const previous = targets.get(param)
  if (previous && previous.value === value && previous.timeConstant === timeConstant) return
  param.setTargetAtTime(value, now, timeConstant)
  if (previous) {
    previous.value = value
    previous.timeConstant = timeConstant
  } else targets.set(param, { value, timeConstant })
}
