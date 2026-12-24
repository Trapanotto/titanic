import * as T from 'three'

// Three.js draws solid things in the order of their materials. Neighbouring
// materials often use different programs, and every change of program loads
// all lamps of the room into it again. Drawn program by program, a room needs
// that only a few times.
type Item = {
  id: number
  groupOrder: number
  renderOrder: number
  z: number
  material: T.Material
  materialVariant: number
}
export function programOrder(renderer: T.WebGLRenderer) {
  // By material id. A material may get another program with other lamps, so
  // the list is started afresh now and then.
  let programs: number[] = [],
    asked = 0
  const { properties } = renderer as unknown as {
    properties: { get: (m: T.Material) => { currentProgram?: { id: number } } }
  }
  const program = (m: T.Material) => (programs[m.id] ??= properties.get(m).currentProgram?.id ?? -1)
  renderer.setOpaqueSort(((a: Item, b: Item) => {
    if (++asked > 40000) {
      asked = 0
      programs = []
    }
    return (
      a.groupOrder - b.groupOrder ||
      a.renderOrder - b.renderOrder ||
      program(a.material) - program(b.material) ||
      a.material.id - b.material.id ||
      a.materialVariant - b.materialVariant ||
      a.z - b.z ||
      a.id - b.id
    )
  }) as unknown as Parameters<T.WebGLRenderer['setOpaqueSort']>[0])
}
