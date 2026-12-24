import * as T from 'three'

// Three.js works out the position of everything in the scene for each picture,
// including rooms nobody can see. With the simple picture those rest until
// they are shown. The full picture follows every piece to blur its motion and
// needs them all.
type Sleeper = T.Object3D & { resting?: boolean }
let active = false
export function slumber(on: boolean) {
  active = on
  if (patched) return
  patched = true
  const { prototype } = T.Object3D,
    update = prototype.updateMatrixWorld
  prototype.updateMatrixWorld = function (this: Sleeper, force) {
    if (active && !this.visible) {
      this.resting = true
      return
    }
    if (this.resting) {
      this.resting = false
      force = true
    }
    update.call(this, force)
  }
}
let patched = false
