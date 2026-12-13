import * as T from 'three'

// The same ceiling lamps repeat every four metres. Evaluate the two nearest
// light pools from each surface point, independently of where the camera is.
// This keeps the entire passage lit without hundreds of WebGL point lights.
const variants = new WeakMap<T.MeshStandardMaterial, Map<number, T.MeshStandardMaterial>>()
function fixedLight(source: T.MeshStandardMaterial, start: number) {
  let set = variants.get(source)
  if (!set) {
    set = new Map()
    variants.set(source, set)
  }
  const cached = set.get(start)
  if (cached) return cached
  const m = source.clone()
  const hook = source.onBeforeCompile
  m.customProgramCacheKey = () => source.customProgramCacheKey() + '-corridor-v2'
  m.onBeforeCompile = (shader, renderer) => {
    hook.call(m, shader, renderer)
    shader.uniforms.lampStart = { value: start }
    shader.vertexShader =
      'varying vec3 passagePoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     vec4 shipPoint = modelMatrix * instanceMatrix * vec4(transformed, 1.);
     passagePoint = shipPoint.xyz - vec3(0.,modelMatrix[3].y,0.);
     #include <project_vertex>`,
      )
    shader.fragmentShader =
      `
     uniform float lampStart;
     varying vec3 passagePoint;
     float fixture(vec3 offset,vec3 n) {
       float r2=dot(offset,offset);
       float facing=max(0.,dot(n,offset)*inversesqrt(max(.003,r2)));
       return (.18+.82*facing)/(.33+r2);
     }
   ` +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
     #include <lights_fragment_end>
     vec3 pHall=passagePoint;
     vec3 flatNormal=inverseTransformDirection(normal,viewMatrix);
     float beam=mod(pHall.x-lampStart,4.);
     vec3 lamp=vec3(-beam,2.22-pHall.y,sign(pHall.z)*6.-pHall.z);
     float hallLight=fixture(lamp,flatNormal)+fixture(lamp+vec3(4.,0.,0.),flatNormal);
     float sideRange=abs(abs(pHall.z)-6.);
     float warm=hallLight*(1.-smoothstep(1.29,2.16,sideRange));
     float shaft=abs(pHall.x+53.)<abs(pHall.x-30.)?-53.:30.;
     float land=pHall.x-shaft;
     if(abs(land)<5.1 && abs(pHall.z)<5.4){
       float downlight=fixture(vec3(-land,2.11-pHall.y,sign(pHall.z)*3.78-pHall.z),flatNormal);
       float sconce=fixture(vec3(sign(land)*4.51-land,1.87-pHall.y,.92-mod(pHall.z+.92,1.84)),flatNormal);
       warm+=downlight+.49*sconce;
     }
     reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.12,.681,.342)*warm;
   `,
      )
  }
  set.set(start, m)
  return m
}
export function lightPassage(node: T.Group, initialX: number) {
  for (const part of node.children)
    if (part instanceof T.InstancedMesh && part.material instanceof T.MeshStandardMaterial) {
      part.material = fixedLight(part.material, initialX)
    }
}
