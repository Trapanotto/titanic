import * as T from 'three'
import { lampFragmentParts, lampLight, lampUniforms, lampVertex, lampVertexParts } from './deckLamps.ts'

// Every material in the project ends in the same handful of Three.js chunks.
// Extend those once and the hull, the rooms, the crew and the furniture all
// gain the same surface relief and hand the same facts to the screen passes.

const size = 256
function addLattice(field: Float32Array, amount: number, seed: number, nx: number, ny: number) {
  const values = new Float32Array(nx * ny)
  let s = seed >>> 0
  for (let i = 0; i < values.length; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    values[i] = s / 0xffffffff - 0.5
  }
  // Every row shares the same horizontal coordinates and smooth weights.
  const columns = new Uint16Array(size)
  const weights = new Float64Array(size)
  for (let x = 0; x < size; x++) {
    const u = (x * nx) / size
    columns[x] = Math.floor(u)
    const a = u - columns[x]
    weights[x] = a * a * (3 - 2 * a)
  }
  for (let y = 0; y < size; y++) {
    const v = (y * ny) / size
    const j = Math.floor(v)
    const t = v - j
    const b = t * t * (3 - 2 * t)
    const row = j * nx
    const next = ((j + 1) % ny) * nx
    for (let x = 0; x < size; x++) {
      const i = columns[x],
        right = i + 1 === nx ? 0 : i + 1
      const top = values[row + i] + (values[row + right] - values[row + i]) * weights[x]
      const low = values[next + i] + (values[next + right] - values[next + i]) * weights[x]
      field[y * size + x] += amount * (top + (low - top) * b)
    }
  }
}
type Layer = { relief: [amount: number, nx: number, ny: number][]; wear: [number, number, number][] }
const layers: Layer[] = [
  // Oil paint and varnish: brush drag along one axis, orange peel across it.
  {
    relief: [
      [1, 9, 11],
      [0.34, 7, 68],
      [0.2, 44, 47],
      [0.07, 91, 97],
    ],
    wear: [
      [0.6, 5, 7],
      [0.4, 17, 13],
    ],
  },
  // Metal: rolling marks and fine scratches over a slightly uneven casting.
  {
    relief: [
      [0.8, 13, 12],
      [0.24, 5, 113],
      [0.1, 101, 9],
      [0.12, 71, 73],
    ],
    wear: [
      [0.5, 6, 5],
      [0.3, 19, 23],
      [0.4, 4, 90],
    ],
  },
  // Cloth, plaster and unglazed stone.
  {
    relief: [
      [0.5, 15, 14],
      [0.4, 43, 41],
      [0.33, 92, 95],
      [0.2, 127, 125],
    ],
    wear: [
      [0.6, 6, 6],
      [0.5, 26, 29],
    ],
  },
]
// RG: slope along both axes, normalised to the same strength in each layer.
// B: roughness variation. The mip chain flattens all three with distance.
function reliefMaps() {
  const data = new Uint8Array(size * size * 4 * layers.length)
  // The final texture owns the packed bytes. Reuse the working fields for
  // each layer, keeping the original Float32 rounding after each addition.
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  const slope = new Float32Array(size * size * 2)
  for (const [k, { relief, wear }] of layers.entries()) {
    height.fill(0)
    rough.fill(0)
    relief.forEach(([amount, nx, ny], i) => addLattice(height, amount, 1912 + k * 31 + i * 97, nx, ny))
    wear.forEach(([amount, nx, ny], i) => addLattice(rough, amount, 415 + k * 53 + i * 97, nx, ny))
    let power = 0,
      spread = 0
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = y * size + x
        const row = y * size
        slope[i * 2] = height[row + ((x + 1) % size)] - height[row + ((x + size - 1) % size)]
        slope[i * 2 + 1] = height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x]
        power += slope[i * 2] ** 2 + slope[i * 2 + 1] ** 2
        spread += rough[i] ** 2
      }
    const unit = 1 / Math.sqrt(power / (size * size)),
      even = 1 / Math.sqrt(spread / (size * size))
    const byte = (v: number) => Math.max(0, Math.min(255, Math.round(127.5 + v * 42)))
    for (let i = 0; i < size * size; i++) {
      const o = (k * size * size + i) * 4
      data[o] = byte(slope[i * 2] * unit)
      data[o + 1] = byte(slope[i * 2 + 1] * unit)
      data[o + 2] = byte(rough[i] * even)
      data[o + 3] = 255
    }
  }
  const map = new T.DataArrayTexture(data, size, size, layers.length)
  map.name = 'Surface relief'
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  // Three copies the uniforms of each material. One texture serves them all.
  map.clone = () => map
  return map
}

const vertexParts = `
#ifdef STANDARD
  varying vec3 vGrain;
  varying vec3 vGrainAxis;
  varying float vAltitude;${lampVertexParts}
#endif`
// Follow the object, not the world: the relief stays put on a sinking hull, an
// opening door or a walking passenger. Scales are undone to keep its true size.
const vertexGrain = `
#ifdef STANDARD
{
  #ifdef USE_SKINNING
    vec4 grainPoint=vec4(position,1.);
  #else
    vec4 grainPoint=vec4(transformed,1.);
  #endif
  vec3 axis=objectNormal;
  #ifdef USE_INSTANCING
    grainPoint=instanceMatrix*grainPoint;
    mat3 turn=mat3(instanceMatrix);
    axis=turn*(axis/max(vec3(dot(turn[0],turn[0]),dot(turn[1],turn[1]),dot(turn[2],turn[2])),vec3(1e-9)));
  #endif
  vec3 span=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
  vGrain=grainPoint.xyz*span;
  vGrainAxis=axis/max(span,vec3(1e-6));
  vAltitude=(modelMatrix*vec4(grainPoint.xyz,1.)).y;${lampVertex}
}
#endif`
const fragmentParts = `
#ifdef STANDARD
  varying vec3 vGrain;
  varying vec3 vGrainAxis;
  varying float vAltitude;
  uniform highp sampler2DArray surfaceRelief;
  uniform vec2 surfaceReport;
  vec3 sunPart;${lampFragmentParts}
#endif`
const relief = `
#if defined(STANDARD) && defined(OPAQUE) && !defined(BARE_SURFACE)
{
  vec3 grainX=dFdx(vGrain), grainY=dFdy(vGrain);
  float reach=length(vViewPosition);
  if(reach<60.){
    float kind=metalnessFactor>.5 ? 1. : roughnessFactor>.7 ? 2. : 0.;
    float tile=kind==1. ? .37 : kind==2. ? .29 : .71;
    float strength=kind==1. ? .021 : kind==2. ? .062 : .024;
    #ifdef USE_MAP
      strength*=.6;
    #endif
    vec3 p=vGrain/tile, px=grainX/tile, py=grainY/tile;
    // Two of the three projections are enough: the dropped one is weakest.
    // Axes are chosen by swizzles. Indexing a vector with a variable makes the
    // Direct3D compiler unroll every case and doubles the time to first light.
    vec3 facing=abs(normalize(vGrainAxis+vec3(1e-6)));
    bool xFirst=facing.x>facing.y && facing.x>facing.z, yFirst=!xFirst && facing.y>facing.z;
    bool xLast=facing.x<facing.y && facing.x<facing.z, yLast=!xLast && facing.y<facing.z;
    bool xNext=!xFirst && !xLast, yNext=!yFirst && !yLast;
    vec2 u1=xFirst ? p.yz : yFirst ? p.zx : p.xy, u2=xNext ? p.yz : yNext ? p.zx : p.xy;
    vec2 dx1=xFirst ? px.yz : yFirst ? px.zx : px.xy, dx2=xNext ? px.yz : yNext ? px.zx : px.xy;
    vec2 dy1=xFirst ? py.yz : yFirst ? py.zx : py.xy, dy2=xNext ? py.yz : yNext ? py.zx : py.xy;
    vec4 a=textureGrad(surfaceRelief,vec3(u1,kind),dx1,dy1);
    vec4 b=textureGrad(surfaceRelief,vec3(u2,kind),dx2,dy2);
    vec4 broad=textureGrad(surfaceRelief,vec3(u1*.13+vec2(.37,.61),kind),dx1*.13,dy1*.13);
    vec2 w=vec2(xFirst ? facing.x : yFirst ? facing.y : facing.z,xNext ? facing.x : yNext ? facing.y : facing.z);
    w=clamp((w-.5773)/.4227,0.,1.);
    w=w*w+vec2(1e-4,0.);
    w/=w.x+w.y;
    vec2 sa=(a.rg*2.-1.)*w.x, sb=(b.rg*2.-1.)*w.y;
    vec3 slope=(xFirst ? vec3(0.,sa) : yFirst ? vec3(sa.y,0.,sa.x) : vec3(sa,0.))
      +(xNext ? vec3(0.,sb) : yNext ? vec3(sb.y,0.,sb.x) : vec3(sb,0.));
    slope*=3.*strength*(1.-smoothstep(34.,60.,reach));
    // The gradient is known exactly. No finite differences of a height are
    // needed, so there are no 2 x 2 pixel blocks close to the wall.
    vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
    vec3 r1=cross(sy,normal), r2=cross(normal,sx);
    float det=dot(sx,r1)*faceDirection;
    vec3 bend=sign(det)*(dot(slope,grainX)*r1+dot(slope,grainY)*r2);
    if(abs(det)>1e-14) normal=normalize(abs(det)*normal-bend);
    float wear=(mix(b.b,a.b,w.x)-.5)*.9+(broad.b-.5)*1.5;
    roughnessFactor=clamp(roughnessFactor*(1.+wear*(kind==2. ? .16 : .42)),.05,1.);
    diffuseColor.rgb*=1.+(broad.b-.5)*(kind==1. ? .05 : .085);
  }
}
#endif`

// What the later passes need to know about each opaque surface, packed into
// ten bits of the colour's alpha channel:
//   three bits   share of the light that did not come straight from the sun
//   one bit      bare metal
//   three bits   roughness
//   three bits   share of the light that is a mirror image of the surroundings
// Noise hides the coarse steps and the history averages it away. A second
// colour output would be simpler, but Direct3D then compiles every material
// again, one after the other, at the moment it first comes into view.
const report = `
#if defined(STANDARD) && defined(OPAQUE)
if(surfaceReport.x>.5){
  const vec3 weight=vec3(.2126,.7152,.0722);
  float total=max(dot(max(outgoingLight,vec3(0.)),weight),1e-5);
  float even=fract(52.982*fract(dot(gl_FragCoord.xy+surfaceReport.y*5.588,vec2(.06711056,.00583715))));
  vec3 facts=vec3(1.-dot(sunPart,weight)/total,material.roughness,dot(reflectedLight.indirectSpecular,weight)/total);
  facts=floor(clamp(facts,0.,1.)*7.+vec3(even,fract(even+.37),fract(even+.71)));
  facts=min(facts,vec3(7.));
  diffuseColor.a=2.+((facts.x*2.+(metalnessFactor>.5 ? 1. : 0.))*8.+facts.y)*8.+facts.z;
}
#endif`

// Moist air gathers near the water and glows towards the sun. The former flat
// colour is its average, so the amount at eye level is unchanged.
const air = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #else
    float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
  #endif
  vec3 airlight=fogColor;
  #if defined(STANDARD) && NUM_DIR_LIGHTS>0
    fogFactor*=mix(1.,exp(-max(0.,vAltitude-14.)*.021),.8);
    float towards=dot(normalize(-vViewPosition),directionalLights[0].direction);
    float lit=dot(directionalLights[0].color,vec3(.2126,.7152,.0722));
    airlight*=1.+min(lit,6.)*.11*(pow(max(towards,0.),6.)*2.2-.12);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,airlight,fogFactor);
#endif`

// Only the main picture keeps the record. Views drawn for windows and doors
// need their own coverage in the alpha channel.
const reporting = new T.Vector2()
reporting.clone = () => reporting
export let reportSurfaces: (on: boolean, phase?: number) => void = () => {}

let patched = false
export function universalSurfaces(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext()
  // Glass and smoke tint what lies behind them, but must leave its record in
  // the alpha channel alone. Views for windows still need their coverage.
  const blend = gl.blendFuncSeparate.bind(gl)
  let last: [number, number, number, number] = [
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  ]
  gl.blendFuncSeparate = (...factors) => {
    last = factors
    if (reporting.x) blend(factors[0], factors[1], gl.ZERO, gl.ONE)
    else blend(...factors)
  }
  reportSurfaces = (on, phase = 0) => {
    reporting.set(+on, phase)
    gl.blendFuncSeparate(...last)
  }
  if (patched) return
  patched = true
  const c = T.ShaderChunk
  c.fog_pars_vertex += vertexParts + '\n'
  c.fog_vertex += vertexGrain + '\n'
  c.fog_pars_fragment += fragmentParts + '\n'
  c.clearcoat_normal_fragment_begin = relief + '\n' + c.clearcoat_normal_fragment_begin
  c.fog_fragment = air + '\n'
  c.opaque_fragment = c.opaque_fragment.replace('gl_FragColor', report + '\ngl_FragColor')
  const sunlight = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'
  const area = '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )'
  if (!c.lights_fragment_begin.includes(sunlight) || !c.lights_fragment_begin.includes(area))
    throw Error('Unexpected Three.js light chunk')
  c.lights_fragment_begin = c.lights_fragment_begin
    .replace(
      sunlight,
      `#ifdef STANDARD
        ${lampLight}
        sunPart=reflectedLight.directDiffuse+reflectedLight.directSpecular;
      #endif
      ` + sunlight,
    )
    .replace(
      area,
      `#ifdef STANDARD
        sunPart=reflectedLight.directDiffuse+reflectedLight.directSpecular-sunPart;
      #endif
      ` + area,
    )
  const map = reliefMaps()
  for (const id of ['standard', 'physical'] as const)
    Object.assign(T.ShaderLib[id].uniforms, {
      surfaceRelief: { value: map },
      surfaceReport: { value: reporting },
      ...lampUniforms,
    })
}
