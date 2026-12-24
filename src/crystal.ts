import * as T from 'three'

// Table glass without a transmission pass: nearly invisible where one looks
// straight through it, bright along the rim and wherever a lamp is reflected.
export const crystal = new T.MeshStandardMaterial({
  color: 0xb9c6c8,
  roughness: 0.05,
  metalness: 0.4,
  transparent: true,
  depthWrite: false,
  envMapIntensity: 1,
})
crystal.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float edgeOn=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
    diffuseColor.a=clamp(.04+.7*pow(edgeOn,3.5)+.3*dot(reflectedLight.directSpecular,vec3(.33)),0.,.9);
    #include <opaque_fragment>`,
  )
}
crystal.customProgramCacheKey = () => 'lead-crystal'
