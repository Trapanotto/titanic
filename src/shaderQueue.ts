import * as T from 'three'

type Linked = { isReady?: () => boolean }
const programs = (renderer: T.WebGLRenderer) => (renderer.info.programs ?? []) as unknown as Linked[]

// Submit the visible scene for parallel compilation. Everything visible below `whole` is included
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

function submitting(renderer: T.WebGLRenderer, whole: () => T.Object3D) {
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
    whole().traverseVisible((node) => void inside.add(node))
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
