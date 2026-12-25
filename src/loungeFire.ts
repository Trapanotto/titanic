import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, pi, rng } from './craft.ts'

// Only the smoking room burned real coal. The grate of the lounge held imitation
// coal, lit from within: a still, faint glow without flames.
const clock = { value: 0 }
const noise = `
 float hash(vec3 p){p=fract(p*vec3(.1031,.1173,.0973));p+=dot(p,p.yzx+31.3);return fract((p.x+p.y)*p.z);}
 float cloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}`
const coals = new T.ShaderMaterial({
  uniforms: { clock },
  vertexShader: `
  attribute float heat;
  varying vec3 at,n;
  varying float warmth;
  void main(){at=position;n=normal;warmth=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
  varying vec3 at,n;
  varying float warmth;
  uniform float clock;
  ${noise}
  void main(){
    float breath=cloud(vec3(at.xz*7.,clock*.55))*.75+.25*cloud(vec3(at*19.+vec3(0,-clock*.9,0)));
    float crust=cloud(at*46.)*.6+cloud(at*118.)*.4;
    // Hottest underneath and in the cracks. The tops are ash and black coal.
    float hot=warmth*(1.05-.62*n.y)+.75*(breath-.5)-1.1*(crust-.32);
    hot=clamp(hot,0.,1.3);
    vec3 ember=vec3(2.7,.62,.085)*hot*hot+vec3(1.1,.72,.2)*pow(hot,5.);
    float ash=smoothstep(.45,.75,crust)*max(0.,n.y);
    vec3 coal=mix(vec3(.012,.01,.009),vec3(.09,.078,.07),ash)*(.6+.5*n.y);
    gl_FragColor=vec4(coal+ember*.34,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})
function heap() {
  const random = rng(77),
    lumps: T.BufferGeometry[] = []
  for (let i = 0; i < 78; i++) {
    const g = new T.IcosahedronGeometry(1, 1)
    const u = random() * 2 - 1,
      layer = i / 78
    const size = 0.03 + 0.032 * random()
    const p = g.attributes.position,
      a = random() * 9
    for (let j = 0; j < p.count; j++) {
      // Broken faces instead of round pebbles. Equal corners move alike.
      const [x, y, z] = [p.getX(j), p.getY(j), p.getZ(j)]
      const k = 0.86 + 0.24 * Math.sin(x * 4.1 + a) * Math.cos(y * 3.7 - a) + 0.12 * Math.sin(z * 6 + 2 * a)
      p.setXYZ(j, x * k, y * k * 0.8, z * k)
    }
    g.rotateY(a).rotateZ(random() * pi)
    g.scale(size * 1.25, size, size)
    const mound = 0.1 * Math.sqrt(1 - u * u * 0.85)
    g.translate(u * 0.46, 0.155 + layer * (0.07 + mound) + 0.02 * random(), 0.21 + random() * 0.17)
    g.computeVertexNormals()
    const heat = 0.22 + 0.62 * random() ** 1.6 * (1 - 0.45 * Math.abs(u))
    g.setAttribute('heat', new T.Float32BufferAttribute(new Float32Array(p.count).fill(heat), 1))
    lumps.push(g)
  }
  return mergeGeometries(lumps)!
}
// `z`: the wall behind the chimneypiece.
export function loungeFire(root: T.Group, z: number) {
  const bed = new T.Mesh(heap(), coals)
  bed.userData.unique = true
  group(root, 0, 0, z).add(bed)
}
