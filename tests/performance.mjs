// Run against npm run dev, in a foreground browser context with no other tests.
// Report frame intervals, including missed presents, without forcing a GPU sync.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const width = Number(process.env.WIDTH || 1920)
const height = Number(process.env.HEIGHT || 1080)
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.setDefaultTimeout(90000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await mkdir('qa-runs', { recursive: true })
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.waitForSelector('#home.sailing')
  await page.click('#home [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  const gpu = await page.evaluate(() => {
    const gl = qa.world.renderer.getContext()
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
  })
  console.log(browser.version(), gpu, width, height)
  const report = []
  const adaptive = !process.argv.includes('--max')
  for (const high of process.argv.includes('--only-high')
    ? [true]
    : process.argv.includes('--low-first')
      ? [false, true]
      : [true, false]) {
    const rows = await page.evaluate(
      async ({ high, adaptive }) => {
        const w = qa.world,
          s = w.state,
          info = w.renderer.info
        const { rooms, deckPortal } = await import('/src/manifest.ts')
        const { gateFrames } = await import('/src/gateways.ts')
        const { insideDoor } = await import('/src/aDoors.ts')
        const smoke = rooms.find((c) => c.kind === 'engineers')
        const gate = rooms.find(
          (c) => deckPortal(c) && c.deck === 0 && c.side === 1 && Math.abs(c.x - smoke.x - smoke.w) < 0.001,
        )
        const exterior = gateFrames(gate).rooms[0]
        const start = insideDoor(exterior, 2.65)
        const rows = []
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
        const old = info.autoReset
        info.autoReset = false
        function quality() {
          s.high = high
          s.adaptive = adaptive
          w.resize()
        }
        async function sample(scene, seconds, walk = false) {
          const ms = [],
            levels = [],
            draws = [],
            triangles = []
          const canvas = w.renderer.domElement
          let last = await frame()
          info.reset()
          if (walk) s.keys.add('KeyW')
          const begin = last,
            programs = new Set(info.programs),
            initial = programs.size
          let motion = 0
          do {
            const now = await frame()
            for (const program of info.programs) programs.add(program)
            ms.push(now - last)
            levels.push(s.loadLevel)
            motion += Math.min(166, now - last)
            last = now
            draws.push(info.render.calls)
            triangles.push(info.render.triangles)
            info.reset()
          } while ((walk ? motion : last - begin) < seconds * 1000 && last - begin < 30000)
          s.keys.clear()
          if (walk && s.id !== 'hall0') throw Error('Did not cross door: ' + s.id)
          const percentile = (values, q) =>
            values.slice().sort((a, b) => a - b)[Math.ceil(values.length * q) - 1]
          const round = (n) => Math.round(n * 10) / 10
          rows.push({
            scene,
            high,
            adaptive: high && adaptive,
            load: [0, 1, 2].map((i) => levels.filter((n) => n === i).length).join('/'),
            resolution: canvas.width + 'x' + canvas.height,
            frames: ms.length,
            fps: round((1000 * ms.length) / (last - begin)),
            p50: round(percentile(ms, 0.5)),
            p95: round(percentile(ms, 0.95)),
            max: round(Math.max(...ms)),
            over50: ms.filter((n) => n > 50.5).length,
            newPrograms: programs.size - initial,
            calls: percentile(draws, 0.5),
            triangles: percentile(triangles, 0.5),
            ms: ms.map(round),
          })
        }
        try {
          await qa.go('boat')
          quality()
          await delay(1200)
          await sample('Bootsdeck', 4)
          for (const n of [1, 2]) {
            if (s.id !== 'boat') await qa.go('boat')
            quality()
            Object.assign(s.view, start, { yaw: 0, pitch: -0.09 })
            await delay(350)
            await sample('Quergang ' + n, 2.65, true)
          }
          Object.assign(s.view, {
            x: smoke.x,
            z: 7.97,
            yaw: 3.08,
            pitch: -0.186,
          })
          await delay(1100)
          await sample('Rauchzimmer', 4)
          Object.assign(s.view, {
            x: smoke.x,
            z: 6,
            yaw: Math.PI / 2,
            pitch: -0.11,
          })
          await delay(1100)
          await sample('Gang', 4)
          await qa.go('stairs')
          quality()
          await delay(1100)
          await sample('Freitreppe', 4)
          await qa.go('promenade')
          quality()
          await delay(1100)
          await sample('Promenade', 4)
        } finally {
          s.keys.clear()
          info.autoReset = old
        }
        return rows
      },
      { high, adaptive },
    )
    console.table(rows.map(({ ms, ...values }) => values))
    report.push(...rows)
    await writeFile(
      'qa-runs/performance.json',
      JSON.stringify({ browser: browser.version(), gpu, width, height, report }, null, 2),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
