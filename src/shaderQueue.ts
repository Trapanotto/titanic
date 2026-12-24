import * as T from 'three'

// Linking a program blocks the page only when it is first used. Drivers
// translate many programs side by side if all of them are submitted before
// that. This runs a sequence of draws which submits what each picture needs
// and draws nothing, with the lights and render target active at that moment.
export async function submitOnly(renderer: T.WebGLRenderer, sequence: () => Promise<void>) {
  const restore = submitting(renderer)
  try {
    await sequence()
  } finally {
    restore()
  }
}

type Linked = { isReady?: () => boolean }
const programs = (renderer: T.WebGLRenderer) => (renderer.info.programs ?? []) as unknown as Linked[]

// The same for a single picture. Everything visible below `whole` is included
// even where the camera does not look yet, since visitors turn round. Returns
// a question to ask before drawing: has the driver finished?
export function submitPicture(renderer: T.WebGLRenderer, whole: () => T.Object3D, picture: () => void) {
  const known = new Set(programs(renderer))
  const restore = submitting(renderer, whole)
  try {
    picture()
  } finally {
    restore()
  }
  let waiting = programs(renderer).filter((program) => !known.has(program))
  const limit = performance.now() + 20000
  return () => {
    waiting = waiting.filter((program) => program.isReady && !program.isReady())
    return !waiting.length || performance.now() > limit
  }
}

function submitting(renderer: T.WebGLRenderer, whole?: () => T.Object3D) {
  const draw = renderer.render
  const frustum = new T.Frustum(),
    view = new T.Matrix4()
  renderer.render = (scene, camera) => {
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld()
    if (!camera.parent && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    // The same selection as a real picture: anything hidden, on another
    // layer or out of view would only add variants that are never used.
    const nodes: T.Object3D[] = []
    const inside = new Set<T.Object3D>()
    if (whole) whole().traverseVisible((node) => void inside.add(node))
    scene.traverseVisible((node) => {
      if (!(
        node instanceof T.Mesh ||
        node instanceof T.Sprite ||
        node instanceof T.Line ||
        node instanceof T.Points
      ))
        return
      if (!node.layers.test(camera.layers)) return
      if (
        !inside.has(node) &&
        node.frustumCulled &&
        !(node instanceof T.Sprite) &&
        !frustum.intersectsObject(node)
      )
        return
      nodes.push(node)
    })
    // The compiler walks its root. Hand it the flat list: a wrapper made with
    // Object.create would turn every node into a prototype, which the engine
    // stores in a slower form for the rest of the visit.
    const batch = new T.Group()
    batch.traverse = (visit) => nodes.forEach(visit)
    renderer.compile(batch, camera, scene as T.Scene)
  }
  return () => {
    renderer.render = draw
  }
}

// Resolves as soon as the driver has finished. Without the extension every
// program counts as ready and is linked on first use, as before.
export async function programsReady(renderer: T.WebGLRenderer, progress?: (share: number) => void) {
  const waiting = new Set(programs(renderer))
  const total = waiting.size,
    limit = performance.now() + 60000
  while (waiting.size && performance.now() < limit) {
    for (const program of waiting) if (!program.isReady || program.isReady()) waiting.delete(program)
    progress?.(1 - waiting.size / Math.max(1, total))
    if (waiting.size) await new Promise((done) => setTimeout(done, 25))
  }
}
