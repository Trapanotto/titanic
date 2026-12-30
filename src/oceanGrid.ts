import * as T from 'three'

// The water shader uses world coordinates for its texture lookups. Build
// directly into the final buffers without a UV grid or temporary JS arrays.
export function oceanGrid(compact: boolean) {
  const columns = compact ? 193 : 386
  const rows = compact ? 141 : 282
  const stride = columns + 1
  const count = stride * (rows + 1)
  const positions = new Float32Array(count * 3)
  const normals = new Uint8Array(count * 3)
  const Index = count <= 65535 ? Uint16Array : Uint32Array
  const indices = new Index(columns * rows * 6)

  // Preserve the original Float32 plane coordinates before concentrating
  // vertices near the hull. Each column and row needs just one power.
  for (let i = 0; i <= columns; i++) {
    const x = Math.fround(i * (8200 / columns) - 4100) / 4100
    positions[i * 3] = x * (175 + 3925 * x ** 6)
  }
  let offset = 0
  for (let j = 0; j <= rows; j++) {
    const z = Math.fround(4100 - j * (8200 / rows)) / 4100
    const y = z * (98 + 4002 * z ** 6)
    for (let i = 0; i <= columns; i++) {
      const a = j * stride + i
      positions[a * 3] = positions[i * 3]
      positions[a * 3 + 1] = y
      normals[a * 3 + 2] = 255
      if (j === rows || i === columns) continue
      const b = a + stride
      indices[offset++] = a
      indices[offset++] = b
      indices[offset++] = a + 1
      indices[offset++] = b
      indices[offset++] = b + 1
      indices[offset++] = a + 1
    }
  }
  const grid = new T.BufferGeometry()
  grid.setAttribute('position', new T.BufferAttribute(positions, 3))
  grid.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
  grid.setIndex(new T.BufferAttribute(indices, 1))
  return grid
}
