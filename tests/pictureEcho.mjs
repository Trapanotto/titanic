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
  await page.evaluate(() => {
    window.cues = []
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
  await pads.nth((first[0] + 1) % 5).tap()
  assert.match(await page.innerText('#echoStatus'), /Versuch/)
  await page.tap('#echoMute')
  await page.evaluate(() => (window.cues = []))
  let previous = first
  for (let size = 2; size <= 5; size++) {
    await page.tap('#echoPlay')
    const sequence = await read()
    assert.equal(sequence.length, size)
    assert.deepEqual(sequence.slice(0, previous.length), previous)
    for (const i of sequence) await pads.nth(i).tap()
    await page.evaluate(() => (window.cues = []))
    previous = sequence
  }
  assert.match(await page.innerText('#echoStatus'), /geschafft/)
  await page.tap('#echoPlay')
  await page.tap('#echoClose')
  assert.ok(await page.isVisible('#quizTitle'))
  assert.deepEqual(errors, [])
  console.log('Bordecho, retry, silent play, four stages and return OK')
} finally {
  await browser.close()
}
