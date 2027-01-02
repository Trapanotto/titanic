/**
 * Plays "Die letzte Nacht" in a real browser, hurried along by a pilot: every path, both boats, both endings, saves, tools and panels.
 *   node tests/night-browser.mjs                   local dist (npm run build first), or DIST=dir
 *   node tests/night-browser.mjs "" "boat 7"       only the checks whose name contains this
 *   node tests/night-browser.mjs <url>             a running site; a dev server reloads when sources change
 *   SHOTS=dir keeps pictures of the stations.
 */
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import assert from 'node:assert/strict'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp' }, dist = process.env.DIST ?? 'dist'
let base = process.argv[2]
if (!base) {
  const server = createServer(async (q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/titanic\//, '/')
    try { const f = await readFile(join(dist, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(f) } catch { r.writeHead(404).end() }
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}/titanic/`
}
const only = process.argv[3] ?? '', shots = process.env.SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const launch = () => chromium.launch({ channel: process.env.BROWSER ?? 'msedge', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })

/** Runs in the page: story time passes faster, the player stands where the story wants them, actions are used. */
function pilot({ picks, speed }) {
  const t = window.titanic, n = t.night, { ctx } = t
  let used = 0
  window.pilot = { on: true, picks, seen: new Set(), lines: [] }
  const say = ctx.ui.say.bind(ctx.ui); ctx.ui.say = (w, l, s) => { window.pilot.lines.push(l); return say(w, l, s) }
  const tick = () => {
    if (!window.pilot.on || !n.active) return
    window.pilot.seen.add(n.beat)
    const choice = document.querySelector('#choice[open]')
    if (choice) { const b = [...choice.querySelectorAll('button')].find(b => picks.some(p => b.textContent.includes(p))) ?? choice.querySelector('button'); b.click(); return }
    if (document.querySelector('dialog[open]')) return
    for (let i = 0; i < speed; i++) n.update(0.05, ctx)
    const s = n.stage; if (!s || ctx.player.frozen) return
    // The place the player stands in must be drawn.
    ctx.world.cull(ctx.player.pos, ctx); if (!ctx.player.camera && !ctx.world.only && ![...ctx.world.zones.values()].some(z => z.group.visible)) window.pilot.dark = n.beat
    const o = s.target, p = ctx.player
    if (o && !p.camera && Math.hypot(o.x - p.pos.x, o.z - p.pos.z) > 1) {
      const a = Math.atan2(p.pos.z - o.z, p.pos.x - o.x), at = { x: o.x + Math.cos(a) * 0.9, y: o.y > 17 ? 18.4 : o.y > 14.5 ? Math.min(o.y, ctx.world.annex ? 15.35 : 15.2) : o.y, z: o.z + Math.sin(a) * 0.9, yaw: a + Math.PI }
      p.place(at); ctx.world.cull(p.pos, ctx)
    }
    if (s.t - used < 0.3) return
    const act = [...s.acts].find(i => !/Überspringen|Genug/.test(typeof i.label === 'string' ? i.label : i.label()))
    if (act) { used = s.t; act.on() } else if (window.pilot.offers) { const i = [...s.offers].find(i => !i.off && window.pilot.offers.test(typeof i.label === 'string' ? i.label : i.label())); if (i) { used = s.t; i.on() } }
  }
  setInterval(tick, 16)
}
async function open(browser, query, { touch } = {}) {
  const c = await browser.newContext({ viewport: touch ? { width: 390, height: 780 } : { width: 960, height: 540 }, hasTouch: !!touch, isMobile: !!touch }), page = await c.newPage(), problems = []
  page.setDefaultTimeout(40000)
  page.on('pageerror', e => problems.push(e.stack ?? e.message)); page.on('console', m => m.type() === 'error' && problems.push(m.text()))
  await page.goto(base + query)
  await page.waitForFunction(() => window.titanic?.ready && window.titanic.mode === 'night' && window.titanic.night?.active)
  const o = {
    page, problems, close: () => c.close(),
    fly: (picks = [], speed = 10) => page.evaluate(pilot, { picks, speed }),
    beat: b => page.waitForFunction(b => window.titanic.night.beat === b, b),
    end: () => page.waitForFunction(() => !document.getElementById('end').hidden),
    log: () => page.evaluate(() => window.titanic.night.log.journal.map(e => e.key)),
    shot: async name => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) },
    /** Open an entry of the night's menu and wait for its dialog. */
    menu: async label => { await page.evaluate(l => window.titanic.night.menu().find(m => m.label === l).on(), label); await page.waitForSelector('#sheet[open] .body > *') },
    shut: async () => { await page.click('#sheet header button[aria-label=Schließen]'); await page.waitForFunction(() => !document.querySelector('#sheet[open]')) },
    row: async text => { await page.locator('#sheet .row', { hasText: text }).first().click(); await page.waitForTimeout(120) },
    quit: async () => {
      assert.equal(await page.evaluate(() => window.pilot?.dark ?? null), null, 'nothing drawn')
      await page.evaluate(() => { window.pilot && (window.pilot.on = false); window.titanic.toMenu() })
      assert.deepEqual(await page.evaluate(() => { const { pose } = window.titanic.ctx.world; return [pose.trim, pose.heel, pose.sink, window.titanic.ctx.player.camera !== null, window.titanic.ctx.world.annex] }), [0, 0, 0, true, null])
      assert.deepEqual(problems, [])
      await c.close()
    },
  }
  return o
}

const checks = {
  async 'guided night, boat D, morning after'(b) {
    const s = await open(b, '?q=0&play=night')
    await s.fly(['Backbord', 'Einsteigen'])
    await s.beat('boot'); await s.beat('untergang')
    const log = await s.log()
    for (const k of ['start', 'ice', 'captain', 'sos', 'clara', 'rocket', 'reunion', 'd']) assert.ok(log.includes(k), k + ' in ' + log)
    await s.end()
    await s.page.locator('#end button', { hasText: 'Morgen' }).click()
    await s.page.waitForFunction(() => window.titanic.night.morning)
    await s.page.waitForFunction(() => document.getElementById('end').textContent.includes('Carpathia'))
    await s.shot('morning-end')
    assert.ok((await s.log()).includes('mirror'))
    await s.page.locator('#end button', { hasText: 'Was bleibt' }).click(); await s.page.waitForSelector('#sheet[open] .list')
    await s.row('Telegramm')
    for (const m of '.-.. . -... .'.replaceAll(' ', '')) await s.page.locator('#sheet .seg button', { hasText: m === '.' ? 'Kurz' : 'Lang' }).click()
    await s.page.waitForSelector('#sheet canvas'); await s.shot('telegram')
    await s.page.locator('#sheet button', { hasText: 'Ins Album' }).click()
    await s.page.locator('#sheet button', { hasText: 'Im Album' }).waitFor()
    await s.shut()
    assert.equal(await s.page.evaluate(() => localStorage.getItem('titanic.nacht.stand')), null)
    await s.quit()
  },
  async 'guided night, boat 7, on the water'(b) {
    const s = await open(b, '?q=0&play=night')
    await s.fly(['Dort helfen', 'Einsteigen'])
    await s.beat('sieben')
    await s.page.evaluate(() => { window.pilot.offers = /Platz im Boot|Boot fieren/ })
    await s.beat('wache'); await s.page.waitForTimeout(300); await s.shot('wache')
    await s.beat('untergang')
    const log = await s.log(); for (const k of ['loading', 'seven', 'rowed']) assert.ok(log.includes(k), k + ' in ' + log)
    assert.ok(!log.includes('d'))
    await s.end(); await s.quit()
  },
  async 'help at boat 7, then stay aboard'(b) {
    const s = await open(b, '?q=0&play=night')
    await s.fly(['Dort helfen', 'An Bord bleiben', 'Zurückbleiben'])
    await s.beat('sieben')
    await s.page.evaluate(() => { window.pilot.offers = /Platz im Boot|Boot fieren/ })
    await s.beat('clara'); await s.beat('abschied'); await s.beat('untergang')
    const log = await s.log(); assert.ok(log.includes('stayed') && !log.includes('seven'), String(log))
    await s.end(); await s.quit()
  },
  async 'late start, all seven tasks'(b) {
    const s = await open(b, '?q=0&play=night&weg=boot')
    await s.fly(['Einsteigen'], 6)
    await s.page.waitForSelector('#sheet .paper'); await s.shot('letter')
    await s.page.locator('#sheet .seg button', { hasText: 'Garten' }).click()
    await s.page.locator('#sheet button', { hasText: 'einstecken' }).click()
    await s.beat('gang'); await s.beat('aufgang'); await s.beat('boot'); await s.beat('untergang')
    const log = await s.log(); for (const k of ['jacket', 'letter', 'bell', 'nora', 'delivery', 'brother', 'd']) assert.ok(log.includes(k), k + ' in ' + log)
    assert.equal(await s.page.evaluate(() => window.titanic.night.log.postscript), 'garden')
    await s.end(); await s.quit()
  },
  async 'the race is lost in time and can be tried again'(b) {
    const s = await open(b, '?q=0&play=night')
    await s.page.evaluate(() => window.titanic.night.begin({ path: 'boot', race: true, duration: 10 }))
    await s.beat('kabine')
    assert.match(await s.page.evaluate(() => { window.titanic.night.stage.setTime(171); return window.titanic.night.stage.note() }), /noch 14:00/)
    await s.page.evaluate(() => { window.titanic.night.stage.now = 184.95 })
    await s.page.locator('#sheet button', { hasText: 'Noch einmal' }).waitFor(); await s.shot('missed')
    await s.page.locator('#sheet button', { hasText: 'Noch einmal' }).click()
    await s.page.waitForFunction(() => window.titanic.night.minutes < 172 && window.titanic.night.log.race)
    await s.quit()
  },
  async 'desk, save, go on, earlier chapter, export'(b) {
    const s = await open(b, '?q=0&play=night')
    await s.fly(['Backbord'])
    await s.beat('clara')
    await s.page.evaluate(() => { window.pilot.on = false; window.titanic.night.note('kite') })
    await s.menu('Mehr'); await s.shot('more'); await s.row('Spielstand sichern')
    assert.match(await s.page.locator('#sheet .row', { hasText: 'Spielstand' }).textContent(), /Gesichert/)
    await s.shut()
    const kept = await s.page.evaluate(() => window.titanic.night.save())
    assert.ok(kept.stand && kept.hand)
    await s.page.evaluate(() => { window.titanic.toMenu(); localStorage.clear() })
    assert.equal(await s.page.evaluate(k => window.titanic.night.restore(k), kept) >= 2, true)
    await s.page.evaluate(() => window.titanic.enter('night'))
    await s.page.waitForSelector('#sheet[open] .list'); await s.page.waitForTimeout(700); await s.shot('desk')
    await s.page.locator('#sheet button', { hasText: 'Weiter' }).first().click()
    await s.beat('clara')
    assert.ok((await s.log()).includes('kite'))
    await s.page.waitForTimeout(500)
    await s.menu('Logbuch'); await s.shot('logbook')
    await s.page.locator('#sheet button', { hasText: 'Früheren Abschnitt' }).click(); await s.row('Der Notruf')
    await s.beat('funk')
    assert.ok(!(await s.log()).includes('sos'))
    await s.quit()
  },
  async 'tools, papers and plan'(b) {
    const s = await open(b, '?q=0&play=night&dauer=30')
    await s.page.waitForFunction(() => window.titanic.night.kit)
    await s.fly(['Backbord'])
    await s.page.waitForFunction(() => window.titanic.night.roaming)
    await s.page.evaluate(() => { window.pilot.on = false })
    await s.menu('Flutplan'); await s.shot('plan'); await s.shut()
    // Away through a passage and back when the time is up.
    await s.page.evaluate(() => window.titanic.travel('hall3')); await s.page.waitForFunction(() => window.titanic.ctx.world.annex)
    await s.page.waitForFunction(() => !window.titanic.ctx.player.frozen)
    await s.page.evaluate(() => window.titanic.night.menu().find(m => m.label === 'Zeit vor').on())
    await s.page.waitForFunction(() => !window.titanic.night.roaming && !window.titanic.ctx.world.annex)
    await s.page.evaluate(() => { window.pilot.on = true })
    await s.beat('sieben'); await s.page.waitForFunction(() => window.titanic.night.roaming)
    await s.page.evaluate(() => { window.pilot.on = false; const { player, world } = window.titanic.ctx; window.titanic.night.stage.now = 95; player.place({ x: 44, y: 18.4, z: -10.5, yaw: -0.8 }); world.cull(player.pos, window.titanic.ctx) })
    await s.page.waitForTimeout(300)
    const call = f => s.page.evaluate(f => window.titanic.night.kit[f](), f), done = k => s.page.waitForFunction(k => window.titanic.night.log.has(k), k)
    await call('glasses'); await s.page.evaluate(() => { const p = window.titanic.ctx.player; p.yaw = -0.72; p.pitch = 0.0 }); await done('steamer'); await s.shot('glasses3')
    await call('glasses'); await s.page.waitForTimeout(200); await s.shot('glasses6'); await call('glasses')
    await call('lampSignal')
    for (const d of [0, 0, 0, 1, 1, 1, 0, 0, 0]) { await s.page.keyboard.down('KeyE'); await s.page.waitForTimeout(d ? 460 : 60); await s.page.keyboard.up('KeyE'); await s.page.waitForTimeout(40) }
    await done('lamp')
    await call('sky'); await s.page.waitForFunction(() => window.titanic.night.kit.stars)
    await s.page.evaluate(() => { const t = window.titanic, k = t.night.kit; window.trace = setInterval(() => { const st = k.stars; if (!st || st.done) return; const d = st.dirs[st.found], p = t.ctx.player; p.yaw = Math.atan2(d.z, d.x); let lo = -0.3, hi = 1.3; p.pitch = Math.asin(d.y) - 0; for (let i = 0; i < 1; i++) { const v = t.ctx.camera.getWorldDirection(d.clone()); window.fix = (window.fix ?? 0) + (Math.asin(d.y) - Math.asin(v.y)) * 0.3; p.pitch += window.fix } }, 16) })
    await done('kite'); await s.page.waitForTimeout(400); await s.shot('stars')
    await s.page.evaluate(() => { clearInterval(window.trace); window.titanic.night.kit.rest() })
    await call('third'); await s.page.waitForTimeout(700); await s.shot('behind'); await call('third')
    await call('light'); await s.page.waitForTimeout(900); await s.shot('handlamp')
    // Camera: photograph, postcard, depth, album.
    await s.page.evaluate(() => window.titanic.night.menu().find(m => m.label === 'Foto').on()); await s.page.waitForSelector('#camera'); await s.shot('camera')
    await s.page.locator('#camera button', { hasText: 'Auslösen' }).click(); await s.page.waitForSelector('#sheet canvas')
    await s.page.locator('#sheet button', { hasText: 'Rot-Cyan' }).click(); await s.shot('anaglyph')
    await s.page.locator('#sheet button', { hasText: 'Postkarte' }).click(); await s.page.locator('#sheet button', { hasText: 'Ins Album' }).click(); await s.page.locator('#sheet button', { hasText: 'Im Album' }).waitFor(); await s.shot('postcard'); await s.shut()
    await s.menu('Mehr'); await s.row('Fotoalbum')
    await s.page.waitForSelector('#sheet img'); await s.page.locator('#sheet button', { hasText: 'Erinnerungsblatt' }).click(); await s.page.locator('#sheet button', { hasText: 'Blatt sichern' }).waitFor(); await s.shot('album')
    const zip = s.page.waitForEvent('download'); await s.page.locator('#sheet button', { hasText: 'ZIP' }).click(); assert.match((await zip).suggestedFilename(), /\.zip$/)
    await s.shut()
    await s.quit()
  },
  async 'guest book, steamer and rowing as single scenes'(b) {
    const s = await open(b, '?q=0&play=night&weg=salon')
    await s.fly([], 6)
    await s.page.waitForSelector('#sheet .paper'); await s.shot('book')
    for (const [i, who] of ['Nora', 'Paul', 'Lina'].entries()) await s.page.locator('#sheet .seg').nth(i).locator('button', { hasText: who }).click()
    await s.page.locator('#sheet button', { hasText: 'Zuordnung' }).click(); await s.shut(); await s.end()
    await s.page.locator('#end button', { hasText: 'Weitere' }).click(); await s.page.waitForSelector('#sheet[open] .list')
    await s.row('Einzelne'); await s.shot('scenes'); await s.row('Im Rettungsboot')
    await s.beat('ruder'); await s.end()
    assert.deepEqual(await s.page.evaluate(() => JSON.parse(localStorage.getItem('titanic.nacht.szenen'))), ['salon', 'ruder'])
    await s.quit()
  },
  // No jumping here: every way of the story is really walked by "Weg folgen".
  async 'the guided way can be walked'(b) {
    const walk = async (s, until) => {
      await s.page.evaluate(() => {
        const t = window.titanic, n = t.night, { ctx } = t, p = ctx.player; window.pilot.on = false; window.stuck = 0
        window.walker = setInterval(() => {
          if (!n.active) return
          const c = document.querySelector('#choice[open]'); if (c) { const b = [...c.querySelectorAll('button')]; (b.find(x => /An Bord bleiben/.test(x.textContent)) ?? b[0]).click(); return }
          if (document.querySelector('dialog[open]')) return
          for (let i = 0; i < 10; i++) { const s = n.stage; if (!p.frozen) s.auto = true; p.update(0.05); n.update(0.05, ctx); ctx.world.applyPose(); ctx.world.cull(p.pos, ctx); if (n.held) return }
          const s = n.stage, a = [...s.acts][0]
          if (a && !p.frozen && Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < a.r) a.on()
          for (const o of s.offers) if (!o.off && /Boot fieren/.test(typeof o.label === 'string' ? o.label : '')) o.on()
        }, 16)
      })
      await s.beat(until); await s.page.evaluate(() => clearInterval(window.walker))
    }
    const s = await open(b, '?q=0&play=night'); await s.fly()
    await walk(s, 'abschied'); await s.quit()
    const l = await open(b, '?q=0&play=night&weg=boot'); await l.fly(); await l.page.evaluate(() => { window.titanic.night.log.letter = 'carried' })
    await walk(l, 'abschied'); await l.quit()
  },
  async 'phone: start from the menu and reach the plan'(b) {
    const s = await open(b, '?q=0&play=night', { touch: true })
    await s.page.evaluate(() => window.titanic.toMenu()); await s.page.waitForTimeout(300)
    await s.page.evaluate(() => window.titanic.enter('night')); await s.page.waitForSelector('#sheet[open] .list'); await s.page.waitForTimeout(700); await s.shot('phone-desk')
    await s.row('Von Anfang an'); await s.beat('tee'); await s.page.waitForTimeout(400)
    await s.menu('Flutplan'); await s.shot('phone-plan'); await s.shut()
    await s.quit()
  },
}

const names = Object.keys(checks).filter(n => n.includes(only)), browsers = await Promise.all([0, 1].slice(0, Math.min(2, names.length)).map(launch))
let bad = 0
await Promise.all(browsers.map(async b => {
  for (let n; (n = names.shift()); ) {
    const t = Date.now()
    try { await checks[n](b); console.log(`ok    ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)`) } catch (e) {
      bad++; console.log(`FAIL  ${n}\n${e.stack?.slice(0, 1400)}`)
      for (const c of b.contexts()) { for (const p of c.pages()) console.log('      state:', await p.evaluate(() => ({ beat: window.titanic?.night?.beat, min: window.titanic?.night?.minutes, goal: document.getElementById('goal').textContent, lines: window.pilot?.lines.slice(-3), pos: window.titanic?.ctx.player.pos.toArray().map(v => +v.toFixed(1)) })).catch(() => '?')); await c.close() }
    }
  }
}))
await Promise.all(browsers.map(b => b.close()))
process.exit(bad ? 1 : 0)
