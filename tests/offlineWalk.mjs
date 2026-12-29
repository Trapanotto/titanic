import { webkit, chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
const dir = await mkdtemp(join(tmpdir(), 'titanic-'))
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  page.setDefaultTimeout(5000)
  const errors = [],
    network = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#passOpen')
  await page.setViewportSize({ width: 568, height: 320 })
  assert.ok(
    await page.locator('#offlineWalk').evaluate((a) => {
      const r = a.getBoundingClientRect()
      return (
        r.top > 0 &&
        r.bottom <= innerHeight &&
        document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === a
      )
    }),
  )
  const waiting = page.waitForEvent('download')
  await page.tap('#offlineWalk')
  const file = await waiting
  assert.equal(file.suggestedFilename(), 'Titanic-Offline.html')
  const path = join(dir, file.suggestedFilename())
  await file.saveAs(path)
  assert.ok((await stat(path)).size < 1200000)
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    window.offlineClips = new Set()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      const pending = play.call(this)
      const url = this.src
      pending.then(
        () => {
          if (url.startsWith('data:audio/mpeg;')) window.offlineClips.add(url)
        },
        () => {},
      )
      return pending
    }
  })
  await page.goto(pathToFileURL(path).href)
  await page.setViewportSize({ width: 393, height: 852 })
  assert.equal(await page.getAttribute('#offlineBoard iframe', 'srcdoc'), null)
  await page.tap('#offlineRescue')
  const board = page.frameLocator('#offlineBoard iframe')
  await board.locator('#map svg').first().waitFor()
  await board.locator('#rush').tap()
  const time = await board.locator('#clock').innerText()
  await page.tap('#offlineBoard form button')
  await page.tap('#offlineRescue')
  assert.equal(await board.locator('#clock').innerText(), time)
  for (let i = 1; i < 7; i++) await board.locator(i < 4 ? '#rush' : '#act').tap()
  assert.match(await board.locator('#story').innerText(), /Nora.*Brief/)
  await board.locator('#launchSearch').tap()
  await board.locator('#seaHint').tap()
  await board.locator('#sea .hint').tap()
  assert.match(await board.locator('#seaStats').innerText(), /^16 /)
  await board.locator('#seaClose').tap()
  await page.tap('#offlineBoard form button')
  for (let i = 1; i <= 5; i++) {
    await page.tap('#stops button:nth-child(' + i + ')')
    assert.ok(
      await page.locator('#scene').evaluate(async (img) => {
        await img.decode()
        return img.naturalWidth > 500 && img.src.startsWith('data:image/jpeg')
      }),
    )
  }
  await page.tap('#passOpen')
  assert.ok(await page.isHidden('#offlineWalk'))
  await page.locator('#passList button').first().tap()
  await page.tap('#windHint')
  await page.tap('#windKeys .suggest')
  assert.ok(await page.isEnabled('#windUndo'))
  await page.tap('#windClose')
  for (const [index, control] of ['#places button', '#quiet', '[data-turn="45"]', '#bow'].entries()) {
    await page.tap('#passOpen')
    await page
      .locator('#passList button')
      .nth(index + 1)
      .tap()
    await page.locator(control).first().tap()
    await page.keyboard.press('Escape')
  }
  await page.tap('#quiz')
  for (let i = 1; i <= 5; i++) {
    await page.waitForFunction((n) => window.offlineClips.size === n, i)
    await page.locator('#answers button').first().tap()
    await page.tap('#advance')
  }
  assert.match(await page.innerText('#soundStatus'), /von 5/)
  assert.deepEqual(errors, [])
  assert.deepEqual(network, [])
  console.log(
    'Downloaded standalone HTML, five pictures, five minigames and five sound clips without network OK',
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
