/**
 * Plays the built site (npm run build first): loading budget, both modes, touch, all places, all tiers.
 *   node tests/browser.mjs            local dist
 *   node tests/browser.mjs <url>      a deployed site
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import assert from 'node:assert/strict'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
let base = process.argv[2], server
if (!base) {
  // A sub-path, as on GitHub Pages.
  server = createServer(async (q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/titanic\//, '/')
    try {
      const f = await readFile(join('dist', normalize(path === '/' ? '/index.html' : path)))
      r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(f)
    } catch { r.writeHead(404).end() }
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}/titanic/`
}
// SOFTWARE=1 repeats on a Mac what the build server sees: no graphics card, a few frames per second.
const mac = process.platform === 'darwin' && !process.env.SOFTWARE, PATIENCE = mac ? 30000 : 120000
const browser = await chromium.launch({ channel: process.env.BROWSER || undefined, args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

const contexts = new Set()
async function open(query, options = {}, before) {
  const c = await browser.newContext({ viewport: mac ? { width: 960, height: 540 } : { width: 480, height: 270 }, ...options }), page = await c.newPage(), problems = []
  contexts.add(c)
  page.setDefaultTimeout(PATIENCE)
  let bytes = 0
  const cdp = await c.newCDPSession(page)
  await cdp.send('Network.enable')
  cdp.on('Network.loadingFinished', e => (bytes += e.encodedDataLength))
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => m.type() === 'error' && problems.push(m.text()))
  page.on('response', r => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))
  await before?.(page)
  await page.goto(base + query)
  return { page, problems, bytes: () => bytes, close: () => { contexts.delete(c); return c.close() } }
}
const ready = (page, mode) => page.waitForFunction(m => window.titanic?.ready && window.titanic.mode === m, mode)

const checks = {
  async 'menu is light and starts the walk'() {
    const s = await open('?q=0')
    await ready(s.page, 'menu')
    const menu = s.bytes()
    // The local server does not compress, the real one does.
    assert.ok(menu < (server ? 1_300_000 : 450_000), `menu loads ${menu} bytes`)
    await s.page.click('#walk')
    await ready(s.page, 'walk')
    await s.page.waitForFunction(() => !window.titanic.ctx.player.frozen)
    const from = await s.page.evaluate(() => window.titanic.ctx.player.pos.toArray())
    await s.page.keyboard.down('KeyW')
    await s.page.waitForFunction(([x, , z]) => { const p = window.titanic.ctx.player.pos; return Math.hypot(p.x - x, p.z - z) > 0.5 }, from)
    await s.page.keyboard.up('KeyW')
    await s.page.keyboard.press('Escape')
    await s.page.waitForSelector('#sheet[open]')
    await s.page.click('#sheet .row:has-text("Von Bord gehen")')
    await s.page.waitForFunction(() => window.titanic.mode === 'menu')
    assert.deepEqual(s.problems, [])
    await s.close()
  },
  async 'every place can be reached and walked'() {
    const s = await open('?q=0&play=walk')
    await ready(s.page, 'walk')
    for (const p of ['boat', 'bow', 'bridge', 'stair', 'lounge', 'dining', 'radio', 'boiler']) {
      const moved = await s.page.evaluate(async name => {
        const { ctx } = window.titanic, { player, world, physics } = ctx
        player.place(world.spot(name)); world.cull(player.pos, ctx)
        const a = player.pos.clone(), start = physics.ground(a.x, a.z, a.y)
        if (!start) return -1
        let far = 0
        for (let d = 0; d < 8; d++) {
          const q = a.clone(), t = (d / 8) * Math.PI * 2
          for (let i = 0; i < 20; i++) physics.move(q, Math.cos(t) * 0.1, Math.sin(t) * 0.1)
          far = Math.max(far, Math.hypot(q.x - a.x, q.z - a.z))
        }
        return far
      }, p)
      assert.ok(moved > 1, `${p}: free to walk (${moved})`)
      await s.page.waitForTimeout(150)
    }
    assert.deepEqual(s.problems, [])
    await s.close()
  },
  async 'a failed download leaves a menu with a message'() {
    for (const [chunk, button] of [['crowd', '#walk'], ['night', '#night']]) {
      const s = await open('?q=0', {}, p => p.route(new RegExp(`/${chunk}-[^/]*\\.js`), r => r.abort()))
      await ready(s.page, 'menu')
      await s.page.click(button)
      await s.page.waitForFunction(() => /Laden fehlgeschlagen/.test(document.querySelector('#menu p').textContent))
      await s.page.waitForTimeout(mac ? 600 : 3000)
      assert.deepEqual(await s.page.evaluate(() => [window.titanic.mode, document.getElementById('menu').className, getComputedStyle(document.getElementById('fade')).opacity, getComputedStyle(document.getElementById('bar')).opacity]), ['menu', '', '0', '0'], chunk)
      await s.page.unrouteAll()
      await Promise.all([s.page.waitForEvent('load'), s.page.click('#menu .go button')])
      await ready(s.page, 'menu')
      await s.page.click(button)
      await ready(s.page, button.slice(1))
      await s.close()
    }
  },
  async 'graphics lost while boarding end in the menu, not in the dark'() {
    const s = await open('?q=0', {}, p => p.route(/\/crowd-[^/]*\.js/, async r => { await new Promise(f => setTimeout(f, 3000)); await r.continue() }))
    await ready(s.page, 'menu')
    await s.page.click('#walk')
    await s.page.evaluate(() => window.titanic.ctx.renderer.getContext().getExtension('WEBGL_lose_context').loseContext())
    await s.page.waitForFunction(() => document.querySelector('#menu .go').textContent === 'Neu laden')
    // Boarding would still be going on for a moment.
    await s.page.waitForTimeout(3000)
    assert.deepEqual(await s.page.evaluate(() => [window.titanic.mode, document.querySelector('#menu .go').textContent, getComputedStyle(document.getElementById('fade')).opacity]), ['menu', 'Neu laden', '0'])
    await s.close()
  },
  async 'an early click counts, and a place chosen in the pause sheet is reached'() {
    const s = await open('?q=0', {}, async p => {
      await p.route(/\/index-[^/]*\.js/, async r => { await new Promise(f => setTimeout(f, 800)); await r.continue() })
      await p.addInitScript(() => { const i = setInterval(() => { const b = document.getElementById('walk'); if (b?.onclick) { clearInterval(i); window.wasEarly = !window.titanic; b.click() } }, 5) })
    })
    await ready(s.page, 'walk')
    assert.ok(await s.page.evaluate(() => window.wasEarly))
    await s.page.waitForFunction(() => !window.titanic.ctx.player.frozen)
    await s.page.waitForTimeout(1000)
    const state = () => s.page.evaluate(() => [window.titanic.ctx.player.frozen, !!document.querySelector('dialog[open]')])
    const becomes = want => s.page.waitForFunction(w => window.titanic.ctx.player.frozen === w && !!document.querySelector('dialog[open]') === w, want)
    for (const key of ['Escape', 'KeyM']) {
      await s.page.keyboard.press(key); await becomes(true)
      await s.page.keyboard.press(key); await becomes(false)
    }
    await s.page.keyboard.press('Escape')
    await s.page.click('#sheet .row:has-text("Deckplan")')
    await s.page.fill('#sheet input[type=search]', 'Freitreppe')
    await s.page.click('#sheet .list .row')
    await s.page.click('#sheet button:text-is("Direkt dorthin")')
    await s.page.waitForTimeout(120)
    await s.page.keyboard.press('KeyM')
    assert.deepEqual(await state(), [true, false], 'nothing interrupts the journey')
    await s.page.waitForFunction(() => window.titanic.ctx.world.current === 'stair' && !window.titanic.ctx.player.frozen)
    assert.deepEqual(await state(), [false, false])
    assert.deepEqual(s.problems, [])
    await s.close()
  },
  async 'touch: left thumb walks, right thumb looks'() {
    const s = await open('?q=0&play=walk', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: mac ? 2 : 0.5 })
    await ready(s.page, 'walk')
    await s.page.waitForFunction(() => !window.titanic.ctx.player.frozen)
    const cdp = await s.page.context().newCDPSession(s.page), get = () => s.page.evaluate(() => { const p = window.titanic.ctx.player; return [p.pos.x, p.pos.z, p.yaw] })
    const a = await get()
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 280, id: 1 }, { x: 600, y: 200, id: 2 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120, y: 225, id: 1 }, { x: 640, y: 200, id: 2 }] })
    await s.page.waitForFunction(([x, z, yaw]) => { const p = window.titanic.ctx.player; return Math.hypot(p.pos.x - x, p.pos.z - z) > 0.4 && Math.abs(p.yaw - yaw) > 0.05 }, a)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    assert.deepEqual(s.problems, [])
    await s.close()
  },
  async 'the last night runs from the first beat to the end card'() {
    const s = await open('?q=0&play=night')
    await ready(s.page, 'night')
    for (const end = Date.now() + PATIENCE; Date.now() < end; ) {
      if (await s.page.evaluate(() => !document.getElementById('end').hidden)) break
      // Beats are skipped by the test hook, the film by its own button.
      await s.page.evaluate(() => { const n = window.titanic.night; n.debugSkip(); if (n.beat === 'untergang') { const b = document.getElementById('use'); if (!b.hidden) b.click() } })
      await s.page.waitForTimeout(700)
    }
    assert.ok(await s.page.evaluate(() => !document.getElementById('end').hidden), 'end card')
    await s.page.evaluate(() => window.titanic.toMenu())
    const pose = await s.page.evaluate(() => window.titanic.ctx.world.pose)
    assert.deepEqual([pose.trim, pose.heel, pose.sink].map(Math.abs), [0, 0, 0])
    assert.deepEqual(s.problems, [])
    await s.close()
  },
  async 'all graphics levels render'() {
    for (const q of mac ? [1, 2, 3] : [1]) {
      const s = await open(`?q=${q}&play=walk`)
      await ready(s.page, 'walk')
      await s.page.waitForTimeout(500)
      assert.deepEqual(s.problems, [], `tier ${q}`)
      await s.close()
    }
  },
}
let failed = 0
// Two at a time on a graphics card; a software renderer needs the whole processor for one.
const list = Object.entries(checks), run = async () => {
  for (let e; (e = list.shift()); ) {
    const t = Date.now()
    try { await e[1](); console.log(`ok    ${e[0]} (${Date.now() - t} ms)`) } catch (x) { failed++; console.log(`FAIL  ${e[0]}\n${x.stack}`) }
    // A failed check must not go on rendering beside the next one.
    if (!mac) { for (const c of contexts) await c.close(); contexts.clear() }
  }
}
await Promise.all(mac ? [run(), run()] : [run()])
await browser.close(); server?.close()
process.exitCode = failed ? 1 : 0
