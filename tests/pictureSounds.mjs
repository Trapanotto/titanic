import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  const files = []
  const errors = []
  page.on('request', (r) => files.push(r.url()))
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    window.heard = []
    HTMLMediaElement.prototype.play = function () {
      window.lastClip = this
      const request = play.call(this)
      const name = this.src
      request.then(
        () => window.heard.push(name),
        () => {},
      )
      return request
    }
  })
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(!files.some((url) => url.includes('/audio/')))
  await page.tap('#quiz')
  const matches = {
    Holz: 'Freitreppe',
    Porzellan: 'Speisesaal',
    Papier: 'Funkraum',
    Glocke: 'Brücke',
    Welle: 'Reling',
  }
  const seen = new Set()
  for (let i = 0; i < 5; i++) {
    await page.waitForFunction((count) => window.heard.length === count, i + 1)
    await page.tap('#caption')
    const text = await page.innerText('#soundStatus')
    const word = Object.keys(matches).find((key) => text.includes(key))
    assert.ok(word, text)
    seen.add(word)
    await page.tap('#answers button:text("' + matches[word] + '")')
    assert.match(await page.innerText('#soundStatus'), /^Richtig/)
    await page.tap('#advance')
  }
  assert.equal(seen.size, 5)
  assert.equal(await page.evaluate(() => new Set(window.heard).size), 5)
  assert.match(await page.innerText('#soundStatus'), /5 von 5/)
  await page.tap('#advance')
  assert.equal(await page.isVisible('#practice'), false)
  await page.setViewportSize({ width: 852, height: 393 })
  const missed = new Set()
  for (let i = 0; i < 5; i++) {
    await page.tap('#caption')
    const description = await page.innerText('#soundStatus')
    const word = Object.keys(matches).find((key) => description.includes(key))
    const wrong = i === 1 || i === 3
    if (wrong) missed.add(word)
    const choices = await page.locator('#answers button').allTextContents()
    const choice = choices.findIndex((title) => (title !== matches[word]) === wrong)
    await page.locator('#answers button').nth(choice).tap()
    await page.tap('#advance')
  }
  assert.match(await page.innerText('#soundStatus'), /3 von 5/)
  await page.tap('#practice')
  for (let i = 0; i < 2; i++) {
    assert.match(await page.innerText('#quizTitle'), /Übung .*\/ 2/)
    await page.tap('#caption')
    const text = await page.innerText('#soundStatus')
    const word = Object.keys(matches).find((key) => text.includes(key))
    assert.ok(missed.delete(word))
    await page.tap('#answers button:text("' + matches[word] + '")')
    await page.tap('#advance')
  }
  assert.match(await page.innerText('#soundStatus'), /2 von 2/)
  assert.equal(await page.isVisible('#practice'), false)
  await page.tap('#advance')
  assert.match(await page.innerText('#quizTitle'), /1 \/ 5/)
  await page.tap('form button:first-child')
  await page.waitForSelector('dialog', { state: 'hidden' })
  assert.equal(await page.innerText('#score'), '0 / 5 Spuren')
  assert.ok(files.some((url) => url.includes('/audio/')))
  await page.waitForFunction(() => window.lastClip.paused)
  const blocked = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 568 },
  })
  blocked.setDefaultTimeout(6500)
  await blocked.route('**/audio/**', (route) => route.abort())
  await blocked.goto(page.url())
  await blocked.tap('#quiz')
  await blocked.waitForSelector('#soundStatus:text("Ton nicht verfügbar")')
  await blocked.tap('#answers button:first-child')
  assert.equal(await blocked.isEnabled('#advance'), true)
  await blocked.close()
  const slow = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 568, height: 320 },
  })
  slow.setDefaultTimeout(9000)
  await slow.route('**/audio/**', () => {})
  await slow.goto(page.url())
  await slow.tap('#quiz')
  await slow.waitForSelector('#soundStatus:text("Ton nicht verfügbar")')
  await slow.tap('#listen')
  await slow.tap('#caption')
  assert.doesNotMatch(await slow.innerText('#soundStatus'), /Wo an Bord/)
  await slow.close()
  assert.deepEqual(errors, [])
  console.log('Five mobile sound rounds, captions, scoring, targeted practice, replay and close OK')
} finally {
  await browser.close()
}
