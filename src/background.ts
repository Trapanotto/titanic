// A stalled worker must not hold the loading screen indefinitely. Each caller
// has a synchronous fallback and uses it when no result is available.
export function background(create: () => Worker) {
  let worker: Worker | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let serial = 0
  const pending = new Map<number, (value: unknown) => void>()

  function close() {
    clearTimeout(timer)
    worker?.terminate()
    worker = undefined
    for (const resolve of pending.values()) resolve(undefined)
    pending.clear()
  }

  function arm() {
    clearTimeout(timer)
    timer = setTimeout(close, 20000)
  }

  function start() {
    const current = create()
    current.onerror = current.onmessageerror = () => {
      if (worker === current) close()
    }
    current.onmessage = ({ data }: MessageEvent<{ id: number; result: unknown }>) => {
      if (worker !== current) return
      const resolve = pending.get(data?.id)
      if (!resolve) return
      pending.delete(data.id)
      resolve(data.result)
      // Jobs on one worker run in sequence. Give the next job its own window.
      if (pending.size) arm()
      else close()
    }
    return current
  }

  return function run<R>(input: unknown) {
    return new Promise<R | undefined>((resolve) => {
      const id = ++serial
      try {
        worker ??= start()
        pending.set(id, resolve as (value: unknown) => void)
        if (pending.size === 1) arm()
        worker.postMessage({ id, input })
      } catch {
        // Failure to clone one input does not invalidate other jobs.
        pending.delete(id)
        resolve(undefined)
        if (!pending.size) close()
      }
    })
  }
}
