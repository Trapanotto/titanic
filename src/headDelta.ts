// Positions, UVs and triangle indices are stored as unsigned 16-bit words.
// Subtracting neighbours makes the frequent small steps compressible in gzip.
// Uint16Array wraps in both directions, including jumps across zero.
type Part = { count: number; indices: number; p: number; uv: number; i: number }

export function transformHead(file: ArrayBuffer, from: number, parts: Record<string, Part>, encode: boolean) {
  function transform(offset: number, count: number, stride: number) {
    const words = new Uint16Array(file, from + offset, count * stride)
    if (encode) {
      for (let i = words.length - 1; i >= stride; i--) words[i] -= words[i - stride]
    } else {
      for (let i = stride; i < words.length; i++) words[i] += words[i - stride]
    }
  }
  for (const part of Object.values(parts)) {
    transform(part.p, part.count, 3)
    transform(part.uv, part.count, 2)
    transform(part.i, part.indices, 1)
  }
}
