import { readFile } from 'node:fs/promises'
import { webkit, chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (error) => errors.push(error.message))
  if (process.argv.includes('--offline')) {
    await p.context().setOffline(true)
    await p.goto(new URL('../dist/Titanic-Offline.html', import.meta.url).href)
  } else await p.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.match(await p.innerText('#passLabel'), /0\/5/)
  for (const [index, id] of ['clockwork', 'dining', 'radio', 'helm', 'davits'].entries()) {
    await p.tap('#passOpen')
    assert.ok(await p.isHidden('#passSave'))
    assert.equal(await p.locator('#passList .earned').count(), index)
    await p.locator('#passList button').nth(index).tap()
    assert.ok(await p.isVisible('#' + id))
    if (id === 'clockwork') {
      for (const sequence of ['ab', 'abbc', 'aaabcc']) {
        for (const key of sequence) await p.keyboard.press(key)
        if (sequence !== 'aaabcc') await p.tap('#windNext')
      }
    }
    if (id === 'dining') {
      const places = p.locator('#places button')
      for (const plan of [
        ['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo'],
        ['Leo', 'Emil', 'Ada', 'Nora', 'Clara', 'Ben'],
      ]) {
        for (const [i, name] of plan.entries()) {
          const j = (await places.allTextContents()).indexOf(name)
          if (i !== j) {
            await places.nth(i).tap()
            await places.nth(j).tap()
          }
        }
        await p.tap('#checkTable')
        if (plan[0] === 'Ada') await p.tap('#checkTable')
      }
    }
    if (id === 'helm') {
      for (const steps of [9, -11, 6, -13]) {
        for (let n = 0; n < Math.abs(steps); n++)
          await p.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft')
        await p.tap('#helmConfirm')
      }
    }
    if (id === 'davits') {
      for (const moves of [12, 10, 10]) {
        for (let n = 0; n < moves; n++) {
          await p.tap('#fallTip')
          await p.tap('#falls .suggest')
        }
        if ((await p.innerText('#fallNext')) === 'Weiter') await p.tap('#fallNext')
      }
    }
    if (id === 'radio') {
      await p.tap('#quiet')
      for (const word of ['EIS', 'MGY', 'CQD']) {
        for (const letter of word) await p.keyboard.press(letter)
        if (word !== 'CQD') await p.tap('#nextSignal')
      }
    }
    await p.keyboard.press('Escape')
    assert.equal(await p.innerText('#passLabel'), 'Bordpass · ' + (index + 1) + '/5')
  }
  await p.reload()
  assert.match(await p.innerText('#passLabel'), /5\/5/)
  assert.match(await p.innerText('#score'), /^0/)
  await p.tap('#passOpen')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [852, 393],
    [393, 852],
  ]) {
    await p.setViewportSize({ width, height })
    assert.ok(
      await p
        .locator('#pass')
        .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
      String(width),
    )
  }
  assert.equal(await p.locator('#passList .earned').count(), 5)
  const pending = p.waitForEvent('download')
  await p.tap('#passSave')
  const download = await pending
  assert.equal(download.suggestedFilename(), 'Titanic-Bordpass.png')
  const bytes = await readFile(await download.path())
  assert.equal(bytes.readUInt32BE(16), 1200)
  assert.equal(bytes.readUInt32BE(20), 760)
  assert.ok(bytes.length > 15000)
  if (process.env.PREVIEW) await download.saveAs(process.env.PREVIEW)
  assert.deepEqual(errors, [])
  console.log('Pass navigation, stamp persistence and independent picture progress OK')
} finally {
  await browser.close()
}
