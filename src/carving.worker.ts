import { carvePanel } from './carving.ts'

self.onmessage = (e: MessageEvent<number>) => {
  const panel = carvePanel(e.data)
  self.postMessage(panel, { transfer: [panel.pixels.buffer] })
}
