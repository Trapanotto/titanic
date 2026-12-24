// Long calculations beside the page, so that neither the loading bar nor the
// menu waits for them. Without a worker the caller does the work on the spot.
export type Task = 'ice' | 'strapwork' | 'bearer'
let worker: Worker | undefined
const open = new Map<Task, (result: unknown) => void>()
function close() {
  worker?.terminate()
  worker = undefined
  for (const done of open.values()) done(undefined)
  open.clear()
}
export function aside<R>(task: Task, how?: unknown) {
  return new Promise<R | undefined>((done) => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./aside.worker.ts', import.meta.url), { type: 'module' })
        worker.onerror = close
        worker.onmessage = ({ data }: MessageEvent<{ task: Task; result: unknown }>) => {
          open.get(data.task)?.(data.result)
          open.delete(data.task)
          if (!open.size) close()
        }
      }
      open.set(task, done as (result: unknown) => void)
      worker.postMessage({ task, how })
    } catch {
      open.delete(task)
      done(undefined)
    }
  })
}
