/**
 * The visit in the built site (npm run build first): every mission step, passages of all decks, film, swim, photo, saved game.
 *   node tests/tour.mjs [url] [name of a check …]
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import assert from 'node:assert/strict'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
const args = process.argv.slice(2)
let base = /^https?:/.test(args[0] ?? '') ? args.shift() : '', server
if (!base) {
  server = createServer(async (q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    try { const f = await readFile(join('dist', normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(f) } catch { r.writeHead(404).end() }
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}/`
}
const mac = process.platform === 'darwin' && !process.env.SOFTWARE, PATIENCE = mac ? 30000 : 120000
const browser = await chromium.launch({ channel: process.env.BROWSER, args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

async function aboard(query = '', context) {
  const c = context ?? await browser.newContext({ viewport: mac ? { width: 960, height: 540 } : { width: 480, height: 270 } }), page = await c.newPage(), problems = []
  page.setDefaultTimeout(PATIENCE)
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => m.type() === 'error' && problems.push(m.text()))
  await page.goto(base + '?q=0&play=walk' + query)
  await page.waitForFunction(() => window.titanic?.mode === 'walk' && window.titanic.tour?.on && !window.titanic.ctx.player.frozen)
  return { page, problems, done: async () => { assert.deepEqual(problems, []); await c.close() } }
}
/** Each step is visited directly; its thing must be usable there. */
async function steps(ids) {
  const s = await aboard()
  const wrong = await s.page.evaluate(async ids => {
    const w = window.titanic, t = w.tour, bad = []
    for (const m of t.missions.filter(m => ids.includes(m.id))) for (let i = 0; i < m.steps.length; i++) {
      const at = m.steps[i]
      try { await w.arrive(at.at) } catch (e) { bad.push(`${m.id} ${i}: ${e.message}`); continue }
      t.cancel(); t.progress[m.id] = { index: i }; t.mission(m)
      const fits = () => { const u = document.getElementById('use'); return at.play ? u.innerText.includes(at.act) : at.on ? at.on.includes(w.target?.id) : t.progress[m.id].done || t.progress[m.id].index > i }
      if (at.on?.[0] === 'pool') {
        // Nothing to press: the visitor wades in.
        const [x, y, z] = w.ctx.world.annex.origin; w.ctx.player.place({ x, y: y - 1.12, z, yaw: 0 }); await new Promise(r => setTimeout(r, 600))
        if (!t.progress[m.id].done) bad.push(`${m.id} ${i}: bathing not counted`)
        continue
      }
      const end = performance.now() + 6000
      while (!fits() && performance.now() < end) await new Promise(r => setTimeout(r, 60))
      if (!fits()) bad.push(`${m.id} ${i} (${at.at}): ${document.getElementById('use').innerText || 'nothing in reach'}`)
      else if (at.on) { w.use(); await new Promise(r => setTimeout(r, 100)); if (!(t.progress[m.id].done || t.progress[m.id].index > i)) bad.push(`${m.id} ${i}: not counted`) }
    }
    return bad
  }, ids)
  assert.deepEqual(wrong, [])
  await s.done()
}
const checks = {
  'missions 1 to 4': () => steps(['post', 'wache', 'funk', 'proviant']),
  'missions 5 to 8': () => steps(['heizer', 'baeder', 'training', 'bruecke']),
  'missions 9 to 12': () => steps(['uhr', 'gepaeck', 'service', 'maschine']),
  async 'passages of all ten decks and a room on each'() {
    const s = await aboard()
    for (let d = 0; d < 10; d++) {
      const r = await s.page.evaluate(async d => {
        const w = window.titanic
        await w.arrive('hall' + d)
        const b = w.ctx.world.zones.get('hall' + d).builder, key = Object.keys(b.spots).find(k => k.startsWith(d + '-')), p = w.ctx.player.pos
        return [key, !!w.ctx.physics.ground(p.x, p.z, p.y + 0.3) || !!w.ctx.world.annex]
      }, d)
      assert.ok(r[0] && r[1], `deck ${d}: ${r}`)
      await s.page.waitForTimeout(120)
    }
    await s.done()
  },
  async 'the film runs, can be wound and ends in the menu'() {
    const s = await aboard()
    await s.page.evaluate(() => window.titanic.toMenu())
    await s.page.click('#more'); await s.page.click('#sheet .row:has-text("Der Film")')
    await s.page.waitForFunction(() => window.titanic.mode === 'film')
    await s.page.waitForTimeout(1500)
    for (const t of [16, 30, 60, 81.5]) { await s.page.evaluate(t => { const r = document.querySelector('.film input'); r.value = t; r.oninput() }, t); await s.page.waitForTimeout(400) }
    await s.page.waitForFunction(() => window.titanic.mode === 'menu')
    await s.done()
  },
  async 'over board, back again, and a photograph'() {
    const s = await aboard()
    await s.page.evaluate(() => window.titanic.ctx.player.place({ x: 30, y: 18.4, z: 12.8, yaw: 1.57 }))
    await s.page.waitForFunction(() => window.titanic.target?.id === 'overboard')
    await s.page.keyboard.press('e')
    await s.page.waitForFunction(() => window.titanic.tour.extras.away)
    // The fall takes as long as the pictures do; the way back is only open from the water.
    await s.page.waitForFunction(() => window.titanic.tour.journal.done.includes('swim'))
    await s.page.keyboard.press('e')
    await s.page.waitForFunction(() => !window.titanic.tour.extras.away && !window.titanic.ctx.player.frozen)
    await s.page.keyboard.press('p')
    const got = s.page.waitForEvent('download')
    await s.page.click('.photo button:text-is("Auslösen")')
    assert.match((await got).suggestedFilename(), /^Titanic-.*\.png$/)
    await s.page.click('.photo button:text-is("Fertig")')
    const done = await s.page.evaluate(() => window.titanic.tour.journal.done)
    assert.ok(done.includes('swim') && done.includes('photo'), done.join())
    await s.done()
  },
  async 'place and progress come back, also from a file'() {
    const c = await browser.newContext({ viewport: { width: 960, height: 540 } }), s = await aboard('', c)
    await s.page.evaluate(async () => { const t = window.titanic.tour; await window.titanic.arrive('room/3-237'); t.note('promenade', 'pet'); t.keep() })
    await s.page.close()
    const again = await aboard('', c)
    assert.deepEqual(await again.page.evaluate(() => [window.titanic.ctx.world.annex?.id, window.titanic.tour.journal.done.length]), ['hall3', 1])
    await again.page.keyboard.press('m'); await again.page.click('#sheet .row:has-text("Spielstand")')
    const got = again.page.waitForEvent('download')
    await again.page.click('#sheet button:text-is("Herunterladen")')
    const file = await (await got).path()
    const other = await aboard()
    await other.page.keyboard.press('m'); await other.page.click('#sheet .row:has-text("Spielstand")')
    await other.page.setInputFiles('#sheet input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: await readFile(file) })
    await other.page.waitForFunction(() => window.titanic?.tour?.journal.done.length === 1 || JSON.parse(localStorage.getItem('titanic.tour.journal') ?? '[]').length === 1)
    await other.done(); await again.done()
  },
}
let failed = 0
const list = Object.entries(checks).filter(([n]) => !args.length || args.some(a => n.includes(a)))
const run = async () => { for (let e; (e = list.shift()); ) { const t = Date.now(); try { await e[1](); console.log(`ok    ${e[0]} (${Date.now() - t} ms)`) } catch (x) { failed++; console.log(`FAIL  ${e[0]}\n${x.stack.slice(0, 1500)}`) } } }
await Promise.all(mac ? [run(), run(), run()] : [run()])
await browser.close(); server?.close()
process.exitCode = failed ? 1 : 0
