import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  const images = []
  p.on('request', (r) => {
    if (r.url().includes('/rundgang/')) images.push(r.url())
  })
  await p.addInitScript(() => {
    const synth = new EventTarget()
    synth.getVoices = () => [
      { lang: 'de-DE', localService: false },
      { lang: 'de-CH', localService: true },
    ]
    synth.speak = (line) => {
      window.line = line
    }
    synth.cancel = () => {
      window.line = null
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(text) {
          this.text = text
        }
      },
    })
  })
  const offline = process.argv.includes('--offline')
  if (offline) {
    await p.context().setOffline(true)
    await p.goto(new URL('../dist/Titanic-Offline.html', import.meta.url).href)
  } else await p.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#trailOpen')
  await p.tap('#trailChoices button:text("Funkraum")')
  assert.match(await p.innerText('#trailFeedback'), /Teller/)
  assert.equal(images.length, offline ? 0 : 1)
  await p.tap('#trailListen')
  assert.equal(await p.evaluate(() => window.line.lang), 'de-CH')
  assert.match(await p.evaluate(() => window.line.text), /Bleistift/)
  for (const title of ['Speisesaal', 'Kommandobrücke', 'Funkraum', 'An der Reling']) {
    await p.tap('#trailChoices button:text("' + title + '")')
    assert.equal(await p.innerText('h1'), title)
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [393, 852],
    ]) {
      await p.setViewportSize({ width, height })
      assert.ok(
        await p
          .locator('#trail')
          .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
        title + ' ' + width,
      )
    }
    assert.ok(await p.evaluate(() => !window.line))
    await p.tap('#trailListen')
    await p.locator('#scene').evaluate((img) => img.decode())
    await p.tap('#trailClose')
    await p.waitForFunction(() => !window.line)
    await p.tap('#trailOpen')
    assert.ok((await p.innerText('#trailTitle')).includes(title))
  }
  assert.equal(images.length, offline ? 0 : 5)
  await p.reload()
  assert.match(await p.innerText('#trailOpen'), /✓/)
  await p.tap('#trailOpen')
  assert.match(await p.innerText('#trailFeedback'), /zurückgebracht/)
  await p.tap('#trailChoices button:text("Postkarte")')
  const card = p.locator('#sketchbook canvas')
  // Canvas rasterization can change slightly when the browser switches to CPU readback.
  const snapshot = () =>
    card.evaluate((c) => {
      const pixels = c.getContext('2d').getImageData(0, 0, 960, 600).data
      let red = 0,
        blue = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] === 179 && pixels[i + 1] === 44 && pixels[i + 2] === 34) red++
        if (pixels[i] === 23 && pixels[i + 1] === 86 && pixels[i + 2] === 132) blue++
      }
      return Number(red > 4) + 2 * Number(blue > 100)
    })
  const empty = await snapshot()
  await card.tap()
  const dot = await snapshot()
  assert.equal(empty, 0)
  assert.equal(dot, 1)
  await p.tap('[data-ink]:text("Blau")')
  const box = await card.boundingBox()
  await p.mouse.move(box.x + 30, box.y + 30)
  await p.mouse.down()
  await p.mouse.move(box.x + 110, box.y + 70, { steps: 10 })
  await p.mouse.up()
  const drawn = await snapshot()
  assert.equal(drawn, 3)
  await p.tap('#sketchUndo')
  assert.ok((await snapshot()) === dot)
  await p.tap('#sketchRedo')
  assert.ok((await snapshot()) === drawn)
  for (const [width, height] of [
    [568, 320],
    [852, 393],
    [320, 568],
    [393, 852],
  ]) {
    await p.setViewportSize({ width, height })
    assert.ok(
      await p
        .locator('#sketchbook')
        .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
      'Card overflow ' + width + 'x' + height,
    )
    assert.equal(await snapshot(), drawn)
  }
  await p.reload()
  await p.tap('#trailOpen')
  await p.tap('#trailChoices button:text("Postkarte")')
  assert.ok((await snapshot()) === drawn)
  await p.tap('#sketchUndo')
  assert.ok((await snapshot()) === dot)
  await card.tap({ position: { x: 60, y: 45 } })
  assert.ok(await p.isDisabled('#sketchRedo'))
  const download = p.waitForEvent('download')
  await p.tap('#sketchSave')
  const file = await download
  assert.equal(file.suggestedFilename(), 'Titanic-Postkarte.png')
  const png = await readFile(await file.path())
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16), 960)
  assert.equal(png.readUInt32BE(20), 600)
  assert.ok(png.equals(Buffer.from(await card.evaluate((c) => c.toDataURL().split(',')[1]), 'base64')))
  await file.delete()
  await p.tap('#sketchClose')
  await p.tap('#trailChoices button:text("Von vorn")')
  assert.match(await p.innerText('#trailTitle'), /Freitreppe/)
  assert.match(await p.innerText('#score'), /^0/)
  await p.evaluate(() => {
    window.speechSynthesis.speak = () => {
      throw new Error('Voice unavailable')
    }
  })
  await p.tap('#trailListen')
  assert.match(await p.innerText('#trailFeedback'), /nicht verfügbar/)
  await p.evaluate(() => {
    window.speechSynthesis.getVoices = () => [{ lang: 'de-DE', localService: false }]
    window.speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  assert.ok(await p.isHidden('#trailListen'))
  await p.tap('#trailChoices button:text("Speisesaal")')
  assert.match(await p.innerText('#trailTitle'), /Speisesaal/)
  console.log('Pencil trail, hint, return, five pictures, sketch restoration, PNG export and replay OK')
} finally {
  await browser.close()
}
