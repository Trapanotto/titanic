import * as T from 'three'
import { hash, shapeIce, shapeShore, shoreSize } from './iceShape.ts'
import { aside } from './aside.ts'

// The berg is only met in the film and on the night watch.
export const berg = new T.BufferGeometry()
const shore = new T.DataTexture(new Uint8Array(shoreSize[0] * shoreSize[1] * 4).fill(255), ...shoreSize)
shore.minFilter = shore.magFilter = T.LinearFilter
shore.needsUpdate = true
export const iceShore = () => shore
let frozen = false
type Ice = ReturnType<typeof shapeIce> & { shore: Uint8Array }
function freeze({ index, position, normal, hollow, shore: data }: Ice) {
  if (frozen) return
  frozen = true
  berg.setIndex(new T.BufferAttribute(index, 1))
  berg.setAttribute('position', new T.BufferAttribute(position, 3))
  berg.setAttribute('normal', new T.BufferAttribute(normal, 3))
  berg.setAttribute('hollow', new T.BufferAttribute(hollow, 1))
  shore.image.data!.set(data)
  shore.needsUpdate = true
}
export async function freezeAhead() {
  const ice = await aside<Ice>('ice')
  if (ice) freeze(ice)
}
// Whoever meets the ice before the worker is done waits for it here.
export function freezeNow() {
  if (!frozen) freeze({ ...shapeIce(), shore: shapeShore() })
}

// Smooth lattice noise with its own gradient in RGB and height in A. Slopes
// taken from a linearly filtered height would appear as flat square steps.
function grain() {
  const cells = 12,
    fine = 4,
    n = cells * fine,
    data = new Uint8Array(n ** 3 * 4)
  const phases = Array.from({ length: fine }, (_, i) => {
    const f = i / fine
    return [f * f * (3 - 2 * f), 6 * f * (1 - f)]
  })
  const lattice = Float32Array.from({ length: cells ** 3 }, (_, i) => hash(i, 71, 5))
  const at = (a: number, b: number, c: number) =>
    lattice[(a % cells) + cells * ((b % cells) + cells * (c % cells))]
  for (let k = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = Math.floor(i / fine),
          b = Math.floor(j / fine),
          c = Math.floor(k / fine)
        const [u, du] = phases[i % fine],
          [v, dv] = phases[j % fine],
          [w, dw] = phases[k % fine]
        let h = 0,
          x = 0,
          y = 0,
          z = 0
        for (let q = 0; q < 8; q++) {
          const l = at(a + (q & 1), b + ((q >> 1) & 1), c + (q >> 2))
          const p = q & 1 ? u : 1 - u,
            r = q & 2 ? v : 1 - v,
            t = q & 4 ? w : 1 - w
          h += l * p * r * t
          x += l * (q & 1 ? du : -du) * r * t
          y += l * p * (q & 2 ? dv : -dv) * t
          z += l * p * r * (q & 4 ? dw : -dw)
        }
        const m = 4 * (i + n * (j + n * k))
        data[m] = Math.round(127.5 + x * 80)
        data[m + 1] = Math.round(127.5 + y * 80)
        data[m + 2] = Math.round(127.5 + z * 80)
        data[m + 3] = Math.round(h * 255)
      }
  const t = new T.Data3DTexture(data, n, n, n)
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
const grainNoise = `
varying vec3 icePoint;
varying vec3 iceNormal;
varying float iceHollow;
uniform mediump sampler3D iceGrain;
// 1 once the ship has scraped along it, 1 while it sweeps past the lens.
uniform vec2 iceFilm;
// One filtered fetch per octave. The pattern repeats every 12 units.
float iceNoise(vec3 p){return texture(iceGrain,p/12.).a;}
vec3 iceSlope(vec3 p){return (texture(iceGrain,p/12.).rgb-.5)*3.19;}
// Slope of a flight of steps along one direction of cleavage: a long tread, then
// a short riser. The height is continuous, only its slope changes at the edge.
vec3 iceSteps(vec3 p,vec3 way,float size,float px,float seed){
  vec3 q=p/size;
  float mask=smoothstep(.5,.68,iceNoise(q*.31+seed));
  if(mask<=0.||px>size*.5) return vec3(0.);
  vec3 bend=way+.8*iceSlope(q*.55+seed)+.4*iceSlope(q.zxy*1.9+seed).yzx;
  float a=dot(q,way)+1.45*iceNoise(q*.55+seed)+.21*iceNoise(q.zxy*1.9+seed);
  float f=fract(a), soft=clamp(px/size*1.2,.03,.3);
  float riser=smoothstep(0.,soft,f)*(1.-smoothstep(.07,.07+soft,f));
  return bend*mask*mix(.07,-.8,riser)*(1.-smoothstep(.2,.5,px/size));
}
// Octaves fade out before they become smaller than two pixels. Broad fracture
// faces stay smooth while melted areas between them are rippled.
vec3 iceRelief(vec3 p,float px,float worn){
  float keen=1.-.7*worn;
  vec3 g=vec3(0.), q=p*.47;
  // Each octave is turned against the last, so that the lattice never shows.
  mat3 turn=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6), back=mat3(1.);
  float rate=.47, high=.44;
  for(int i=0;i<7;i++){
    float seen=1.-smoothstep(.4,1.05,px*rate);
    if(seen<=0.) break;
    // The shutter draws the finest grain of a passing face out into scratches.
    if(i>0) seen*=1.-(i>1 ? .8 : .35)*iceFilm.y;
    g+=back*iceSlope(q)*high*seen*(i<2 ? .55+.45*worn : 1.);
    q=turn*q*2.17+3.7; back=back*transpose(turn); rate*=2.17; high*=.97;
  }
  if(iceFilm.y<.5) g+=keen*.65*iceSteps(p,vec3(.75,.35,.56),.56,px,31.);
  return g;
}
`
export function iceMaterial() {
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 })
  const texture = { value: null as T.Data3DTexture | null }
  const film = { value: new T.Vector2() }
  mat.userData.film = film.value
  mat.onBeforeCompile = (shader) => {
    // Indoor tours never compile this material. Reuse the volume when
    // different lighting or shadow variants compile for the same iceberg.
    texture.value ??= grain()
    shader.uniforms.iceGrain = texture
    shader.uniforms.iceFilm = film
    shader.vertexShader =
      'attribute float hollow; varying vec3 icePoint; varying vec3 iceNormal; varying float iceHollow;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nicePoint=position; iceNormal=normal; iceHollow=hollow;',
      )
    shader.fragmentShader =
      grainNoise +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
  // The mean of both directions of the footprint. Its longer side alone would
  // wipe the relief off every face seen at a slant, with a seam at the ridge.
  float icePixel=1.3*sqrt(length(cross(dFdx(icePoint),dFdy(icePoint))));
  float iceUp=normalize(iceNormal).y;
  float broad=iceNoise(icePoint*.16+4.);
  float worn=smoothstep(.40,.66,iceNoise(icePoint*.13+5.));
  vec3 relief=iceRelief(icePoint,icePixel,worn);
  relief-=dot(relief,iceNormal)*iceNormal;
  // Snow lies where the ice faces the sky, in every hollow and on every ledge.
  float lie=normalize(normalize(iceNormal)-(.5-.32*iceFilm.y)*relief).y;
  float snow=smoothstep(.62,.99,lie+.22*(broad-.5)+.12*(iceNoise(icePoint*.9)-.5))*smoothstep(.38,.85,iceUp)*smoothstep(1.6,4.,icePoint.y);
  float strata=icePoint.y+icePoint.x*.46-icePoint.z*.21+7.*iceNoise(icePoint*.055+9.)+.8*iceNoise(icePoint*.5);
  // Refrozen meltwater leaves a few narrow clear veins.
  float vein=smoothstep(.992,.9995,sin(strata*.37))*smoothstep(.56,.7,iceNoise(icePoint*.11+30.));
  float blue=clamp(iceHollow*.95+.34*(broad-.5)+vein*.12,0.,1.)*(1.-snow);
  vec3 iceColor=mix(vec3(.66,.72,.77),vec3(.27,.45,.57),blue);
  iceColor=mix(iceColor,vec3(.76,.87,.97),snow);
  // The swell wets the foot to a different height at every hollow.
  float reach=.25+3.4*pow(iceNoise(vec3(icePoint.xz*.19,3.).xzy),2.)+.9*(iceNoise(icePoint*vec3(.9,.35,.9)+6.)-.5);
  float wet=1.-smoothstep(reach*.35,reach+.75,icePoint.y);
  // Below the surface the sea swallows the ice within a metre or two.
  iceColor*=mix(vec3(1.),vec3(.4,.49,.54),wet)*mix(.12,1.,smoothstep(-1.6,.15,icePoint.y));
  // Grime and trapped air keep their grain where no light rakes the face.
  iceColor*=.82+.36*mix(iceNoise(icePoint.zxy*1.3+2.),iceNoise(icePoint.yzx*3.7),.4*(1.-smoothstep(.2,.7,icePixel*3.7)));
  // Where the plates have ground along it: crushed white, with long scores and paint.
  float scrape=iceFilm.x*(1.-smoothstep(1.,3.2,icePoint.z-.3*abs(icePoint.x)))*smoothstep(.6,2.2,icePoint.y)*(1.-smoothstep(5.5,8.5,icePoint.y+2.*(broad-.5)));
  float score=iceNoise(vec3(icePoint.x*.3,icePoint.y*3.1+.7*iceNoise(icePoint*.4),2.));
  iceColor=mix(iceColor,mix(vec3(.36,.42,.5),vec3(.84,.92,.98),smoothstep(.3,.5,score)),scrape*.7);
  float bubbles=iceNoise(icePoint.yxz*11.3)*(1.-smoothstep(.3,.8,icePixel*11.3));
  iceColor*=.93+.2*bubbles;
  diffuseColor.rgb*=iceColor;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.68,.42,max(vein,blue*.5)),.95,snow); roughnessFactor=mix(roughnessFactor,.2,wet);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
  {
    // Skylight comes from above. Without it the shaded sides lose every edge.
    diffuseColor.rgb*=clamp(1.-.62*(1.-.3*snow)*dot(relief,vec3(.42,.86,-.28)),.45,1.6);
    vec3 grad=(viewMatrix*vec4(relief,0.)).xyz*(1.-.4*snow);
    normal=normalize(normal-.72*(grad-dot(grad,normal)*normal));
  }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          // Light scattered inside thin edges and hollows never quite goes black.
          'totalEmissiveRadiance+=mix(vec3(.0022,.0052,.0096),vec3(.0012,.0068,.0125),blue)*(1.-.6*wet)*smoothstep(-1.4,.3,icePoint.y); { float rim=1.-abs(dot(normalize(vViewPosition),normal)); totalEmissiveRadiance+=vec3(.006,.03,.046)*rim*rim*rim*(1.-iceHollow)*(1.-.8*snow)*(1.-wet)*smoothstep(.3,2.,icePoint.y); }',
        )
  }
  return mat
}
