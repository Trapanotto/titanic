import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export const screenVertex = 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'

// Integrate only the illuminated parts of the line from eye to surface.
// Use the same shadow comparison as the room, so glazing, people and even
// the ribs of the staircase dome interrupt the beam in three dimensions.
export function scattering(frame: T.WebGLRenderTarget) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const u = {
    shadowDepth: { value: null as T.DepthTexture | null },
    viewDepth: { value: frame.depthTexture },
    toLight: { value: new T.Matrix4() },
    lightDir: { value: new T.Vector3() },
    slope: { value: new T.Vector2() },
    nearClip: { value: 0 },
    power: { value: 0 },
  }
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader: `
      varying vec2 coord;
      uniform highp sampler2DShadow shadowDepth;
      uniform sampler2D viewDepth;
      uniform mat4 toLight;
      uniform vec3 lightDir;
      uniform vec2 slope;
      uniform float nearClip,power;
      void main(){
        float depth=nearClip/(1.-texture2D(viewDepth,coord).r+nearClip/5400.);
        vec3 ray=vec3((2.*coord-1.)*slope,-1.);
        float distanceToEye=min(18.,depth*length(ray));
        ray=normalize(ray);
        float facing=max(0.,dot(ray,lightDir));
        float phase=.42+.38*facing+1.24*pow(facing,5.);
        float stride=distanceToEye/40.;
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 delta=mat3(toLight)*ray*stride;
        vec3 p=toLight[3].xyz+delta*noise;
        float amount=0.;
        for(int i=0; i<40; ++i){
          vec2 edge=min(p.xy,1.-p.xy);
          amount+=texture(shadowDepth,p)*smoothstep(0.,.035,min(edge.x,edge.y));
          p+=delta;
        }
        gl_FragColor=vec4(amount*stride*phase*power,depth,0.,1.);
      }`,
    }),
  )
  return {
    texture: target.texture,
    draw(renderer: T.WebGLRenderer, sun: T.DirectionalLight, eye: T.PerspectiveCamera) {
      target.setSize(Math.ceil(frame.width / 3), Math.ceil(frame.height / 3))
      u.nearClip.value = eye.near
      u.slope.value.set(1 / eye.projectionMatrix.elements[0], 1 / eye.projectionMatrix.elements[5])
      u.shadowDepth.value = sun.shadow.map!.depthTexture
      u.toLight.value.multiplyMatrices(sun.shadow.matrix, eye.matrixWorld)
      u.lightDir.value
        .subVectors(sun.position, sun.target.position)
        .transformDirection(eye.matrixWorldInverse)
      u.power.value = 0.0064 * Math.min(sun.intensity, 18)
      renderer.setRenderTarget(target)
      pass.render(renderer)
    },
  }
}
