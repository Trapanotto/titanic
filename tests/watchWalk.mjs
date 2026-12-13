// Follow the same bearing and use the same collisions as the visitor. No
// room changes, camera translations or scripted door operations in this run.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const viewport = { width: 1920, height: 1080 }
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(95000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.goto(new URL('?test&weg=bruecke', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.waitForSelector('#home.sailing')
  await page.click('#home [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  await page.waitForSelector('#routeName:visible')
  const result = await page.evaluate(async (max) => {
    const { state: s, renderer: r } = qa.world
    const label = document.getElementById('routeName'),
      arrow = document.getElementById('bearing')
    const gl = r.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    const report = {
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      mode: max ? 'max' : 'auto',
      path: [],
      legs: [],
      hitches: [],
    }
    if (max) s.adaptive = false
    const frame = () => new Promise(requestAnimationFrame)
    const round = (n) => Math.round(n * 10) / 10
    let now = await frame(),
      began = now,
      moving = now,
      at = { ...s.view },
      stuck
    const programs = new Set(r.info.programs)
    try {
      s.keys.add('KeyW')
      while (true) {
        const name = s.current?.title ?? (s.id === 'stairs' ? s.id + s.floor.tier : s.id)
        if (report.path.at(-1) !== name) report.path.push(name)
        if (
          label.hidden &&
          s.id === 'stairs' &&
          s.floor.tier === 0 &&
          Math.hypot(s.view.x, s.view.z - 3.92) < 0.5
        )
          break
        const step = label.textContent || '(Ziel fehlt)'
        if (report.legs.at(-1)?.step !== step) report.legs.push({ step, ms: [], load: [0, 0, 0] })
        const leg = report.legs.at(-1)
        const angle = parseFloat(arrow.style.transform.slice(7))
        if (label.hidden || !Number.isFinite(angle) || now - moving > 3800 || now - began > 95000) {
          stuck = { name, step, angle, location: { ...s.view }, action: s.action?.label }
          break
        }
        s.view.yaw -= angle
        const last = now
        now = await frame()
        const ms = now - last
        const old = programs.size
        for (const p of r.info.programs) programs.add(p)
        leg.ms.push(ms)
        leg.load[s.loadLevel]++
        if (ms > 33.6)
          report.hitches.push({
            ms: round(ms),
            name,
            x: round(s.view.x),
            z: round(s.view.z),
            programs: programs.size - old,
          })
        if (Math.hypot(at.x - s.view.x, at.z - s.view.z) > 0.15) {
          moving = now
          at = { ...s.view }
        }
      }
    } finally {
      s.keys.clear()
    }
    const stats = (times) => {
      const ms = times.slice().sort((a, b) => a - b)
      const q = (p) => round(ms[Math.ceil(ms.length * p) - 1])
      return {
        frames: ms.length,
        fps: round((ms.length * 1000) / ms.reduce((a, b) => a + b, 0)),
        p95: q(0.95),
        p99: q(0.99),
        max: q(1),
        over50: ms.filter((t) => t > 50.5).length,
      }
    }
    report.total = stats(report.legs.flatMap((l) => l.ms))
    for (const l of report.legs) {
      Object.assign(l, stats(l.ms))
      l.ms = l.ms.map(round)
    }
    return { ...report, stuck }
  }, process.argv.includes('--max'))
  await mkdir('qa-runs', { recursive: true })
  await writeFile('qa-runs/watchWalk-' + result.mode + '.json', JSON.stringify(result, null, 2))
  console.log(result.gpu, result.path.join(' → '))
  console.table([...result.legs.map(({ ms, ...rest }) => rest), { step: 'Gesamt', ...result.total }])
  console.log(result.hitches.sort((a, b) => b.ms - a.ms).slice(0, 5))
  assert.deepEqual(errors, [])
  assert.equal(result.stuck, undefined)
  assert.equal(result.legs.at(-1).step, '9/9 · Freitreppe · A-Deck')
  assert.deepEqual(
    [...new Set(result.legs.map((l) => Number(l.step.split('/')[0])).filter((n) => n !== 1))],
    [2, 3, 4, 5, 6, 7, 8, 9],
  )
  const path = result.path.join('|')
  assert.ok(path.includes('Navigationszimmer|Kapitänskajüte'))
  assert.ok(path.includes('Schlafzimmer des Kapitäns|Privatbad des Kapitäns'))
  assert.ok(path.includes('boat|hall0|stairs-1|stairs11|stairs0'))
} finally {
  await browser.close()
}
