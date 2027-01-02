/**
 * Photographs the ship for the pages without 3D and writes public/bilder/<id>-<width>.{avif,webp,jpg}.
 *   BROWSER=msedge node tools/pictures.mjs [--port 5188] [--q 3] [--out public/bilder] [--png DIR] [id …] [id=destination …]
 * Needs the dev server. Without ids all pictures of the list are taken; a room that does not exist yet is
 * reported and its old picture stays. AVIF is encoded by macOS (sips), WebP and JPEG by the browser.
 */
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Everything the pages show. `to`: destination of src/play/travel.ts; `at`: moved from there by [forward, right] metres, `pitch` in degrees, `alone`: nobody in the picture. The places of the clues in src/pages/bilder/stops.ts belong to these views. */
export const PICTURES = [
  { id: 'stairs', to: 'stair', pitch: 7 },
  { id: 'dining', to: 'dining', at: [1.1, 1.1], pitch: -5 },
  { id: 'wireless', to: 'wireless' },
  { id: 'bridge', to: 'wheel', at: [-0.7, 0], pitch: -7, alone: true },
  { id: 'boat', to: 'boat' },
]
export const WIDTHS = [800, 1600]
const QUALITY = { avif: [46, 42], webp: [0.72, 0.66], jpeg: [0.7, 0.62] }

const a = process.argv.slice(2), opt = { port: '5188', q: '3', out: 'public/bilder', png: '' }, want = []
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else want.push(a[i])
const list = want.length ? want.map(w => { const [id, to] = w.split('='); return PICTURES.find(p => p.id === id && !to) ?? { id, to: to ?? id } }) : PICTURES
mkdirSync(opt.out, { recursive: true })
if (opt.png) mkdirSync(opt.png, { recursive: true })
const tmp = mkdtempSync(join(tmpdir(), 'bilder-'))
const browser = await chromium.launch({ channel: process.env.BROWSER || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const missing = []
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } }), press = await browser.newPage()
  page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 300)))
  await page.goto(`http://127.0.0.1:${opt.port}/?q=${opt.q}&time=day&play=walk`)
  await page.waitForFunction(() => window.titanic?.ready && window.titanic.mode === 'walk', null, { timeout: 90000 })
  await page.addStyleTag({ content: '#hud,#fade,#bar,#menu,dialog{display:none!important}' })
  await page.waitForTimeout(2500)
  for (const p of list) {
    try {
      await page.evaluate(async ({ to, pitch, at: [forward, right] = [0, 0], alone }) => {
        const t = window.titanic, { player, people } = t.ctx
        player.camera = null
        await t.arrive(to)
        const { x, z } = player.dir
        player.pos.x += x * forward - z * right; player.pos.z += z * forward + x * right
        if (pitch !== undefined) player.pitch = (pitch * Math.PI) / 180
        for (const p of people.list ?? []) p.visible = !alone
      }, p)
    } catch (e) { missing.push(p.id); console.log('–', p.id, 'fehlt:', e.message.split('\n')[0].slice(0, 160)); continue }
    await page.waitForTimeout(1800)
    const png = await page.screenshot()
    if (opt.png) writeFileSync(join(opt.png, p.id + '.png'), png)
    const sizes = []
    for (const [i, w] of WIDTHS.entries()) {
      const made = await press.evaluate(async ([src, w, webp, jpeg]) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + src
        await image.decode()
        const c = document.createElement('canvas'), x = c.getContext('2d')
        c.width = w; c.height = (w * 3) / 4
        x.imageSmoothingQuality = 'high'
        x.drawImage(image, 0, 0, c.width, c.height)
        return [c.toDataURL('image/png'), c.toDataURL('image/webp', webp), c.toDataURL('image/jpeg', jpeg)].map(u => u.split(',')[1])
      }, [png.toString('base64'), w, QUALITY.webp[i], QUALITY.jpeg[i]])
      const [raw, webp, jpg] = made.map(s => Buffer.from(s, 'base64')), file = join(opt.out, `${p.id}-${w}`)
      writeFileSync(join(tmp, 'a.png'), raw); writeFileSync(file + '.webp', webp); writeFileSync(file + '.jpg', jpg)
      execFileSync('sips', ['-s', 'format', 'avif', '-s', 'formatOptions', String(QUALITY.avif[i]), join(tmp, 'a.png'), '--out', file + '.avif'], { stdio: 'pipe' })
      sizes.push(w + ': ' + [readFileSync(file + '.avif'), webp, jpg].map(b => Math.round(b.length / 1024)).join('/'))
    }
    console.log('✓', p.id, '· KB avif/webp/jpg', sizes.join(' · '))
  }
} finally { await browser.close(); rmSync(tmp, { recursive: true, force: true }) }
if (missing.length) console.log('Noch nicht vorhanden:', missing.join(', '))
