import * as T from 'three'

// Shared by everything that turns many small pieces into one mesh.

const blank = new T.MeshStandardMaterial()
const images = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'] as const

export type Paint = {
  key: string
  tint: T.Color
  u: number
  v: number
  pictured: boolean
  roughness: number
  metalness: number
}

// Paints that differ only in colour and gloss, or in how often the same picture
// repeats, can share one material: colour and gloss go into the vertices and
// the repeats into their texture coordinates. Nothing for a material with more to it.
export function paintOf(m: T.Material, coloured = false): Paint | undefined {
  if (
    m.type !== 'MeshStandardMaterial' ||
    !(m instanceof T.MeshStandardMaterial) ||
    m.aoMap ||
    m.alphaMap ||
    m.lightMap ||
    m.displacementMap ||
    m.envMap ||
    (m.vertexColors && !coloured) ||
    m.transparent ||
    m.alphaTest ||
    !m.visible
  )
    return
  // A shader of its own has to say which family it belongs to.
  const own = m.onBeforeCompile !== blank.onBeforeCompile
  if (own && !m.userData.finish) return
  if (!own && m.emissive.getHex()) return
  let picture = '',
    u = 1,
    v = 1
  for (const [i, name] of images.entries()) {
    const t = m[name]
    if (!t) continue
    if (t.offset.x || t.offset.y || t.rotation || t.channel || !t.matrixAutoUpdate) return
    const id = [t.source.uuid, t.wrapS, t.wrapT, t.anisotropy, t.colorSpace, t.flipY].join()
    if (!picture) {
      u = t.repeat.x
      v = t.repeat.y
      picture = id
    } else if (!picture.startsWith(id) || t.repeat.x !== u || t.repeat.y !== v) return
    picture += '+' + i
  }
  const key = [
    own ? m.userData.finish + m.customProgramCacheKey() : '',
    picture,
    m.emissive.getHex(),
    m.emissiveIntensity,
    m.bumpScale,
    m.normalScale.x,
    m.side,
    m.shadowSide,
    m.flatShading,
    m.envMapIntensity,
    m.polygonOffset && m.polygonOffsetFactor,
    m.depthWrite,
    m.fog,
  ].join('/')
  return { key, tint: m.color, u, v, pictured: !!picture, roughness: m.roughness, metalness: m.metalness }
}

const shared = new Map<string, T.MeshStandardMaterial>()
export function sharedPaint(key: string, source: T.MeshStandardMaterial) {
  let m = shared.get(key)
  if (m) return m
  shared.set(key, (m = source.clone()))
  const own = source.onBeforeCompile
  m.onBeforeCompile = (shader, renderer) => {
    own.call(source, shader, renderer)
    shader.vertexShader =
      'attribute vec2 gloss; varying vec2 vGloss;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGloss = gloss;')
    shader.fragmentShader =
      'varying vec2 vGloss;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor *= vGloss.x;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\n metalnessFactor *= vGloss.y;',
        )
  }
  m.customProgramCacheKey = () => source.customProgramCacheKey() + '-joined'
  m.roughness = m.metalness = 1
  m.color.set(0xffffff)
  m.vertexColors = true
  let single: T.Texture | undefined
  for (const name of images) {
    const t = m[name]
    if (!t) continue
    if (!single) {
      single = t.clone()
      single.repeat.set(1, 1)
      single.needsUpdate = true
    }
    m[name] = single
  }
  return m
}

// Once a shape is on the graphics chip, the page needs no copy of its own.
// If the context is lost, stillLife() joins everything anew.
export function handOver(g: T.BufferGeometry) {
  for (const attribute of Object.values(g.attributes))
    if (attribute instanceof T.BufferAttribute)
      attribute.onUpload(() => (attribute.array = new Float32Array(0)))
}

export const corners = (g: T.BufferGeometry) => g.index?.count ?? g.attributes.position.count

// One copy of a shape, placed by the matrix at `at` in `matrices`.
export type Piece = {
  geometry: T.BufferGeometry
  matrices: ArrayLike<number>
  at: number
  paint?: Paint
}

// Plain numbers of an attribute. Asking it for one after the other is slow.
export function numbers(a: T.BufferAttribute | T.InterleavedBufferAttribute, width: number) {
  if (!('isInterleavedBufferAttribute' in a) && !a.normalized && a.itemSize === width) return a.array
  const list = new Float32Array(a.count * width)
  for (let i = 0; i < a.count; i++) for (let c = 0; c < width; c++) list[i * width + c] = a.getComponent(i, c)
  return list
}
const place = new T.Matrix4()
export function join(pieces: Piece[], tinted: boolean) {
  const work = joinSlowly(pieces, tinted)
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
  }
}
// The same in small steps, for use while the visitor is walking.
export function* joinSlowly(pieces: Piece[], tinted: boolean): Generator<void, T.BufferGeometry> {
  let step = 0
  let vertices = 0,
    indices = 0
  for (const { geometry: g } of pieces) {
    vertices += g.attributes.position.count
    indices += corners(g)
  }
  const pictured = !tinted || pieces.some(({ paint }) => paint!.pictured)
  const position = new Float32Array(vertices * 3),
    normal = new Int16Array(vertices * 4),
    uv = pictured ? new Float32Array(vertices * 2) : undefined,
    color = tinted ? new Uint16Array(vertices * 4).fill(65535) : undefined,
    gloss = tinted ? new Uint16Array(vertices * 2) : undefined,
    index = new (vertices < 65536 ? Uint16Array : Uint32Array)(indices)
  let v = 0,
    n = 0
  for (const { geometry: g, matrices, at, paint } of pieces) {
    const size = g.attributes.position.count,
      p = numbers(g.attributes.position, 3),
      q = numbers(g.attributes.normal, 3),
      w = uv && g.attributes.uv && numbers(g.attributes.uv, 2),
      from = g.index?.array,
      length = corners(g)
    const tint = paint?.tint,
      repeatU = paint?.u ?? 1,
      repeatV = paint?.v ?? 1
    if ((step += size) > 800) {
      step = 0
      yield
    }
    // Another join may have run in between.
    const e = place.fromArray(matrices as number[], at).elements
    const a = 1 / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1),
      b = 1 / (e[4] ** 2 + e[5] ** 2 + e[6] ** 2 || 1),
      c = 1 / (e[8] ** 2 + e[9] ** 2 + e[10] ** 2 || 1)
    for (let j = 0; j < length; j++) index[n++] = v + (from ? from[j] : j)
    const red = tint ? Math.min(1, tint.r) * 65535 : 0,
      green = tint ? Math.min(1, tint.g) * 65535 : 0,
      blue = tint ? Math.min(1, tint.b) * 65535 : 0,
      rough = paint ? paint.roughness * 65535 : 0,
      metal = paint ? paint.metalness * 65535 : 0
    for (let j = 0; j < size; j++, v++) {
      const x = p[j * 3],
        y = p[j * 3 + 1],
        z = p[j * 3 + 2]
      position[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
      position[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      position[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      // As three.js turns the normals of repeated pieces.
      const s = q[j * 3] * a,
        t = q[j * 3 + 1] * b,
        u = q[j * 3 + 2] * c
      const nx = e[0] * s + e[4] * t + e[8] * u,
        ny = e[1] * s + e[5] * t + e[9] * u,
        nz = e[2] * s + e[6] * t + e[10] * u
      const k = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      normal[v * 4] = nx * k
      normal[v * 4 + 1] = ny * k
      normal[v * 4 + 2] = nz * k
      if (uv && w) {
        uv[v * 2] = w[j * 2] * repeatU
        uv[v * 2 + 1] = w[j * 2 + 1] * repeatV
      }
      if (color && tint) {
        color[v * 4] = red
        color[v * 4 + 1] = green
        color[v * 4 + 2] = blue
        gloss![v * 2] = rough
        gloss![v * 2 + 1] = metal
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  if (color) g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  if (gloss) g.setAttribute('gloss', new T.BufferAttribute(gloss, 2, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  yield
  const box = new T.Box3().setFromArray(position)
  yield
  const { center } = (g.boundingSphere = box.getBoundingSphere(new T.Sphere()))
  let far = 0
  for (let i = 0; i < position.length; i += 3)
    far = Math.max(
      far,
      (position[i] - center.x) ** 2 + (position[i + 1] - center.y) ** 2 + (position[i + 2] - center.z) ** 2,
    )
  g.boundingSphere.radius = Math.sqrt(far)
  return g
}
