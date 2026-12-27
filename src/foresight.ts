import * as T from 'three'

// A landing further down, the people in the next saloon or a figure drawn more
// simply from afar appear in the middle of a walk. Each may need a program of
// its own, and linking one on first use freezes the picture for a third of a
// second. So everything that belongs to the place but is out of sight is handed
// to the driver beforehand, a little per picture, with the lights and target of
// a real one. Nobody waits for it.
export function foresee(renderer: T.WebGLRenderer, place: () => { root: T.Object3D; key: string } | undefined) {
  const draw = renderer.render
  const size = new T.Vector2()
  type Pass = { key: string; list: T.Object3D[]; next: number; seen: Set<string>; looked: number }
  const passes = new Map<string, Pass>()
  const named = (node: T.Object3D, m: T.Material) => {
    const mesh = node as T.InstancedMesh & T.SkinnedMesh,
      g = mesh.geometry
    return [
      m.id,
      +!!mesh.isInstancedMesh + 2 * +!!mesh.instanceColor + 4 * +!!mesh.isSkinnedMesh + 8 * +mesh.receiveShadow,
      Object.keys(g.attributes).join(),
      Object.keys(g.morphAttributes).join(),
    ].join('|')
  }
  function gather(pass: Pass, root: T.Object3D) {
    pass.list = []
    pass.next = 0
    root.traverse((node) => {
      const mesh = node as T.Mesh
      if (!mesh.isMesh || !mesh.geometry) return
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const name = named(node, m)
        if (pass.seen.has(name)) continue
        pass.seen.add(name)
        pass.list.push(node)
      }
    })
  }
  function work(scene: T.Scene, camera: T.Camera) {
    const target = renderer.getRenderTarget() as (T.WebGLRenderTarget & { isWebGLCubeRenderTarget?: boolean }) | null
    const around = !!target?.isWebGLCubeRenderTarget
    if (target && !around && target.width !== renderer.getDrawingBufferSize(size).x) return
    const here = place()
    if (!here || !here.root.visible) return
    const name = around ? 'around' : 'ahead',
      now = performance.now()
    let pass = passes.get(name)
    if (!pass || pass.key !== here.key)
      passes.set(name, (pass = { key: here.key, list: [], next: 0, seen: new Set(), looked: -1e4 }))
    if (pass.next >= pass.list.length) {
      // Furniture and further decks are built on the way.
      if (now - pass.looked < 700) return
      pass.looked = now
      gather(pass, here.root)
      if (!pass.list.length) return
    }
    const { list } = pass
    const count = () => renderer.info.programs?.length ?? 0
    const known = count()
    const batch = new T.Group()
    batch.traverse = (visit) => {
      while (pass.next < list.length && count() === known && performance.now() - now < 2.5) visit(list[pass.next++])
    }
    renderer.compile(batch, camera, scene)
  }
  renderer.render = (scene, camera) => {
    if (camera instanceof T.PerspectiveCamera && scene instanceof T.Scene && !scene.overrideMaterial) work(scene, camera)
    draw.call(renderer, scene, camera)
  }
}
