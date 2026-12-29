import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 750 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(8000)
  for (const id of ['library', 'deck', 'boat']) {
    await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
    await p.uncheck('#sound')
    await p.selectOption('#pace', '30')
    await p.tap('#shortScenes summary')
    assert.equal(await p.locator('#sceneList svg').count(), 3)
    if (id === 'boat') {
      assert.match(await p.innerText('#sceneCount'), /2 \/ 3/)
      assert.ok(await p.isVisible('#done-deck'))
      assert.ok(await p.isVisible('#done-library'))
    }
    if (id === 'boat' && process.env.STARTS_FRAME)
      await p.locator('#shortScenes').screenshot({ path: process.env.STARTS_FRAME })
    await p.tap('#scene-' + id)
    await p.waitForSelector('#pause:visible')
    if (id === 'library') {
      await p.tap('#readBook')
      await p.waitForSelector('#guestBook[open]')
      for (const [i, name] of ['Nora', 'Paul', 'Lina'].entries())
        await p.locator('#bookChoices select').nth(i).selectOption(name)
      await p.tap('#bookCheck')
      await p.tap('#bookResume')
    } else if (id === 'deck') {
      await p.tap('#glasses')
      await p.tap('#horizon')
      await p.waitForSelector('#sighting:text("Dampfer gesichtet")')
      await p.tap('#lower')
    } else {
      await p.tap('#skip:text("Zum Ablegen")')
      await p.waitForSelector('#signal:visible')
      await p.tap('#skip:text("Zum Rudern")')
      for (let i = 0; i < 6; i++) {
        await p.tap('#use:enabled:text("Rudern")')
        await p.waitForSelector('#use:disabled')
      }
      await p.waitForSelector('#dawnOpen:visible')
      assert.match(await p.innerText('#sceneProgress'), /3 \/ 3/)
      await p.reload()
      await p.tap('#shortScenes summary')
      assert.equal(await p.locator('#sceneList small:visible').count(), 3)
      break
    }
    await p.tap('#pause')
    assert.ok(await p.isVisible('#chapters'))
    console.log(id, 'OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
