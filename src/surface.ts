import * as T from 'three'
import { onPhone } from './assets.ts'

// Fine-scale relief is independent of the colour of the boards, printed
// carpets and woven fabric. The shared mip chain filters out fibres and
// pores as their projected width falls below a pixel.
let relief: T.DataTexture | undefined
function grain() {
  if (relief) return relief
  const n = 256
  const field = new Uint8Array(n * n * 4)
  let seed = 1912
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const i = (y * n + x) * 4
      const u = (x * Math.PI) / 4,
        v = (y * Math.PI) / 4
      const fibre = Math.cos(u) * Math.cos(v)
      field[i] = seed >>> 24
      field[i + 1] = Math.round(128 + 58 * (Math.cos(2 * u) + Math.cos(2 * v)) * 0.52 + 60 * fibre)
      field[i + 2] = 128
      field[i + 3] = 255
    }
  }
  relief = new T.DataTexture(field, n, n)
  relief.name = 'Pores and linen weave'
  relief.wrapS = relief.wrapT = T.RepeatWrapping
  relief.magFilter = T.LinearFilter
  relief.minFilter = T.LinearMipmapLinearFilter
  relief.generateMipmaps = true
  relief.needsUpdate = true
  return relief
}

export function surface(mat: T.MeshStandardMaterial, tile: number) {
  const varnish = [0, 1, 20, 31].includes(tile)
  const teak = tile === 10 || tile === 21
  const cloth = [8, 9, 25, 26, 28, 30, 32, 33, 37].includes(tile)
  const carving = [2, 4, 14, 22, 29].includes(tile)
  if (varnish) mat.roughness = tile === 0 ? 0.435 : 0.344
  if (teak) mat.roughness = 0.61
  if (cloth) mat.roughness = tile === 26 || tile === 33 ? 0.58 : 0.87
  if (tile === 36) mat.roughness = 0.314
  // All variants share a program. This also avoids compiling another
  // shader for every light rig just because a room has a different carpet.
  const profile = cloth
    ? new T.Vector4(5, 5, 0, 0.116)
    : varnish || teak
      ? new T.Vector4(teak ? 8 : 4, teak ? 1.25 : 0.49, teak ? 0.084 : 0.049, 0)
      : new T.Vector4(3, 3, carving ? 0.025 : 0, 0)
  mat.bumpScale = carving ? 0.126 : cloth ? 0.018 : teak ? 0.077 : 0.041
  const aged = !onPhone()
  mat.customProgramCacheKey = () => 'atlas-surface-2' + aged
  mat.userData.finish = 'atlas ' + profile.toArray().join()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.finishDetail = { value: grain() }
    shader.uniforms.grainProfile = { value: profile }
    // Feet, spilt water and sun: no floor on a ship in service is one colour
    // from wall to wall. The pattern belongs to the ship, not to the world, or
    // it would slide over the decks as she goes down.
    if (aged)
      shader.vertexShader =
        'varying vec3 agePlace; varying float ageUp;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 aged=vec4(transformed,1.);
          vec3 agedUp=normal;
          #ifdef USE_INSTANCING
          aged=instanceMatrix*aged;
          agedUp=mat3(instanceMatrix)*(agedUp/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
          #endif
          agePlace=aged.xyz;
          ageUp=normalize(agedUp).y;`,
        )
    shader.fragmentShader =
      (aged ? 'varying vec3 agePlace; varying float ageUp;\n' : '') +
      'uniform sampler2D finishDetail; uniform vec4 grainProfile;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        vec2 pores=texture2D(finishDetail,vMapUv*grainProfile.xy).rg-.5;
        float fine=dot(pores,grainProfile.zw);
        float value=dot(sampledDiffuseColor.rgb,vec3(.3,.6,.1));
        float heightField=value*bumpScale+fine;
        roughnessFactor=clamp(roughnessFactor-fine*1.12+(.26-value)*.089,.195,.965);
        diffuseColor.rgb*=1.+fine*.82;
      ` +
            (aged
              ? `
        if(ageUp>.9){
          float patches=texture2D(finishDetail,agePlace.xz*.0043).r,
            broad=texture2D(finishDetail,agePlace.zx*.00117+.37).r,
            spots=texture2D(finishDetail,agePlace.xz*.0213+.71).r;
          float wear=patches*.4+broad*.38+spots*.22-.5;
          float stain=smoothstep(.66,.86,patches*.55+spots*.45);
          float gray=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gray)*vec3(1.04,1.,.94),clamp(.1+wear*.7,0.,.34));
          diffuseColor.rgb*=(1.+wear*.72)*(1.-.2*stain);
          roughnessFactor=clamp(roughnessFactor+wear*.3-.1*stain,.195,.97);
        }`
              : ''),
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        // Use derivatives of the samples already read for colour and gloss
        // in place of three additional forward-difference texture fetches.
        vec2 slope = vec2(dFdx(heightField),dFdy(heightField));
        normal = perturbNormalArb(-vViewPosition,normal,slope,faceDirection);
      `,
        )
  }
}
