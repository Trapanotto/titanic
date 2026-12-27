import { carvePanel } from './carving.ts'

self.onmessage = (e: MessageEvent<{ id: number; input: number }>) => {
  const panel = carvePanel(e.data.input)
  self.postMessage({ id: e.data.id, result: panel }, { transfer: [panel.pixels.buffer] })
}
