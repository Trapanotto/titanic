// Run against a fresh npm run build, with no other GPU benchmarks running.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('qa-runs', { recursive: true })
const server = await preview({
  preview: { port: 5194, host: '127.0.0.1', strictPort: true },
})
let b
try {
  b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
  })
  const errors = []
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  p.setDefaultTimeout(95000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.times = []
    const changes = () => {
      const val = [
        document.querySelector('#busy')?.textContent.trim().replace(/\s+/g, ' ').slice(-48),
        !!document.querySelector('#home.sailing'),
        document.querySelector('#hud')?.hidden,
      ]
      if (JSON.stringify(val) !== JSON.stringify(times.at(-1)?.[1]))
        times.push([Math.round(performance.now()), val])
    }
    new MutationObserver(changes).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden', 'class'],
    })
    document.addEventListener('click', () => (window.clickAt = performance.now()), true)
  })
  await p.goto('http://127.0.0.1:5194/?ziel=rauchzimmer-der-ingenieure', {
    waitUntil: 'domcontentloaded',
  })
  await p.waitForSelector('#home.sailing')
  console.log(
    await p.evaluate(() => {
      const r = performance.getEntriesByType('resource')
      return {
        ready: performance.now(),
        steps: times.slice(-10).map(([ms, [label]]) => [ms, label].join(' ')),
        encoded: r.reduce((s, v) => s + v.encodedBodySize, 0),
        files: r.length,
      }
    }),
  )
  await p.waitForTimeout(1600)
  await p.click('#home [data-action=tour]')
  await p.waitForSelector('#minimap:visible')
  console.log(
    await p.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(r))
      const t = await frame()
      const stamps = [t]
      while (stamps.at(-1) - t < 4000) stamps.push(await frame())
      const dt = stamps
        .slice(1)
        .map((t, i) => t - stamps[i])
        .sort((a, b) => a - b)
      const g = document.querySelector('#world').getContext('webgl2')
      return {
        gpu: g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        width: g.drawingBufferWidth,
        entry: t - window.clickAt,
        frames: dt.length,
        fps: (dt.length * 1000) / (stamps.at(-1) - t),
        p50: dt[Math.floor(dt.length * 0.5)],
        p95: dt[Math.floor(dt.length * 0.95)],
        max: dt.at(-1),
        guide: document.querySelector('#range').textContent,
      }
    }),
  )
  await p.screenshot({ path: 'qa-runs/boot-prod.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await b?.close()
  await server.close()
}
