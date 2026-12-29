import * as T from 'three'
import { rng } from './craft.ts'

const bergs = [
  [-52, -85, 19, 12, 12],
  [-72, -92, 14, 11, 6],
  [53, -76, 16, 11, 9],
  [42, -68, 8, 5, 4],
  [79, 21, 14, 9, 10],
  [-30, 98, 30, 14, 8],
]
// Keep the water shader's reflection bounds tied to the same silhouettes.
export const iceBounds = bergs.map(([x, z, width, , height]) => new T.Vector4(x, z, width, height))

// One batch for the whole ice field. Uneven terraces give the broken edges
// narrow facets while keeping the top of each floe almost flat.
export function morningIce(scene: T.Scene) {
  const random = rng(140412)
  const vertices: number[] = []
  const centres: number[] = []
  function mass(x: number, z: number, width: number, depth: number, height: number) {
    const count = height > 2 ? 17 : 8
    const ridge = random() - 0.5
    const rings = Array.from({ length: 4 }, () => [] as T.Vector3[])
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.3 * random()) * Math.PI * 2) / count
      const radius = 0.77 + 0.31 * random()
      const dx = Math.cos(angle) * radius
      const dz = Math.sin(angle) * radius
      const peak = height > 2 ? 0.67 + random() * 0.37 : 0.85 + random() * 0.15
      const shoulder = 0.74 + 0.23 * random()
      const point = (scale: number, y: number, offset = 0) =>
        new T.Vector3(x + (dx * scale + offset) * width, y, z + dz * scale * depth)
      rings[0].push(point(1, -1))
      rings[1].push(point(1, 0.12 * height))
      rings[2].push(point(shoulder, 0.72 * height * peak))
      rings[3].push(point(height > 2 ? 0.45 : 0.69, height * peak, height > 2 ? ridge * 0.52 : 0))
    }
    const centre = new T.Vector3(x + ridge * 0.5 * width, height, z)
    function face(...corners: T.Vector3[]) {
      for (const v of corners) {
        vertices.push(v.x, v.y, v.z)
        centres.push(x, z, height > 2 ? 0 : 1)
      }
    }
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      for (let k = 0; k < 3; k++) {
        const a = rings[k],
          b = rings[k + 1]
        face(a[i], b[i], a[j])
        face(a[j], b[i], b[j])
      }
      face(rings[3][i], centre, rings[3][j])
    }
  }
  for (const [x, z, width, depth, height] of bergs) mass(x, z, width, depth, height)
  for (let i = 0; i < 83; i++) {
    const angle = random() * Math.PI * 2
    const distance = 6 + random() * 53
    const x = Math.sin(angle) * distance,
      z = Math.cos(angle) * distance
    if (z < 0 && (Math.abs(x) < 4 || Math.hypot(x - 10, z + 19) < 6)) continue
    const size = 0.38 + random() ** 2 * 2.25
    mass(x, z, size, size * 0.65, 0.12 + 0.22 * size)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('centre', new T.Float32BufferAttribute(centres, 3))
  geometry.computeVertexNormals()
  const elapsed = { value: 0 }
  const daylight = { value: 0 }
  const field = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { daylight, elapsed },
      vertexShader: `
      varying vec3 ice;
      uniform float daylight;
      uniform float elapsed;
      attribute vec3 centre;
      void main(){
        float top=max(0.,normal.y);
        float rim=max(0.,dot(normal,normalize(vec3(.19,.42,-1.))));
        vec3 blue=mix(vec3(.024,.16,.24),vec3(.21,.42,.61),smoothstep(0.,2.,position.y));
        ice=mix(blue,vec3(.77,.87,.98),top*top);
        ice*=.23+.69*daylight;
        ice+=vec3(1.,.58,.32)*rim*(.2+.53*daylight);
        ice=mix(ice,vec3(.5,.35,.35)*(.4+daylight),smoothstep(22.,145.,length(position.xz))*.55);
        vec3 p=position;
        if(centre.z>0.){
          // Each floe moves as a rigid object around its own waterline.
          float phase=dot(centre.xy,vec2(.6,.42));
          float roll=.035*sin(phase+elapsed*1.17);
          vec2 local=p.xy-vec2(centre.x,0.);
          p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*local+vec2(centre.x,0.);
          p.y+=.04*sin(phase+.91*elapsed);
          p.xz+=.23*vec2(sin(phase+.18*elapsed),cos(phase+.12*elapsed));
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying vec3 ice;
      void main(){
        gl_FragColor=vec4(ice,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  field.visible = false
  scene.add(field)
  return (dawn: number, time: number) => {
    elapsed.value = time
    field.visible = dawn >= 0
    daylight.value = dawn
  }
}
