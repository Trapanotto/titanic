/**
 * Measures everything that can be heard, without ears: every cue, step, place and piece is rendered
 * through the real engine in an OfflineAudioContext; then the start is watched on a slow page.
 *   node tools/audio-check.mjs                 table and checks
 *   node tools/audio-check.mjs bell lounge     only names containing one of these words, no start test
 *   node tools/audio-check.mjs --png <dir>     also spectrograms (logarithmic 40 Hz..20 kHz, 80 dB) with envelopes
 */
import { chromium } from 'playwright-core'
import { build } from 'vite'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const args = process.argv.slice(2), pi = args.indexOf('--png'), png = pi < 0 ? null : resolve(args.splice(pi, 2)[1] ?? 'audio-png'), only = args, began = performance.now()
const root = resolve(import.meta.dirname, '..'), dir = await mkdtemp(join(tmpdir(), 'titanic-audio-'))

// The same bundle as on the site, with its own small page.
const ENTRY = `
import { Sound } from '/src/play/sound.ts'
import { shared } from '/src/core/materials.ts'
const I = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])
const ctx = o => ({ q: { tier: o.tier ?? 2 }, camera: { matrixWorld: { elements: I } }, player: { camera: null, frozen: false }, sea: { speed: o.speed ?? 1 }, sky: { time: o.time ?? 'dusk' },
  world: { ship: { matrixWorld: { elements: I } }, current: o.zone ?? 'hall1', only: null, annex: o.mood ? { id: o.id ?? 'x', mood: o.mood } : null, pose: { trim: o.trim ?? 0, heel: 0, sink: 0 }, zoneAt() { return this.current } } })
window.A = { Sound, ctx, shared, load: async () => { const e = await import('/src/play/sound-engine.ts'), b = await import('/src/play/sound-bank.ts'), c = await import('/src/play/sound-cues.ts'); return { Engine: e.Engine, Bank: b.Bank, clips: c.clips } } }
`
const out = await build({
  root, configFile: false, logLevel: 'error', base: './', publicDir: false,
  plugins: [{ name: 'entry', resolveId: id => (id === 'virtual:audio' ? '\0audio' : null), load: id => (id === '\0audio' ? ENTRY : null) }],
  build: { outDir: dir, emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input: 'virtual:audio', output: { entryFileNames: 'main.js' } } },
})
const files = (Array.isArray(out) ? out : [out]).flatMap(o => o.output), size = s => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB, ${(gzipSync(s).length / 1024).toFixed(1)} KB compressed`
for (const f of files) if (/worker/.test(f.fileName)) console.log(`workshop (worker)  ${size(f.code ?? f.source)}`)
const mine = files.flatMap(f => Object.entries(f.modules ?? {})).filter(([m]) => /play\/(sound|synth)/.test(m)).reduce((a, [, m]) => a + (m.code ?? ''), '')
console.log(`engine, unminified  ${size(mine)}; recordings 0 KB`)

const server = createServer(async (q, r) => {
  if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><button>start</button><script type="module" src="/main.js"></script>')
  try { const f = await readFile(join(dir, q.url.split('?')[0])); r.writeHead(200, { 'content-type': extname(q.url) === '.js' ? 'text/javascript' : 'application/octet-stream' }).end(f) } catch { r.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required'] })

/** In the page: everything that measures. */
function tools() {
  const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t } } } }
  const N = 2048, power = (d, s) => { const re = new Float64Array(N), im = new Float64Array(N); for (let k = 0; k < N; k++) re[k] = (d[s + k] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N)); fft(re, im); return re.map((v, k) => v * v + im[k] ** 2) }
  window.measure = (buf, skip = 0) => {
    const r = buf.sampleRate, l = buf.getChannelData(0), q = buf.getChannelData(1), from = Math.floor(skip * r)
    let peak = 0, e = 0, el = 0, er = 0, bad = 0
    for (let i = from; i < l.length; i++) { if (!Number.isFinite(l[i])) bad++; peak = Math.max(peak, Math.abs(l[i]), Math.abs(q[i])); el += l[i] ** 2; er += q[i] ** 2 }
    e = (el + er) / 2
    let on = from, end = l.length - 1
    while (on < end && Math.abs(l[on]) + Math.abs(q[on]) < peak * 0.1) on++
    while (end > on && Math.abs(l[end]) + Math.abs(q[end]) < peak * 0.02) end--
    let a = 0, b = 0
    for (let s = on; s < end; s += N * 2) { const p = power(l, s); for (let k = 1; k < N / 2; k++) { a += p[k] * k * r / N; b += p[k] } }
    return { dur: (end - on) / r, onset: on / r - skip, peak, rms: 10 * Math.log10(e / (l.length - from) + 1e-12), centroid: a / (b || 1), side: 10 * Math.log10((er + 1e-12) / (el + 1e-12)), bad }
  }
  window.picture = list => {
    const w = 620, h = 200, c = document.createElement('canvas'), x = c.getContext('2d')
    c.width = 2 * w; c.height = Math.ceil(list.length / 2) * (h + 50); x.fillRect(0, 0, c.width, c.height)
    list.forEach(({ name, buf }, n) => {
      const X = (n % 2) * w + 34, Y = Math.floor(n / 2) * (h + 50) + 14, W = w - 44, r = buf.sampleRate, d = buf.getChannelData(0), im = x.createImageData(W, h), col = []
      let top = 1e-9
      for (let i = 0; i < W; i++) { const p = power(d, Math.floor(i / W * d.length) - N / 2); col.push(p); for (let k = 2; k < N / 2; k++) top = Math.max(top, p[k]) }
      for (let i = 0; i < W; i++) for (let y = 0; y < h; y++) { const f = v => 40 * 500 ** (1 - v / h), k = Math.floor(f(y) * N / r), z = Math.max(k + 1, Math.floor(f(y - 1) * N / r)); let v = 0; for (let j = k; j < z && j < N / 2; j++) v = Math.max(v, col[i][j]); const u = Math.max(0, 1 + Math.log10(v / top + 1e-12) / 8); im.data.set([255 * Math.min(1, u * 1.6 - 0.2), 255 * Math.max(0, u * 1.7 - 0.7), 255 * (u < 0.5 ? u : Math.max(0, 1.2 - u)), 255], (y * W + i) * 4) }
      x.putImageData(im, X, Y); x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText(`${name}  ${buf.duration.toFixed(1)} s`, X, Y - 3)
      for (const f of [100, 1000, 10000]) x.fillText(f < 1000 ? f : f / 1000 + 'k', X - 26, Y + h * (1 - Math.log(f / 40) / Math.log(500)) + 4)
      x.fillStyle = '#7cf'
      for (let i = 0; i < W; i++) { let m = 0; for (let k = Math.floor(i / W * d.length); k < (i + 1) / W * d.length; k++) m = Math.max(m, Math.abs(d[k])); x.fillRect(X + i, Y + h + 30 - 26 * m, 1, 26 * m + 0.5) }
      x.fillStyle = '#000'
    })
    return c.toDataURL('image/png')
  }
}
async function render({ kind, name, opts, png }) {
  const R = 48000, { Engine, Bank, clips } = (window.L ??= await window.A.load()), bank = (window.bank ??= new Bank(new OfflineAudioContext(2, 1, R), 3))
  const secs = kind === 'cue' ? opts.secs ?? 5 : kind === 'step' ? 2.8 : kind === 'bed' ? 9 : 34, oc = new OfflineAudioContext(2, secs * R, R), e = new Engine(oc, 2, bank), ctx = window.A.ctx(opts)
  e.master.gain.value = 1; e.listen(ctx)
  let names = []
  if (kind === 'cue') { names = name === 'key' ? ['piano@' + (opts.grid ?? 60)] : clips(name); await Promise.all(names.map(n => bank.get(n))); e.play(name, opts) }
  else if (kind === 'step') names = ['step-' + name]
  else if (kind === 'bed') names = ['white', 'pink', 'wander', 'surf', 'pistons', 'furnace', 'murmur', 'pool', 'bustle']
  else { await e.band.prepare(name); e.music(name, { volume: 1 }); await new Promise(r => setTimeout(r, 20)) }
  await Promise.all(names.map(n => bank.get(n)))
  const Q = 128 / R, at = s => Math.ceil(s / Q) * Q
  if (kind === 'bed') { ctx.sound = null; e.sfx.gain.value = 0; for (let s = 0; s < secs - 0.2; s += 0.13) void oc.suspend(at(s)).then(() => { e.update(0.13, ctx, false); oc.resume() }) }
  if (kind === 'step') for (let s = 0; s < 2.4; s += 0.5) void oc.suspend(at(s)).then(() => { e.step(name); oc.resume() })
  if (kind === 'piece') for (let s = 0; s < secs - 0.6; s += 0.5) void oc.suspend(at(s)).then(() => { for (const a of e.acts) a.update(); oc.resume() })
  const buf = await oc.startRendering(), m = window.measure(buf, kind === 'bed' ? 4 : 0)
  if (kind === 'piece') names = e.band.score(name).names
  m.made = names.reduce((a, n) => a + (bank.times[n] ?? 0), 0)
  if (png) (window.shots ??= []).push({ name: kind + ' ' + name, buf })
  return m
}

const L = { secs: 7 }, jobs = [
  ...Object.entries({ bell: L, impact: { secs: 14 }, creak: 0, whistle: L, rocket: { secs: 7 }, morse: 0, dash: 0, splash: 0, door: 0, paper: 0, valve: 0, china: 0, snap: 0, chime: L, lift: L, telegraph: 0, coal: 0, firedoor: 0, stamp: 0, typewriter: 0, sack: 0, hoist: 0, water: 0, dive: 0, swim: 0, oar: 0, ball: 0, bike: 0, rower: 0, horse: 0, dog: 0, cat: 0, gull: 0, top: 0, page: 0, steamhiss: 0, click: { secs: 1 }, success: 0, key: { note: 'C4' } }).map(([name, o]) => ({ kind: 'cue', name, opts: o || {} })),
  { kind: 'cue', name: 'door', label: 'door, 3 m to the left', opts: { x: -3, y: 0, z: 0 } }, { kind: 'cue', name: 'bell', label: 'bell, 60 m to the right', opts: { x: 60, y: 0, z: 0, secs: 7 } },
  ...['wood', 'carpet', 'iron', 'tile', 'water'].map(name => ({ kind: 'step', name, opts: {} })),
  ...['deck', 'stair', 'lounge', 'dining', 'radio', 'bridge', 'boiler'].map(name => ({ kind: 'bed', name, opts: { zone: name } })),
  ...['hall', 'salon', 'work', 'water', 'engine', 'veranda'].map(name => ({ kind: 'bed', name, opts: { zone: 'annex', mood: name } })), { kind: 'bed', name: 'hold', opts: { zone: 'hall9', id: 'hall9', mood: 'work' } },
  { kind: 'bed', name: 'deck', label: 'deck, night, stopped', opts: { zone: 'deck', speed: 0, time: 'night' } }, { kind: 'bed', name: 'engine', label: 'engine, half speed', opts: { zone: 'annex', mood: 'engine', speed: 0.4 } },
  ...['waltz', 'hymn', 'elegy'].map(name => ({ kind: 'piece', name, opts: {} })),
].filter(j => !only.length || only.some(w => `${j.kind} ${j.label ?? j.name}`.includes(w)))
const problems = []
try {
  const page = await browser.newPage()
  page.on('pageerror', e => problems.push(e.message)); page.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && problems.push(m.text()))
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.waitForFunction(() => window.A); await page.evaluate(tools)
  console.log('\n' + 'sound'.padEnd(32) + ['length s', 'onset ms', 'peak', 'RMS dB', 'centroid', 'made ms'].map(h => h.padStart(10)).join(''))
  for (const j of jobs) {
    const m = await page.evaluate(render, { ...j, png: !!png }), name = `${j.kind} ${j.label ?? j.name}`
    console.log(name.padEnd(32) + [m.dur.toFixed(2), (m.onset * 1000).toFixed(0), m.peak.toFixed(3), m.rms.toFixed(1), m.centroid.toFixed(0), m.made.toFixed(0)].map(v => v.padStart(10)).join(''))
    if (m.bad) problems.push(`${name}: ${m.bad} broken samples`)
    if (m.peak > 0.98) problems.push(`${name}: clips (${m.peak.toFixed(3)})`)
    if (m.peak < (j.kind === 'bed' ? 0.002 : 0.01)) problems.push(`${name}: silent`)
    if (j.kind === 'cue' && m.onset > (['top', 'rocket'].includes(j.name) ? 4 : 0.5)) problems.push(`${name}: starts late (${m.onset.toFixed(2)} s)`)
    if (j.opts.x < 0 && m.side > -3 || j.opts.x > 0 && m.side < 3) problems.push(`${name}: not where it should be (${m.side.toFixed(1)} dB)`)
  }
  if (png) {
    await mkdir(png, { recursive: true })
    const n = await page.evaluate(() => window.shots.length)
    for (let i = 0; i < n; i += 14) await writeFile(join(png, `audio-${i / 14 + 1}.png`), Buffer.from((await page.evaluate(i => window.picture(window.shots.slice(i, i + 14)), i)).split(',')[1], 'base64'))
    console.log(`\nspectrograms in ${png}`)
  }
  await page.close()

  // ---- start and a walk through loud places, main thread four times slower -----------------
  if (!only.length) {
    // The very first AudioContext of a browser opens the sound device; that is the browser's own time.
    const p = await browser.newPage(), cdp = await p.context().newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    console.log(`\nopening the sound device, once per browser: ${await p.evaluate(() => { const t = performance.now(); new AudioContext(); return Math.round(performance.now() - t) })} ms`)
  }
  if (!only.length) for (const tier of [0, 2]) {
    const p = await browser.newPage(), cdp = await p.context().newCDPSession(p)
    p.on('pageerror', e => problems.push(e.message))
    let bytes = 0
    await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => (bytes += e.encodedDataLength))
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForFunction(() => window.A); await p.waitForTimeout(300)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await p.evaluate(tier => {
      const s = (window.s = new window.A.Sound()), c = window.A.ctx({ tier, zone: 'deck', time: 'day' }), t0 = performance.now()
      window.log = []; window.slow = 0
      new PerformanceObserver(l => { for (const e of l.getEntries()) window.log.push([Math.round(e.startTime - t0), Math.round(e.duration)]) }).observe({ entryTypes: ['longtask'] })
      const plan = [[2, () => s.play('door', { x: 2, y: 0, z: 0 })], [2.5, () => (c.world.current = 'stair')], [3, () => s.play('bell')], [4, () => (c.world.current = 'lounge')], [7, () => (c.world.current = 'boiler')], [8, () => { c.world.annex = { id: 'x', mood: 'engine' }; c.world.current = 'x' }], [9, () => s.play('impact')], [9.5, () => s.tone(true)], [9.8, () => s.tone(false)], [10, () => s.music('hymn')]]
      let last = t0, foot = 0
      const frame = now => { const dt = (now - last) / 1000, t = (now - t0) / 1000, a = performance.now(); last = now; while (plan.length && plan[0][0] < t) plan.shift()[1](); if ((foot -= dt) < 0) { foot = 0.5; s.step('wood') } s.update(Math.max(0.001, dt), c); window.slow = Math.max(window.slow, performance.now() - a); window.first ??= s.engine?.bank.peek('surf') && Math.round(now - t0); requestAnimationFrame(frame) }
      document.querySelector('button').onclick = () => { s.ctx = c; s.unlock(); requestAnimationFrame(frame) }
    }, tier)
    await p.click('button'); await p.waitForTimeout(14000)
    const r = await p.evaluate(() => ({ log: window.log, slow: window.slow, first: window.first, state: window.s.ac.state, n: Object.keys(window.s.engine.bank.times).length, ms: Object.values(window.s.engine.bank.times).reduce((a, b) => a + b, 0), act: window.s.engine.act?.piece }))
    console.log(`\nquality ${tier}, CPU 4x slower: longest audio frame ${r.slow.toFixed(1)} ms, tasks over 50 ms: ${r.log.length ? r.log.map(([t, d]) => `${d} ms at ${t}`).join(', ') : 'none'}; sea heard after ${r.first} ms, ${r.n} sounds made in ${r.ms.toFixed(0)} ms; ${(bytes / 1024).toFixed(0)} KB loaded in all (uncompressed, with page)`)
    if (r.log.length) problems.push(`quality ${tier}: main thread blocked`)
    if (r.state !== 'running' || r.act !== 'hymn') problems.push(`quality ${tier}: sound did not start (${r.state}, ${r.act})`)
    await p.close()
  }
} finally { await browser.close(); server.close(); await rm(dir, { recursive: true, force: true }) }
console.log(`\n${((performance.now() - began) / 1000).toFixed(0)} s. ${problems.length ? 'PROBLEMS\n  ' + problems.join('\n  ') : 'All fine.'}`)
process.exit(problems.length ? 1 : 0)
