import { readFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { transformHead } from '../../src/headDelta.ts'

export function packHead(bytes) {
  const raw = gunzipSync(bytes)
  const from = 4 + raw.readUInt32LE(0)
  const { parts } = JSON.parse(raw.toString('utf8', 4, from))
  const file = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
  transformHead(file, from, parts, true)
  return gzipSync(new Uint8Array(file), { level: 9 })
}

// Old clients still read the original names. Only new builds request the
// separate delta files, and progress uses their actual compressed sizes.
export function deltaHeads() {
  const files = new Map()
  const sizes = {}
  return {
    name: 'titanic-delta-heads',
    apply: 'build',
    config() {
      for (const kind of ['light', 'head']) {
        for (let i = 0; i < 7; i++) {
          const name = kind + i + '.bin'
          const source = packHead(readFileSync('public/heads/' + name))
          files.set('heads/delta/' + name, source)
          sizes['heads/' + name] = source.length
        }
      }
      return { define: { __HEAD_DELTA_SIZES__: JSON.stringify(sizes) } }
    },
    buildStart() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
