import * as T from 'three'

// A single batch of camera-facing wisps. Each leaves the mouth in world
// space and keeps drifting independently when the player turns away.
export function nightBreath(scene: T.Scene) {
  const count = 12
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  const clouds = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const opacity = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('cloud', clouds)
  geometry.setAttribute('density', opacity)
  const mist = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      vertexShader: `
      attribute vec4 cloud;
      attribute float density;
      varying vec2 offset;
      varying float alpha;
      void main(){
        vec4 centre = viewMatrix * vec4(cloud.xyz,1.);
        offset = position.xy * 2.;
        alpha = density * smoothstep(.12,.32,-centre.z);
        centre.xy += position.xy * vec2(1.22,1.) * cloud.w;
        gl_Position = projectionMatrix * centre;
      }`,
      fragmentShader: `
      varying vec2 offset;
      varying float alpha;
      void main(){
        float soft = max(0.,1. - dot(offset,offset));
        gl_FragColor = vec4(.61,.76,.88,alpha * soft * soft);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mist.frustumCulled = false
  mist.visible = false
  scene.add(mist)
  const puffs = Array.from({ length: count }, () => ({
    origin: new T.Vector3(),
    velocity: new T.Vector3(),
    born: -10,
  }))
  let next = 0,
    previous = -1,
    cycle = 0,
    start = 0
  return (t: number, mouth: T.Vector3, yaw: number, active: boolean, lit: boolean, exertion: boolean) => {
    const dt = t - previous
    previous = t
    if (!active || dt < 0 || dt > 0.4) {
      if (cycle) for (const puff of puffs) puff.born = -10
      mist.visible = false
      cycle = next = 0
      if (!active) return
    }
    if (!cycle || t >= cycle) {
      start = t
      cycle = t + (exertion ? 2.25 : 3.75)
      next = 0
    }
    while (next < count && t >= start + next * 0.075) {
      const puff = puffs[next]
      puff.born = start + next * 0.075
      puff.origin.copy(mouth)
      const angle = yaw + 0.19 * Math.sin(next * 2.3 + t)
      const speed = 0.82 + 0.12 * Math.cos(next * 3.8)
      puff.velocity.set(
        -Math.sin(angle) * speed,
        -0.16 + 0.06 * Math.sin(next * 1.8),
        -Math.cos(angle) * speed,
      )
      next++
    }
    let n = 0
    for (const { origin, velocity, born } of puffs) {
      const age = t - born
      if (age < 0 || age >= 1.32) continue
      const drift = 1 - Math.exp(-age * 1.6)
      clouds.setXYZW(
        n,
        origin.x + velocity.x * drift + 0.19 * age * age,
        origin.y + velocity.y * drift + 0.13 * age * age,
        origin.z + velocity.z * drift + 0.05 * age,
        0.055 + 0.32 * age,
      )
      opacity.setX(n, (lit ? 0.16 : 0.095) * Math.min(1, age * 6) * (1 - age / 1.32) ** 2)
      n++
    }
    mist.visible = n > 0
    geometry.instanceCount = n
    if (n) clouds.needsUpdate = opacity.needsUpdate = true
  }
}
