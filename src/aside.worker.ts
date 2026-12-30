import { shapeIce, shapeShore } from './iceShape.ts'
import { strapwork } from './relief.ts'
import { bearer, type Tones } from './bearer.ts'
import { rippleField } from './rippleField.ts'
import type { Task } from './aside.ts'

self.onmessage = ({ data }: MessageEvent<{ id: number; input: { task: Task; how: unknown } }>) => {
  const {
    id,
    input: { task, how },
  } = data
  const result =
    task === 'ice'
      ? { ...shapeIce(), shore: shapeShore() }
      : task === 'bearer'
        ? bearer(how as Tones)
        : task === 'ripples'
          ? { data: rippleField() }
          : strapwork()
  const lists = (Array.isArray(result) ? result : [result]).flatMap((part) => Object.values(part))
  self.postMessage({ id, result }, { transfer: lists.map((list) => list.buffer as ArrayBuffer) })
}
