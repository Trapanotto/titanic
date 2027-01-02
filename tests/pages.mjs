/**
 * Plays both pages without 3D and the offline file through, at phone and desktop size (npm run build first).
 *   BROWSER=msedge node tests/pages.mjs [--shots DIR]      DIST=dir for another build
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { stops } from '../src/pages/bilder/stops.ts'
import { orders } from '../src/pages/bilder/courses.ts'
import { messages } from '../src/pages/bilder/morse.ts'
import { descents, lowering } from '../src/pages/bilder/davits.ts'
import { noises } from '../src/pages/bilder/noises.ts'
import { goldTurns, seaHint, seaRoute } from '../src/pages/rettung/seaRoute.ts'

const DIST = process.env.DIST ?? 'dist', at = process.argv.indexOf('--shots'), SHOTS = at > 0 ? process.argv[at + 1] : ''
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif' }
const server = createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/titanic\//, '/')
  const file = await readFile(join(DIST, normalize(path === '/' ? '/index.html' : path))).catch(() => null)
  r.writeHead(file ? 200 : 404, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(file ?? '')
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}/titanic/`
const browser = await chromium.launch({ channel: process.env.BROWSER || undefined })
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, WIDE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, DESK = { viewport: { width: 1280, height: 720 } }
const problems = []
async function open(url, options, seed) {
  const c = await browser.newContext({ reducedMotion: 'reduce', acceptDownloads: true, ...options }), page = await c.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', e => problems.push(url + ' ' + e.message))
  page.on('console', m => m.type() === 'error' && problems.push(url + ' ' + m.text()))
  page.on('requestfailed', r => r.failure()?.errorText !== 'net::ERR_ABORTED' && problems.push('failed ' + r.url()))
  if (seed) await page.addInitScript(seed)
  await page.goto(url.startsWith('file:') ? url : base + url)
  return page
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + '.png') }) }
/** Nothing may stick out sideways, and no visible button may be smaller than a finger or cut off. */
async function fits(page, name) {
  await page.waitForTimeout(60)
  const bad = await page.evaluate(() => {
    const out = [], root = document.querySelector('dialog[open]:last-of-type') ?? document.querySelector('dialog[open]') ?? document.body
    if (document.documentElement.scrollWidth > innerWidth || root.scrollWidth > root.clientWidth + 1) out.push('wide')
    for (const b of root.querySelectorAll('button,a')) {
      const r = b.getBoundingClientRect()
      if (!r.width) continue
      if (!b.closest('#pieces,#sea') && (r.height < 43.5 || r.width < 37.5)) out.push(`small ${b.id || b.textContent} ${r.width}x${r.height}`)
      if (b.scrollWidth > b.clientWidth + 1 && !b.closest('#view,#pieces')) out.push('text ' + (b.id || b.textContent))
      if (r.left < -0.5 || r.right > innerWidth + 0.5) out.push('outside ' + (b.id || b.textContent))
    }
    return out
  })
  assert.deepEqual(bad, [], name)
  await shot(page, name)
}
const text = (page, sel) => page.locator(sel).innerText()
const has = (page, sel, want) => page.waitForFunction(([s, w]) => document.querySelector(s)?.textContent.includes(w), [sel, want])
const close = page => page.locator('dialog[open] [data-close]').last().click()
const sheet = page => page.waitForFunction(() => document.querySelector('dialog[open]'))
const menu = async (page, item) => { await page.click('#menuOpen'); await page.locator('dialog[open] .b', { hasText: item }).click(); await sheet(page) }
const loaded = page => page.waitForFunction(() => document.getElementById('loadState').hidden)

async function walk(page, tag) {
  await loaded(page)
  await fits(page, tag + '-bild')
  for (const [i, s] of stops.entries()) {
    await has(page, '#title', s.title)
    await loaded(page)
    const box = await page.locator('#scene').boundingBox()
    // A wrong place only gives an answer, the right one finds the clue.
    await page.mouse.click(box.x + box.width * 0.1, box.y + box.height * 0.12)
    await has(page, '#message', 'Schau noch einmal')
    if (i === 1) { await page.click('#act'); await has(page, '#act', 'Auflösen'); await page.click('#act') }
    else await page.mouse.click(box.x + (box.width * s.x) / 100, box.y + (box.height * s.y) / 100)
    await has(page, '#message', s.story.slice(0, 20))
    await shot(page, `${tag}-${s.id}`)
    if (i < 4) await page.click('#act')
  }
  await has(page, '#message', 'Alle Spuren gefunden')
  // Magnifier by button and keys; arrows change the room without it.
  await page.click('#zoom')
  assert.match(await page.locator('#slide').evaluate(e => e.style.transform), /scale\(2.5\)/)
  await page.locator('#view').press('+')
  await page.locator('#view').press('Escape')
  assert.equal(await page.locator('#slide').evaluate(e => e.style.transform), '')
  await page.locator('#stops .stop').first().click()
  await page.keyboard.press('ArrowRight'); await has(page, '#title', 'Speisesaal')
  await page.keyboard.press('ArrowLeft'); await has(page, '#title', 'Große Freitreppe')
}
const duty = async (page, i) => { await page.locator('#stops .stop').nth(i).click(); await page.click('#duty'); await sheet(page) }
async function duties(page, tag) {
  await duty(page, 0)
  await fits(page, tag + '-uhrwerk')
  for (let level = 0; level < 3; level++) {
    for (let n = 0; n < 12 && !(await page.locator('#windNext').isVisible()); n++) {
      await page.click('#windHint')
      await page.locator('#windKeys .suggest').click()
      if (!level && !n) { await page.click('#windUndo'); await page.keyboard.press('b') ; await page.click('#windUndo') }
    }
    if (level < 2) await page.click('#windNext')
  }
  await has(page, '#windNext', 'Noch einmal'); await close(page)

  await duty(page, 1)
  await fits(page, tag + '-tisch')
  for (const goal of [['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo'], ['Leo', 'Emil', 'Ada', 'Nora', 'Clara', 'Ben']]) {
    await page.click('#tableCheck'); await has(page, '#tableStatus', 'Prüfe Hinweis')
    const seats = page.locator('#places button')
    for (let i = 0; i < 6; i++) {
      const now = await seats.allInnerTexts()
      if (now[i] !== goal[i]) { await seats.nth(i).click(); await seats.nth(now.indexOf(goal[i])).click() }
    }
    await page.click('#tableCheck'); await has(page, '#tableStatus', 'Alle sitzen richtig')
    if (goal[0] === 'Ada') await page.click('#tableCheck')
  }
  await close(page)

  await duty(page, 2)
  await fits(page, tag + '-funk')
  await page.click('#ear'); assert.match(await text(page, '#tape'), /\?/); await page.click('#ear')
  await page.keyboard.press('q'); await has(page, '#radioStatus', 'passt nicht')
  for (const [word] of messages) { for (const l of word) await page.keyboard.press(l.toLowerCase()); await page.click('#radioNext:visible').catch(() => {}); if (word === 'CQD') break }
  await close(page)

  await duty(page, 3)
  await fits(page, tag + '-ruder')
  await page.click('#helmOk'); await has(page, '#helmStatus', 'Noch 45°')
  let heading = 0
  for (const { course } of orders) {
    const off = ((course - heading + 540) % 360) - 180, big = Math.trunc(off / 45), little = (off - big * 45) / 5
    for (let i = 0; i < Math.abs(big); i++) await page.click(`[data-turn="${big < 0 ? -45 : 45}"]`)
    for (let i = 0; i < Math.abs(little); i++) await page.keyboard.press(little < 0 ? 'ArrowLeft' : 'ArrowRight')
    await page.click('#helmOk'); heading = course
  }
  await has(page, '#helmStatus', '3 von 4'); await close(page)

  await duty(page, 4)
  await fits(page, tag + '-boot')
  for (let level = 0; level < descents.length; level++) {
    for (let path = []; !lowering(level, path).landed;) { const end = ['bow', 'stern'].find(lowering(level, path).safe); await page.click('#' + end); path.push(end) }
    await has(page, '#fallStatus', 'Das Boot schwimmt')
    if (level === 1) { await page.click('#fallUndo'); await page.click('#fallTip'); await page.locator('.b.suggest').click() }
    if (level < 2) await page.click('#fallNext')
  }
  await close(page)
}
async function extras(page, tag, web) {
  await menu(page, 'Bordpass'); await has(page, '#passStatus', 'Alle fünf')
  await fits(page, tag + '-pass')
  const [pass] = await Promise.all([page.waitForEvent('download'), page.click('#passSave')])
  assert.equal(pass.suggestedFilename(), 'Titanic-Bordpass.png')
  if (SHOTS) await pass.saveAs(join(SHOTS, tag + '-bordpass.png'))
  await page.click('#transferOpen'); assert.equal(await text(page, '#travelCode'), '333333')
  await page.fill('#codeEntry', '123'); await has(page, '#codeInfo', 'alle sechs')
  await page.fill('#codeEntry', '333331'); await has(page, '#codeInfo', 'Ungültig')
  await page.fill('#codeEntry', '333 333'); await has(page, '#codeInfo', 'schon alles')
  await fits(page, tag + '-code')
  await close(page); await close(page)

  await menu(page, 'Claras Spur')
  await page.locator('#choices .b', { hasText: 'Funkraum' }).click(); await has(page, '#trailStatus', 'Klirren')
  await fits(page, tag + '-spur')
  for (const to of ['Speisesaal', 'Kommandobrücke', 'Funkraum', 'An der Reling']) await page.locator('#choices .b', { hasText: to }).click()
  await page.locator('#choices .b', { hasText: 'Postkarte' }).click()
  const paper = await page.locator('#sketch').boundingBox()
  await page.mouse.move(paper.x + 60, paper.y + 60); await page.mouse.down(); await page.mouse.move(paper.x + 160, paper.y + 90, { steps: 5 }); await page.mouse.up()
  await page.click('#sketchUndo'); await page.click('#sketchRedo')
  await fits(page, tag + '-postkarte')
  const [card] = await Promise.all([page.waitForEvent('download'), page.click('#sketchSave')])
  assert.equal(card.suggestedFilename(), 'Titanic-Postkarte.png')
  await close(page); await close(page)

  await menu(page, 'Hörquiz')
  await page.waitForTimeout(700)
  assert.equal(await text(page, '#soundStatus'), 'Wo an Bord bist du?', 'sound works')
  await page.click('#read')
  await fits(page, tag + '-quiz')
  for (let i = 0; i < 5; i++) {
    await page.click('#read')
    const line = await text(page, '#soundStatus'), n = noises.find(n => line.includes(n.text))
    const answers = page.locator('#answers .b'), right = answers.filter({ hasText: n.place })
    await (i ? right : answers.filter({ hasNotText: n.place }).first()).click()
    await has(page, '#soundStatus', i ? 'Richtig' : 'Gesucht war')
    await page.click('#advance')
  }
  await has(page, '#soundStatus', '4 von 5'); await page.click('#practice'); await has(page, 'dialog[open] h2', 'Übung · 1 / 1')
  await close(page)

  await menu(page, 'Bildpuzzle')
  await page.click('[data-side="2"]')
  await fits(page, tag + '-puzzle')
  const pieces = page.locator('#pieces button')
  const source = async () => (await pieces.evaluateAll(l => l.map(b => +b.getAttribute('aria-label').match(/Teil (\d+)/)[1] - 1)))
  const a = await pieces.nth(0).boundingBox(), b = await pieces.nth((await source()).indexOf(0)).boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2, { steps: 6 }); await page.mouse.up()
  assert.equal((await source())[0], 0, 'dragged')
  for (let i = 1; i < 4; i++) { const now = await source(); if (now[i] !== i) { await pieces.nth(i).click(); await pieces.nth(now.indexOf(i)).click() } }
  await has(page, '#puzzleInfo', 'Bild vollendet')
  await close(page)
  if (!web) return
  // Real clock: the echo plays two sounds and then waits.
  await menu(page, 'Bordecho')
  const heard = []
  for (let i = 1; i < 3; i++) { await has(page, '#echoStatus', i + ' / 2'); heard.push((await text(page, '#echoStatus')).split(' · ')[1]) }
  await has(page, '#echoStatus', 'derselben Reihenfolge')
  await fits(page, tag + '-echo')
  for (const name of heard) await page.locator('#pads button', { hasText: name }).click()
  await has(page, '#echoStatus', 'Richtig!')
  await close(page)
}
async function voyage(page, chart, tag) {
  for (let route = seaRoute([], chart); !route.arrived;) {
    const { next } = seaHint(route)
    await page.locator('#sea button').nth(next).click()
    route = seaRoute([...route.path, next], chart)
  }
  await page.click('#seaReplay'); await fits(page, tag + '-rueckblick')
  await page.click('#seaNext'); await has(page, '#seaStats', 'Zug 1')
  await page.click('#seaPlay'); await has(page, '#seaStats', 'Zug 2')
  await page.click('#seaReturn')
}
async function rescue(page, tag, frame = page) {
  await fits(page, tag + '-plan')
  const act = frame.locator('#act'), rush = frame.locator('#rush')
  // Without hurry the last boat is gone.
  for (let n = 0; n < 9 && !(await act.innerText()).includes('Noch einmal'); n++) await act.click()
  await shot(page, tag + '-zu-spaet')
  await act.click()
  for (let n = 0; n < 9 && !(await act.innerText()).includes('Weiter auf See'); n++) {
    if (n === 2) { await shot(page, tag + '-unterwegs'); await frame.locator('#undo').click() }
    await ((await rush.isVisible()) ? rush : act).click()
  }
  await has(frame, '#story', 'Du bist im Boot')
  await shot(page, tag + '-boot-erreicht')
  await frame.locator('#act').click()
  await frame.waitForSelector('dialog[open]')
}
async function seas(page, tag) {
  await fits(page, tag + '-see')
  await page.click('#seaFog'); await page.click('#seaListen'); await has(page, '#seaStory', '4 nach oben')
  await fits(page, tag + '-nebel')
  await page.click('#seaFog'); await page.click('#seaHint'); await has(page, '#seaStory', 'Rudere nach')
  await page.keyboard.press('ArrowUp'); await has(page, '#seaStats', '16 Ruderschläge'); await page.click('#seaUndo')
  await voyage(page, false, tag)
  await page.click('#seaChart'); await has(page, 'dialog[open] h2', 'Strömung'); await fits(page, tag + '-stroemung')
  await close(page)
  await menu(page, 'Seeübungen'); await fits(page, tag + '-uebungen')
  await page.locator('.drills .b').nth(2).click()
  await page.keyboard.press('w'); await has(page, '#seaStory', 'Du wartest'); await page.click('#seaReset')
  await voyage(page, 'tide', tag + '-treibeis')
  await has(page, '#seaStory', 'Gold mit ' + goldTurns[2]); await page.click('#seaChart')
  await has(page, '.drills .best', '★ Gold'); await close(page)
  await menu(page, 'Deine Etappen'); assert.match(await text(page, '#journal'), /Steuerbord ins Rettungsboot/); await close(page)
}
const t0 = Date.now(), step = name => console.log('✓', name, ((Date.now() - t0) / 1000).toFixed(1) + ' s')
try {
  // First view without the picture: HTML, style, script and font.
  for (const url of ['bilder.html', 'rettung.html']) {
    const c = await browser.newContext(PHONE), page = await c.newPage(), got = []
    page.on('response', async r => got.push([r.url(), (await r.body().catch(() => '')).length]))
    await page.goto(base + url, { waitUntil: 'networkidle' })
    const sum = got.filter(([u]) => !u.includes('/bilder/')).reduce((n, [, b]) => n + b, 0), pictures = got.filter(([u]) => u.includes('/bilder/'))
    assert.ok(sum < 150e3, `${url}: ${sum} bytes`)
    assert.equal(pictures.length, url === 'bilder.html' ? 1 : 0, 'only the current picture')
    assert.ok(!got.some(([u]) => /synth/.test(u)))
    console.log(`${url}: ${Math.round(sum / 1024)} KB uncompressed` + (pictures[0] ? `, picture ${Math.round(pictures[0][1] / 1024)} KB` : ''))
    await c.close()
  }
  await Promise.all([[PHONE, 'handy'], [DESK, 'rechner'], [WIDE, 'quer']].map(async ([size, tag]) => {
    const page = await open('bilder.html', size)
    await walk(page, tag); await duties(page, tag); await extras(page, tag, true)
    await page.click('#menuOpen'); await fits(page, tag + '-menue')
    await page.reload()
    await has(page, '#deck', '5 / 5'); assert.match(await text(page, '#duty'), /✓/)
    await page.context().close()
    const two = await open('rettung.html', size)
    await rescue(two, tag); await seas(two, tag)
    await two.reload(); await has(two, '#act', 'Weiter auf See')
    await two.click('#menuOpen'); await fits(two, tag + '-menue2')
    await two.context().close()
    step(tag)
  }))
  // A shared code only previews; progress of the previous version is taken over.
  const old = await open('bilder.html#reise=100001', DESK, () => { localStorage.setItem('titanic.pictureWalk.v1', '{"current":3,"found":[1,3]}'); localStorage.setItem('titanic.picturePass.v1', '["helm"]') })
  await has(old, '#codeInfo', 'Kommt dazu: 1 Spur'); await has(old, '#deck', '2 / 5')
  await old.click('#transferApply'); await has(old, '#travelCount', '3 Spuren · 1 Stempel')
  await old.context().close()
  // A picture that fails can be asked for again.
  const torn = await (await browser.newContext(DESK)).newPage()
  await torn.route('**/bilder/stairs-*', r => r.abort())
  await torn.goto(base + 'bilder.html'); await has(torn, '#loadState', 'Bild fehlt')
  await torn.unroute('**/bilder/stairs-*'); await torn.click('#view'); await loaded(torn)
  await torn.context().close()
  step('old progress, shared code, retry')
  for (const [size, tag] of [[PHONE, 'offline-handy'], [DESK, 'offline-rechner']]) {
    const page = await open(pathToFileURL(resolve(DIST, 'Titanic-Offline.html')).href, size)
    const asked = []
    page.on('request', r => /^(https?|file):/.test(r.url()) && asked.push(r.url()))
    await walk(page, tag); await duties(page, tag); await extras(page, tag, false)
    await menu(page, 'Das letzte Boot')
    const frame = page.frames().at(-1) === page.mainFrame() ? await page.waitForEvent('frameattached') : page.frames().at(-1)
    await frame.waitForSelector('#act')
    await rescue(page, tag, frame)
    await has(frame, '#seaStats', '17 Ruderschläge')
    await frame.locator('dialog[open] [data-close]').click()
    await frame.locator('#home').click()
    await page.waitForFunction(() => !document.querySelector('#offlineBoard').open)
    assert.deepEqual(asked, [], 'no requests')
    await page.context().close()
    step(tag)
  }
  assert.deepEqual(problems, [])
  console.log('Pages passed')
} finally { await browser.close(); server.close() }
