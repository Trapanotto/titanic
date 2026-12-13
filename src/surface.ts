import * as T from 'three'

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
  mat.customProgramCacheKey = () => 'atlas-surface-1'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.finishDetail = { value: grain() }
    shader.uniforms.grainProfile = { value: profile }
    shader.fragmentShader =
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
      `,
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
