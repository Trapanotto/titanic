import { shapeIce, shapeShore } from './iceShape.ts'
import { strapwork } from './relief.ts'
import { bearer, type Tones } from './bearer.ts'
import type { Task } from './aside.ts'

self.onmessage = ({ data: { task, how } }: MessageEvent<{ task: Task; how: unknown }>) => {
  const result =
    task === 'ice'
      ? { ...shapeIce(), shore: shapeShore() }
      : task === 'bearer'
        ? bearer(how as Tones)
        : strapwork()
  const lists = (Array.isArray(result) ? result : [result]).flatMap((part) => Object.values(part))
  self.postMessage({ task, result }, { transfer: lists.map((list) => list.buffer as ArrayBuffer) })
}
