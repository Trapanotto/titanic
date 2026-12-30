import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { chromium, webkit } from 'playwright-core'

// Validate the built client, including the selected file family and the
// restored buffers passed to Three. Both profiles model a four-core laptop.
const browser =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  for (const high of [false, true]) {
    const family = high ? 'head' : 'light'
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 } })
    p.setDefaultTimeout(90000)
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (r.url().endsWith('.bin') && r.url().includes('/heads/'))
        requests.push(new URL(r.url()).pathname.split('/heads/')[1])
    })
    await p.addInitScript((high) => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
      localStorage.setItem('titanic.1912.settings', JSON.stringify({ high, adaptive: false, sound: false }))
      const read = Response.prototype.arrayBuffer
      window.buffers = []
      Response.prototype.arrayBuffer = async function () {
        const file = await read.call(this)
        if (
          file.byteLength > 100000 &&
          new DataView(file).getUint32(0, true) < 16384 &&
          new Uint8Array(file)[4] === 123
        )
          buffers.push(file)
        return file
      }
    }, high)
    await p.goto(process.env.URL || 'http://127.0.0.1:4188/')
    await p.click('#home.preparing [data-action=tour]')
    await p.waitForSelector('#hud:visible')
    await p.waitForSelector('#fitting.show', { state: 'hidden' })
    const names = Array.from({ length: 7 }, (_, i) => family + i + '.bin')
    assert.deepEqual(
      requests.sort(),
      names.map((n) => 'delta/' + n),
    )
    const hashes = await p.evaluate(() =>
      Promise.all(
        window.buffers.map(async (b) =>
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)), (v) =>
            v.toString(16).padStart(2, '0'),
          ).join(''),
        ),
      ),
    )
    for (const name of names) {
      const expected = createHash('sha256')
        .update(gunzipSync(readFileSync('public/heads/' + name)))
        .digest('hex')
      assert.ok(hashes.includes(expected), name)
    }
    assert.deepEqual(errors, [])
    console.log(family, requests.length, 'restored originals')
    await p.close()
  }
} finally {
  await browser.close()
}
