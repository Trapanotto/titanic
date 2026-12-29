import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { albumArchive } from '../src/nightArchive.ts'

const picture = async (key) => ({
  blob: new Blob([String(key)]),
  title: 'Meer & Licht <strong>Test</strong>',
})
test('Archive preserves filenames and order, escaping all captions in the offline gallery', async () => {
  const progress = []
  const zip = await albumArchive([9, 3], picture, (n) => progress.push(n), new AbortController().signal)
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  assert.deepEqual(progress, [1, 2])
  const page = new TextDecoder().decode(files['Fotoalbum.html'])
  assert.match(page, /Meer &amp; Licht &lt;strong&gt;Test&lt;\/strong&gt;/)
  assert.doesNotMatch(page, /<script|https?:/i)
  assert.ok(page.indexOf('9.png') < page.indexOf('3.png'))
  assert.equal(new TextDecoder().decode(files['Titanic-Album-9.png']), '9')
})
test('Cancelling stops further reads and invalid file identifiers are rejected', async () => {
  const job = new AbortController()
  const reads = []
  await assert.rejects(
    albumArchive(
      [1, 2],
      async (key) => {
        reads.push(key)
        return picture(key)
      },
      () => job.abort(),
      job.signal,
    ),
    { name: 'AbortError' },
  )
  assert.deepEqual(reads, [1])
  await assert.rejects(
    albumArchive(['../bad'], picture, () => {}, new AbortController().signal),
    /Invalid photo ID/,
  )
})
