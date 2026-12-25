import * as T from 'three'
import { light, type Craft } from './craft.ts'
import { paintOf } from './joining.ts'
import { tintOf } from './lobbies.ts'

// Outside a shadow map Three treats every object as fully sunlit. In the
// long, enclosed passages let the window light taper to zero instead.
const localSun = T.ShaderChunk.lights_fragment_begin.replace(
  'directionalLightShadow = directionalLightShadows[ i ];',
  `directionalLightShadow = directionalLightShadows[ i ];
   vec2 sunBorder = abs(vDirectionalShadowCoord[ i ].xy - .5);
   directLight.color *= 1. - smoothstep(.37, .49, max(sunBorder.x, sunBorder.y));`,
)
// Each texel gives the pair of ceiling lamps bracketing a longitudinal
// station. Record actual positions once, including shorter bays at the ends
// of the ship, and the vestibules on the boat and promenade decks.
const lamps = new Map<number, T.DataTexture>()
export function indexLights(k: Craft, deck: number) {
  const old = lamps.get(deck)
  if (old) return old
  const rows = Array.from({ length: 4 }, () => [] as [number, number][])
  for (const { material, transforms } of k.bins.values()) {
    if (material !== light) continue
    for (const { elements: m } of transforms) {
      const x = m[12],
        z = m[14]
      if (m[13] < 2.25 || Math.abs(z) < 4.5) continue
      const row = Number(z > 0) + (Math.abs(z) > 8 ? 2 : 0)
      rows[row].push([x, z])
    }
  }
  const n = 1024
  const data = new Float32Array(n * 4 * rows.length)
  rows.forEach((row, j) => {
    row.sort(([a], [b]) => a - b)
    let right = 0
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * 256) / n - 128
      while (right < row.length && row[right][0] < x) right++
      const at = (j * n + i) * 4
      data.set(row[right - 1] ?? [-512, 0], at)
      data.set(row[right] ?? [512, 0], at + 2)
    }
  })
  const map = new T.DataTexture(data, n, rows.length, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  lamps.set(deck, map)
  return map
}
const variants = new WeakMap<T.MeshStandardMaterial, Map<number, T.MeshStandardMaterial>>()
function fixedLight(source: T.MeshStandardMaterial, deck: number) {
  let set = variants.get(source)
  if (!set) {
    set = new Map()
    variants.set(source, set)
  }
  const cached = set.get(deck)
  if (cached) return cached
  const m = source.clone()
  m.shadowSide = T.DoubleSide
  const { finish, tile } = source.userData
  const tint = tintOf(deck, finish === 'boiserie' ? finish : tile)
  if (tint) m.color.multiply(new T.Color(...tint))
  const hook = source.onBeforeCompile
  // Gilding is recorded for the main passages of B and C deck only.
  const plain = finish === 'boiserie' && deck !== 2 && deck !== 3
  m.userData.finish =
    'corridor ' + deck + ' ' + (paintOf(source) ? (source.userData.finish ?? '') : source.uuid)
  m.customProgramCacheKey = () => source.customProgramCacheKey() + '-corridor-v5' + (plain ? '-plain' : '')
  m.onBeforeCompile = (shader, renderer) => {
    hook.call(m, shader, renderer)
    if (plain)
      shader.fragmentShader = shader.fragmentShader.replace(
        'vec4 panel = texture2D( map, vMapUv );',
        '$& panel.a = 0.;',
      )
    shader.uniforms.lampPositions = { value: lamps.get(deck) }
    shader.vertexShader =
      'varying vec3 passagePoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     vec4 shipPoint = vec4(transformed, 1.);
     #ifdef USE_INSTANCING
     shipPoint = instanceMatrix * shipPoint;
     #endif
     shipPoint = modelMatrix * shipPoint;
     passagePoint = shipPoint.xyz - vec3(0.,modelMatrix[3].y,0.);
     #include <project_vertex>`,
      )
    shader.fragmentShader =
      `
     uniform sampler2D lampPositions;
     varying vec3 passagePoint;
     float fixture(vec3 offset,vec3 n) {
       float r2=dot(offset,offset);
       float facing=max(0.,dot(n,offset)*inversesqrt(max(.003,r2)));
       float cone=smoothstep(.39,.98,offset.y*inversesqrt(max(.003,r2)));
       return (.12+.88*facing)*(.88+.68*cone)/(.33+r2);
     }
     float pools(vec3 p, vec3 n, float row) {
       vec4 pair=texture2D(lampPositions, vec2(.5+p.x/256.,row));
       vec3 a=vec3(pair.x,2.22,pair.y)-p;
       vec3 b=vec3(pair.z,2.22,pair.w)-p;
       return fixture(a,n)*(1.-smoothstep(2.28,3.31,abs(a.x)))
             +fixture(b,n)*(1.-smoothstep(2.28,3.31,abs(b.x)));
     }
   ` +
      shader.fragmentShader.replace('#include <lights_fragment_begin>', localSun).replace(
        '#include <lights_fragment_end>',
        `
     #include <lights_fragment_end>
     vec3 pHall=passagePoint;
     vec3 flatNormal=inverseTransformDirection(normal,viewMatrix);
     float row=pHall.z<0.?.125:.375;
     float hallLight=pools(pHall,flatNormal,row);
     float sideRange=abs(abs(pHall.z)-6.);
     float warm=hallLight*(1.-smoothstep(1.29,2.16,sideRange));
     if(abs(pHall.z)>6.3)
       warm+=1.22*pools(pHall,flatNormal,row+.5)*smoothstep(6.3,7.76,abs(pHall.z));
     float shaft=abs(pHall.x+53.)<abs(pHall.x-30.)?-53.:30.;
     float land=pHall.x-shaft;
     // Out over the passage the landing's lamps fade away. They used to stop in
     // a straight line across its ceiling and beam.
     float over=abs(pHall.z);
     if(abs(land)<5.1 && over<7.2){
       float reach=(1.-smoothstep(4.9,7.2,over))*mix(1.,1.-smoothstep(3.2,5.1,abs(land)),smoothstep(4.6,5.3,over));
       float downlight=fixture(vec3(-land,2.11-pHall.y,sign(pHall.z)*3.78-pHall.z),flatNormal);
       float sconce=fixture(vec3(sign(land)*4.51-land,1.87-pHall.y,.92-mod(pHall.z+.92,1.84)),flatNormal);
       warm+=(downlight+.49*sconce)*reach;
     }
     reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.96,1.094,.458)*warm;
   `,
      )
  }
  set.set(deck, m)
  return m
}
export function lightPassage(node: T.Group, deck: number) {
  for (const part of node.children)
    if (part instanceof T.InstancedMesh && part.material instanceof T.MeshStandardMaterial) {
      part.material = fixedLight(part.material, deck)
    }
}
