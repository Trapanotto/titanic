import { job } from './synth-job.ts'
const port = self as unknown as { onmessage: (e: MessageEvent<{ name: string; light: boolean }>) => void; postMessage(m: unknown, t?: Transferable[]): void }
port.onmessage = e => {
  const { name, light } = e.data, t = performance.now()
  try { const m = job(name, light); port.postMessage({ name, ...m, ms: performance.now() - t }, m.ch.map(c => c.buffer)) } catch (err) { port.postMessage({ name, error: String(err) }) }
}
