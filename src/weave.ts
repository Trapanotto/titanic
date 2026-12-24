import * as T from 'three'

// A repeat is 52 mm of twill, with a reverse in the bias every 6.5 mm.
// Generate once in cloth coordinates. Ordinary mipmaps filter the threads
// to a flat mean as soon as they become smaller than a pixel.
function twill() {
  const n = 128
  const pixels = new Uint8Array(n * n)
  let seed = 4902
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const bias = Math.abs((x % 32) - 16)
      const yarn = Math.cos(((bias - y) * Math.PI) / 3.2)
      const catchLight = Math.cos((y * Math.PI) / 2) * Math.cos((x * Math.PI) / 2)
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      pixels[y * n + x] = Math.round(128 + 21 * yarn + 9 * catchLight + 35 * (seed / 4294967296 - 0.5))
    }
  }
  const image = new T.DataTexture(pixels, n, n, T.RedFormat)
  image.wrapS = image.wrapT = T.RepeatWrapping
  image.minFilter = T.LinearMipmapLinearFilter
  image.magFilter = T.LinearFilter
  image.generateMipmaps = true
  image.needsUpdate = true
  return image
}

const threads = twill()

// Black worsted still shows its folds: the nap scatters a little light. Coat
// and sleeves share this, else the arms look cut from another cloth.
export const nap = `
 float worn=1.-smoothstep(.0,.075,dot(c,vec3(.3,.5,.2)));
 diffuseColor.rgb*=c*(1.+1.5*worn);
 diffuseColor.rgb+=worn*(.027+.05*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5))*vec3(1.,.98,1.04);`

// The lift is meant for shade. In full sun black stays black.
export const napInSun = `
 reflectedLight.directDiffuse*=1.-.62*worn;
 reflectedLight.directSpecular*=1.-.5*worn;
 #include <lights_fragment_end>`

export function woven(material: T.MeshStandardMaterial, sleeve = false) {
  const patch = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + (sleeve ? '-sleeve' : '-suiting')
  material.onBeforeCompile = (shader, renderer) => {
    patch.call(material, shader, renderer)
    shader.uniforms.twill = { value: threads }
    shader.vertexShader =
      'varying vec2 weaveUv;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         // The bind pose keeps the grain attached when a sleeve bends.
         weaveUv = vec2(position.x + position.z * .78,position.y) / .052;`,
      )
    shader.fragmentShader =
      'uniform sampler2D twill; varying vec2 weaveUv;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float yarn=texture2D(twill,weaveUv).r-.502;
         ${sleeve ? 'if (vMapUv.x>.3333 && vMapUv.x<.6667 && vMapUv.y<.191) yarn=0.;' : ''}
         diffuseColor.rgb *= 1. + 1.46*yarn;
         roughnessFactor=clamp(roughnessFactor-.43*yarn,.4,.98);`,
      )
  }
  return material
}
