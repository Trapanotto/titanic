import { background } from './background.ts'

export type Task = 'ice' | 'strapwork' | 'bearer' | 'ripples'
const run = background(() => new Worker(new URL('./aside.worker.ts', import.meta.url), { type: 'module' }))
export function aside<R>(task: Task, how?: unknown) {
  return run<R>({ task, how })
}
