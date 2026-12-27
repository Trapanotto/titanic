import * as T from 'three'

// A landing further down, the people in the next saloon or a figure drawn more
// simply from afar appear in the middle of a walk. Each may need a program of
// its own, and linking one on first use freezes the picture for a third of a
// second. So everything that belongs to the place but is out of sight is handed
// to the driver beforehand, a little per picture, with the lights and target of
// a real one. Nobody waits for it.
export function foresee(
  renderer: T.WebGLRenderer,
  place: () => { root: T.Object3D; key: string } | undefined,
) {
  const draw = renderer.render
  const size = new T.Vector2()
  type Pass = {
    list: T.Object3D[]
    next: number
    seen: Set<string>
    looked: number
    stack: { node: T.Object3D; child: number }[]
  }
  const passes = new Map<string, Pass>()
  let current: string | undefined
  let previous: T.BufferGeometry | undefined
  let previousMaterial: T.Material | T.Material[] | undefined
  let previousFlags = 0
  function collect(pass: Pass, node: T.Object3D) {
    const mesh = node as T.InstancedMesh & T.SkinnedMesh
    if (!mesh.isMesh || !mesh.geometry) return
    const g = mesh.geometry
    const flags =
      +!!mesh.isInstancedMesh +
      2 * +!!mesh.instanceColor +
      4 * +!!mesh.isSkinnedMesh +
      8 * +mesh.receiveShadow
    const materials = mesh.material
    // Repeated instances of a fitting can share both material and geometry.
    // This shortcut lasts only within a synchronous scan slice.
    if (previous === g && previousMaterial === materials && previousFlags === flags) return
    previous = g
    previousMaterial = materials
    previousFlags = flags
    const layout =
      '|' + flags + '|' + Object.keys(g.attributes).join() + '|' + Object.keys(g.morphAttributes).join()
    const count = pass.seen.size
    if (Array.isArray(materials)) {
      for (const m of materials) pass.seen.add(m.id + layout)
    } else pass.seen.add(materials.id + layout)
    // Three compiles all materials when visiting a mesh once.
    if (pass.seen.size === count) return
    pass.list.push(node)
  }
  function gather(pass: Pass, start: number) {
    // Traversal itself can exceed the shader budget in furnished rooms.
    // Keep only the path to the next child, including hidden branches.
    const stack = pass.stack
    for (let n = 0; stack.length && n < 512; n++) {
      if (n && n % 32 === 0 && performance.now() - start >= 0.65) break
      const top = stack[stack.length - 1]
      const node = top.node.children[top.child++]
      if (!node) {
        stack.pop()
        continue
      }
      collect(pass, node)
      if (node.children.length) stack.push({ node, child: 0 })
    }
  }
  function work(scene: T.Scene, camera: T.Camera) {
    const target = renderer.getRenderTarget() as
      (T.WebGLRenderTarget & { isWebGLCubeRenderTarget?: boolean }) | null
    const around = !!target?.isWebGLCubeRenderTarget
    if (target && !around && target.width !== renderer.getDrawingBufferSize(size).x) return
    const here = place()
    if (!here || !here.root.visible) return
    const name = around ? 'around' : 'ahead',
      now = performance.now()
    // Release both traversal stacks on a room or lighting change, even
    // when the new room has no reflection pass.
    if (current !== here.key) {
      current = here.key
      passes.clear()
    }
    let pass = passes.get(name)
    if (!pass) {
      pass = { list: [], next: 0, seen: new Set(), looked: -Infinity, stack: [] }
      passes.set(name, pass)
    }
    if (pass.next >= pass.list.length) {
      // Furniture and further decks are built on the way.
      pass.list.length = pass.next = 0
      if (!pass.stack.length) {
        if (now - pass.looked < 700) return
        pass.stack.push({ node: here.root, child: 0 })
        collect(pass, here.root)
      }
      gather(pass, now)
      previous = previousMaterial = undefined
      if (!pass.stack.length) pass.looked = now
      if (!pass.list.length) return
    }
    const { list } = pass
    const count = () => renderer.info.programs?.length ?? 0
    const known = count()
    const batch = new T.Group()
    batch.traverse = (visit) => {
      while (pass.next < list.length && count() === known && performance.now() - now < 2.5)
        visit(list[pass.next++])
    }
    renderer.compile(batch, camera, scene)
  }
  renderer.render = (scene, camera) => {
    if (camera instanceof T.PerspectiveCamera && scene instanceof T.Scene && !scene.overrideMaterial)
      work(scene, camera)
    draw.call(renderer, scene, camera)
  }
}
