import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await webkit.launch()
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 393, height: 852 },
  })
  page.setDefaultTimeout(6000)
  const files = []
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createStereoPanner
    const oscillator = AudioContext.prototype.createOscillator
    AudioContext.prototype.createStereoPanner = function () {
      window.lastPan = create.call(this)
      return window.lastPan
    }
    AudioContext.prototype.createOscillator = function () {
      window.lastSignal = oscillator.call(this)
      return window.lastSignal
    }
  })
  page.on('request', (r) => files.push(r.url()))
  const base = process.env.URL || 'http://127.0.0.1:4188/'
  await page.goto(base)
  await page.tap('#entryHelp')
  await page.tap('[data-interest=night]')
  await page.tap('#entryPreview a[href="./rettung.html"]')
  await page.waitForSelector('#map svg')
  const bytes = await page.evaluate(() =>
    performance.getEntriesByType('resource').reduce((total, entry) => total + entry.decodedBodySize, 0),
  )
  assert.ok(bytes > 0 && bytes < 60000, 'Map resource bytes: ' + bytes)
  console.log('Map game resources', bytes)
  await page.tap('header a')
  await page.waitForSelector('#late')
  await page.tap('a[href="./rettung.html"]')
  await page.waitForSelector('#map svg')
  assert.equal(await page.innerText('#clock'), '01:50:00')
  await page.setViewportSize({ width: 852, height: 393 })
  const arrival = (await page.innerText('#rush')).split(' · ').at(-1)
  await page.tap('#rush')
  assert.equal(await page.innerText('#clock'), arrival)
  await page.tap('#skip')
  await page.setViewportSize({ width: 393, height: 852 })
  await page.reload()
  assert.match(await page.innerText('#act'), /Glocke/)
  await page.tap('#undo')
  assert.match(await page.innerText('#act'), /Brief/)
  await page.tap('#undo')
  assert.equal(await page.innerText('#clock'), '01:50:00')
  assert.equal(await page.isDisabled('#undo'), true)
  for (let i = 0; i < 7; i++) await page.tap(i < 4 ? '#rush' : '#act')
  assert.match(await page.innerText('#story'), /Boot.*Nora.*Brief/)
  await page.tap('#launchSearch')
  assert.equal(await page.locator('#sea [data-kind=light]').count(), 3)
  await page.tap('#seaFog')
  assert.equal(await page.locator('#sea [data-kind=light]').count(), 0)
  await page.tap('#seaListen')
  assert.match(await page.innerText('#seaStory'), /4 nach oben/)
  assert.equal(await page.evaluate(() => window.lastPan.pan.value), 0)
  async function checkLayout() {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [852, 393],
      [393, 852],
    ]) {
      await page.setViewportSize({ width, height })
      assert.ok(
        await page
          .locator('#search')
          .evaluate(
            (dialog) =>
              dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight,
          ),
        String(width),
      )
    }
  }
  await checkLayout()
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp')
  assert.equal(await page.locator('#sea [data-kind=light]').count(), 1)
  await page.keyboard.press('ArrowUp')
  await page.tap('#seaListen')
  assert.match(await page.innerText('#seaStory'), /3 nach rechts/)
  assert.ok(await page.evaluate(() => window.lastPan.pan.value > 0.8 && window.lastSignal.type === 'sine'))
  assert.match(await page.innerText('#seaStats'), /^13 .*1 \/ 3/)
  await page.tap('#seaReset')
  await page.tap('#seaHint')
  assert.match(await page.innerText('#seaStory'), /3 von 3/)
  await page.tap('#sea .hint')
  assert.equal(await page.locator('#sea .hint').count(), 0)
  await page.reload()
  await page.tap('#launchSearch')
  assert.match(await page.innerText('#seaStats'), /^16 /)
  assert.equal(await page.getAttribute('#seaFog', 'aria-pressed'), 'true')
  await page.tap('#seaReset')
  for (const index of [18, 12, 6, 0, 1, 2, 8, 14, 15, 21, 15, 16, 17, 11, 5]) {
    await page.locator('#sea button').nth(index).tap()
    if (index === 17) {
      await page.tap('#seaListen')
      assert.match(await page.innerText('#seaStory'), /Nebelhorn.*2 nach oben/)
      assert.equal(await page.evaluate(() => window.lastSignal.type), 'triangle')
    }
  }
  assert.match(await page.innerText('#seaStory'), /Alle drei/)
  await page.tap('#seaUndo')
  await page.keyboard.press('ArrowUp')
  assert.match(await page.innerText('#seaStory'), /Alle drei/)
  assert.ok(await page.isDisabled('#seaListen'))
  await checkLayout()
  await page.tap('#seaChart')
  assert.match(await page.innerText('#seaStats'), /^13 /)
  await page.tap('#seaHint')
  assert.match(await page.innerText('#seaStory'), /E5 → E4/)
  assert.equal(await page.locator('#sea .landing').getAttribute('aria-label'), 'Wasser · E4')
  await page.locator('#sea button').nth(28).tap()
  assert.match(await page.innerText('#seaStory'), /Strömung.*E5.*E4/)
  assert.ok(await page.locator('#sea button').nth(28).isDisabled())
  assert.equal(await page.locator('#sea .landing').count(), 0)
  await page.reload()
  await page.tap('#launchSearch')
  assert.equal(await page.innerText('#seaTitle'), 'Strömung')
  await page.tap('#seaListen')
  await checkLayout()
  assert.match(await page.innerText('#seaStats'), /^12 .*1 \/ 3/)
  assert.equal(await page.locator('#sea button').nth(22).getAttribute('data-kind'), 'boat')
  await page.tap('#seaUndo')
  assert.match(await page.innerText('#seaStats'), /^13 .*0 \/ 3/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const index of [28, 16, 17, 5, 4, 3, 9, 8, 13, 6, 0]) {
    await page.locator('#sea button').nth(index).tap()
  }
  assert.match(await page.innerText('#seaStory'), /Alle drei/)
  assert.match(await page.innerText('#seaStats'), /^2 /)
  await checkLayout()
  await page.tap('#seaChart')
  assert.equal(await page.innerText('#seaTitle'), 'Treibeis')
  await checkLayout()
  await page.locator('#sea button').nth(26).tap()
  assert.ok(await page.locator('#sea button').nth(20).isDisabled())
  await page.tap('#sea [data-kind=boat]')
  assert.match(await page.innerText('#seaStory'), /wartest.*C4/)
  assert.ok(await page.locator('#sea button').nth(20).isEnabled())
  await page.reload()
  await page.tap('#launchSearch')
  assert.match(await page.innerText('#seaStats'), /^21 Züge/)
  await page.tap('#seaUndo')
  assert.ok(await page.locator('#sea button').nth(20).isDisabled())
  await page.keyboard.press('w')
  assert.ok(await page.locator('#sea button').nth(20).isEnabled())
  await page.tap('#seaReset')
  let waits = 0
  for (let move = 0; move < 19; move++) {
    await page.tap('#seaHint')
    if ((await page.locator('#sea .hint').getAttribute('data-kind')) === 'boat') {
      assert.match(await page.innerText('#seaStory'), /Warte im Boot/)
      assert.match(await page.innerText('#seaControls'), /W zum Warten/)
      waits++
    }
    await page.tap('#sea .hint')
  }
  assert.equal(waits, 1)
  await page.tap('#seaReplay')
  await checkLayout()
  assert.match(await page.innerText('#seaStats'), /Zug 0 \/ 19/)
  await page.tap('#seaPlay')
  await page.waitForFunction(() => document.querySelector('#seaTime').valueAsNumber > 0)
  await page.tap('#seaPlay')
  assert.equal(await page.innerText('#seaPlay'), 'Abspielen')
  await page.tap('#seaNext')
  await page.tap('#seaPrev')
  await page.locator('#seaTime').focus()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowLeft')
  await page.tap('#seaPlay')
  await page.waitForFunction(() => document.querySelector('#seaTime').value === '19')
  assert.equal(await page.innerText('#seaPlay'), 'Abspielen')
  assert.match(await page.innerText('#seaStory'), /Schiff erreicht/)
  assert.ok((await page.locator('#sea .trail').count()) > 10)
  await page.tap('#seaPlay')
  assert.equal(await page.inputValue('#seaTime'), '0')
  await page.tap('#seaReturn')
  assert.equal(await page.innerText('#seaPlay'), 'Abspielen')
  assert.match(await page.innerText('#seaStory'), /Alle drei/)
  await page.tap('#seaChart')
  assert.match(await page.innerText('#seaControls'), /Nachbarfeld/)
  assert.match(await page.innerText('#seaStats'), /^17 /)
  await page.tap('#seaListen')
  await page.tap('#seaClose')
  await page.waitForFunction(() => window.lastSignal.context.state === 'closed')
  await page.tap('#undo')
  assert.ok(await page.isHidden('#launchSearch'))
  assert.match(await page.innerText('#act'), /Ins Boot/)
  await page.tap('#act')
  await page.tap('#act')
  for (let i = 0; i < 6; i++) await page.tap('#act')
  assert.match(await page.innerText('#story'), /abgelegt/)
  await page.tap('#act')
  await page.tap('#act')
  await page.tap('#skip')
  await page.tap('#act')
  await page.tap('#skip')
  await page.tap('#act')
  await page.tap('#act')
  assert.equal(await page.innerText('#story'), 'Du bist im Boot.')
  assert.ok(!files.some((path) => /assets\/(nightScene|rockets|voyage|main)-/.test(path)))
  await page.tap('#launchSearch')
  assert.match(await page.innerText('#seaStats'), /^17 /)
  for (const index of [18, 12, 6, 0, 1, 2, 8, 14, 15, 16, 17, 16]) {
    await page.locator('#sea button').nth(index).tap()
  }
  await page.tap('#seaListen')
  assert.match(await page.innerText('#seaStory'), /1 nach links/)
  assert.ok(await page.evaluate(() => window.lastPan.pan.value < -0.8))
  await page.tap('#seaClose')
  await page.waitForFunction(() => window.lastSignal.context.state === 'closed')
  await page.evaluate(() => {
    window.AudioContext = undefined
  })
  await page.tap('#launchSearch')
  await page.tap('#seaListen')
  assert.match(await page.innerText('#seaStory'), /1 nach links/)
  await page.tap('#seaFog')
  assert.ok(await page.isHidden('#seaListen'))
  assert.equal(await page.locator('#sea [data-kind=light]').count(), 1)
  // Running out of strokes also unlocks replay. Reloading during review must preserve the last move.
  for (const index of [15, 16, 15, 14, 15]) await page.locator('#sea button').nth(index).tap()
  await page.tap('#seaReplay')
  await page.locator('#seaTime').press('End')
  assert.match(await page.innerText('#seaStory'), /Keine Kraft mehr/)
  await page.tap('#seaPlay')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  assert.equal(await page.innerText('#seaPlay'), 'Abspielen')
  await page.reload()
  await page.tap('#launchSearch')
  assert.match(await page.innerText('#seaStats'), /^0 /)
  await page.tap('#seaUndo')
  assert.match(await page.innerText('#seaStats'), /^1 /)
  assert.ok(await page.isHidden('#seaReplay'))
  assert.deepEqual(errors, [])
  console.log('Mobile map game, full rescue, failure and short route without 3D OK')
} finally {
  await browser.close()
}
