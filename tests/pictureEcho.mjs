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
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (process.argv.includes('--offline')) {
    await page.context().setOffline(true)
    await page.goto(new URL('../dist/Titanic-Offline.html', import.meta.url).href)
  } else await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#quiz')
  for (const [width, height] of [
    [568, 320],
    [320, 568],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await page
        .locator('dialog[open]')
        .evaluate((d) => d.clientHeight >= d.scrollHeight && d.clientWidth >= d.scrollWidth),
    )
  }
  await page.evaluate(() => {
    window.cues = []
    window.started = 0
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      return play.call(this).then(() => {
        window.started++
      })
    }
    const pads = [...document.querySelectorAll('#echoPads button')]
    new MutationObserver(() => {
      const lit = pads.findIndex((p) => p.classList.contains('flash'))
      if (lit !== -1 && pads[lit].disabled) window.cues.push(lit)
    }).observe(document.querySelector('#echoPads'), {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    })
  })
  await page.tap('#echoOpen')
  const pads = page.locator('#echoPads button')
  async function read() {
    await page.waitForSelector('#echoPads button:enabled')
    return page.evaluate(() => window.cues.splice(0))
  }
  const first = await read()
  assert.equal(first.length, 2)
  assert.equal(await page.evaluate(() => window.started), 2)
  await pads.nth((first[0] + 1) % 5).tap()
  assert.match(await page.innerText('#echoStatus'), /Versuch/)
  await page.tap('#echoMute')
  await page.evaluate(() => (window.cues = []))
  const started = await page.evaluate(() => window.started)
  await page.setViewportSize({ width: 568, height: 320 })
  const reverse = !process.argv.includes('--forward')
  let previous = first
  for (let size = 2; size <= 5; size++) {
    await page.tap(reverse && size === 2 ? '#echoReverse' : '#echoPlay')
    assert.ok(
      await page
        .locator('#echo')
        .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
    )
    const sequence = await read()
    assert.equal(sequence.length, size)
    assert.deepEqual(sequence.slice(0, previous.length), previous)
    assert.match(await page.innerText('#echoStatus'), reverse ? /rückwärts/ : /derselben/)
    for (const i of reverse ? [...sequence].reverse() : sequence) await pads.nth(i).tap()
    await page.evaluate(() => (window.cues = []))
    previous = sequence
  }
  assert.match(await page.innerText('#echoStatus'), /geschafft! Ein Fehlversuch/)
  assert.equal(await page.evaluate(() => window.started), started)
  await page.tap('#echoPlay')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  assert.match(await page.innerText('#echoStatus'), /Pausiert/)
  assert.equal(await page.locator('#echoPads .flash').count(), 0)
  await page.tap('#echoPlay')
  assert.equal(await page.locator('#echoPads .flash').count(), 1)
  await page.tap('#echoClose')
  assert.equal(await page.locator('#echoPads .flash').count(), 0)
  assert.ok(await page.isVisible('#quizTitle'))
  assert.deepEqual(errors, [])
  console.log('Bordecho, playback, retry, direction, silent play, four stages and return OK')
} finally {
  await browser.close()
}
