// Repack exactly the vertex and triangle prefixes used by likenesses(true).
// Offsets in the JSON header are relative to the aligned payload.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'

export function lightHead(source) {
  const start = 4 + source.readUInt32LE(0)
  const layout = JSON.parse(source.toString('utf8', 4, start))
  const chunks = []
  let offset = 0
  function copy(at, length) {
    const bytes = source.subarray(start + at, start + at + length)
    if (bytes.length !== length) throw new Error('Incomplete head geometry')
    const position = offset
    const padding = (4 - (length % 4)) % 4
    chunks.push(bytes, Buffer.alloc(padding))
    offset += length + padding
    return position
  }
  for (const part of Object.values(layout.parts)) {
    if (part.light) [part.count, part.indices] = part.light
    part.p = copy(part.p, part.count * 6)
    part.n = copy(part.n, part.count * 4)
    part.uv = copy(part.uv, part.count * 4)
    part.i = copy(part.i, part.indices * 2)
    if (part.t !== undefined) part.t = copy(part.t, part.count * 4)
    for (const [name, at] of Object.entries(part.morph ?? {})) part.morph[name] = copy(at, part.count * 6)
  }
  const json = Buffer.from(JSON.stringify(layout))
  const header = Buffer.alloc(4 + Math.ceil(json.length / 4) * 4, 32)
  header.writeUInt32LE(header.length - 4)
  json.copy(header, 4)
  return Buffer.concat([header, ...chunks])
}

export function packLightHeads() {
  const sizes = {}
  for (let i = 0; i < 7; i++) {
    const source = gunzipSync(readFileSync(`public/heads/head${i}.bin`))
    const file = `heads/light${i}.bin`
    const packed = gzipSync(lightHead(source), { level: 9 })
    writeFileSync('public/' + file, packed)
    sizes[file] = packed.length
  }
  return sizes
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, size] of Object.entries(packLightHeads())) console.log(`  '${name}': ${size},`)
}
