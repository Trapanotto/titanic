import { webkit, chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  const files = []
  p.on('request', (r) => files.push(r.url()))
  p.setDefaultTimeout(6000)
  const url = process.env.URL || 'http://127.0.0.1:4188/'
  await p.goto(url)
  await p.waitForSelector('#pictureWalk')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [393, 852],
    [852, 393],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width, height })
    for (const selector of [
      '#pictureWalk',
      '#quickRescue',
      '#entryHelp',
      '#home [data-action=tour]',
      '#home [data-action=travel]',
    ]) {
      assert.ok(
        await p.locator(selector).evaluate((e) => {
          const r = e.getBoundingClientRect()
          return (
            r.height >= 44 &&
            r.top >= 0 &&
            r.bottom <= innerHeight &&
            e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        }),
        width + ' ' + selector,
      )
    }
  }
  await p.tap('#pictureWalk')
  await p.waitForSelector('#scene')
  await p.tap('#hint')
  await p.tap('#hint')
  await p.tap('header a')
  await p.waitForSelector('#pictureWalk em')
  assert.equal(await p.innerText('#pictureWalk em'), '1/5 Spuren')
  await p.tap('#quickRescue')
  await p.waitForSelector('#map svg')
  assert.ok(!files.some((u) => /assets\/(main|voyage|nightScene)-/.test(u)))
  await p.tap('#rush')
  await p.goBack()
  await p.waitForSelector('#quickRescue em:text("1 Zug")')
  await p.tap('#quickRescue')
  await p.waitForSelector('#act:text("Brief")')
  await p.goto(url)
  await p.route('**/assets/main-*.js', (r) => r.abort())
  await p.tap('#home [data-action=tour]')
  await p.tap('#quickFallback a[href="./bilder.html"]')
  await p.waitForSelector('#scene')
  assert.match(await p.innerText('#score'), /^1/)
  await p.unroute('**/assets/main-*.js')
  await p.evaluate(() =>
    localStorage.setItem(
      'titanic.1912.view',
      JSON.stringify({
        id: 'wireless',
        key: '0-63',
        tier: 0,
        label: 'Morsetaste',
        x: -0.37,
        z: 0.332,
        yaw: -0.086,
        pitch: -0.698,
      }),
    ),
  )
  await p.goto(url)
  await p.waitForSelector('#continue:visible')
  for (const [width, height] of [
    [568, 320],
    [393, 701],
    [393, 852],
    [852, 393],
  ]) {
    await p.setViewportSize({ width, height })
    assert.ok(
      await p.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('#home a, #home button'))
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width && r.height)
        return buttons.every(
          (r, i) =>
            r.top >= 0 &&
            r.bottom <= innerHeight &&
            buttons
              .slice(i + 1)
              .every((b) => b.left >= r.right || b.right <= r.left || b.top >= r.bottom || b.bottom <= r.top),
        )
      }),
      String(width) + 'x' + height,
    )
  }
  console.log('Both mobile shortcuts launch without 3D on first visit')
} finally {
  await browser.close()
}
