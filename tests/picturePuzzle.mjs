import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  const images = []
  p.on('request', (r) => {
    if (r.url().includes('/rundgang/')) images.push(r.url())
  })
  const offline = process.argv.includes('--offline')
  if (offline) {
    await p.context().setOffline(true)
    await p.goto(new URL('../dist/Titanic-Offline.html', import.meta.url).href)
  } else await p.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  const tiles = p.locator('#pieces button')
  const order = () =>
    tiles.evaluateAll((nodes) =>
      nodes.map((el) => Number(el.getAttribute('aria-label').match(/Teil (\d+)/)[1]) - 1),
    )
  assert.equal(await tiles.count(), 0)
  await p.tap('#puzzleOpen')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [852, 393],
    [393, 852],
  ]) {
    await p.setViewportSize({ width, height })
    await p.selectOption('#puzzleSize', '4')
    assert.ok(
      await tiles.evaluateAll((nodes) =>
        nodes.every((el) => {
          const rect = el.getBoundingClientRect()
          return rect.width >= 44 && rect.height >= 44
        }),
      ),
    )
    assert.ok(
      await p
        .locator('#puzzle')
        .evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth),
      String(width),
    )
  }
  await p.selectOption('#puzzleSize', '3')
  const first = await order()
  assert.ok(first.every((x, i) => x !== i))
  await tiles.nth(1).tap()
  await tiles.nth(0).tap()
  await p.tap('#puzzleUndo')
  assert.deepEqual(await order(), first)
  await p.tap('#puzzlePreview')
  assert.equal(await p.locator('#pieces button:enabled').count(), 0)
  await p.tap('#puzzlePreview')
  for (let i = 0; i < 9; i++) {
    const a = await order()
    if (a[i] !== i) {
      await tiles.nth(i).tap()
      await tiles.nth(a.indexOf(i)).tap()
    }
  }
  assert.match(await p.innerText('#puzzleInfo'), /vollendet/)
  assert.equal(images.length, offline ? 0 : 1)
  await p.tap('#puzzleClose')
  await p.tap('#next')
  await p.tap('#puzzleOpen')
  assert.match(await p.innerText('#puzzleTitle'), /Speisesaal/)
  await p.tap('#puzzleClose')
  await p.tap('#back')
  await p.tap('#puzzleOpen')
  assert.match(await p.innerText('#puzzleInfo'), /vollendet/)
  await p.selectOption('#puzzleSize', '4')
  assert.equal(await tiles.count(), 16)
  const expert = await order()
  await tiles.nth(0).tap()
  await tiles.nth(4).tap()
  const progress = await order()
  await p.reload()
  await p.tap('#puzzleOpen')
  assert.deepEqual(await order(), progress)
  await p.tap('#puzzleUndo')
  assert.deepEqual(await order(), expert)
  await tiles.nth(0).focus()
  await p.keyboard.press('Enter')
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Space')
  assert.deepEqual(await order(), progress)
  await p.selectOption('#puzzleSize', '2')
  assert.equal(await tiles.count(), 4)
  for (let i = 0; i < 4; i++) {
    const a = await order()
    if (a[i] !== i) {
      await tiles.nth(i).tap()
      await tiles.nth(a.indexOf(i)).tap()
    }
  }
  assert.match(await p.innerText('#puzzleInfo'), /vollendet/)
  await p.tap('#puzzleMix')
  assert.ok((await order()).every((x, i) => x !== i))
  await p.selectOption('#puzzleSize', '3')
  assert.match(await p.innerText('#puzzleInfo'), /vollendet/)
  console.log('Mobile puzzle, undo, preview, solve and independent scenes OK')
} finally {
  await browser.close()
}
