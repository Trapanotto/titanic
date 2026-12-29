import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.down('d')
  await p.waitForSelector('#inspectTrunk:visible')
  await p.keyboard.up('d')
  await p.tap('#inspectTrunk')
  await p.tap('#trunkCheck')
  assert.match(await p.innerText('#trunkHint'), /klemmt/)
  for (const [i, n] of [2, 1, 3].entries())
    for (let j = 0; j < n; j++) await p.locator('#trunkDials button').nth(i).tap()
  if (process.env.TRUNK_FRAME) await p.locator('#trunk').screenshot({ path: process.env.TRUNK_FRAME })
  await p.tap('#trunkCheck')
  await p.waitForSelector('#trunkPicture:visible')
  for (const [i, note] of [
    [2, 'Klavier'],
    [1, 'Schlepper'],
    [0, 'Mütze'],
  ]) {
    await p.locator('#harbourPrint button').nth(i).tap()
    assert.ok((await p.innerText('#harbourNote')).includes(note))
    assert.equal(await p.locator('#harbourPrint button[aria-pressed=true]').count(), 1)
  }
  if (process.env.HARBOUR_FRAME) await p.locator('#trunk').screenshot({ path: process.env.HARBOUR_FRAME })
  await p.tap('#trunkBack')
  await p.waitForSelector('#pause:visible')
  await p.reload()
  await p.tap('#loadPause')
  await p.waitForSelector('#inspectTrunk:visible')
  await p.keyboard.press('e')
  assert.ok(await p.isVisible('#trunkPicture'))
  assert.ok(await p.isHidden('#trunkPuzzle'))
  assert.equal(await p.locator('#harbourPrint svg').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Trunk discovery, puzzle, touch and checkpoint OK')
} finally {
  await browser.close()
}
