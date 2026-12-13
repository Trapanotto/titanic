import * as T from 'three'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Use the existing depth buffer for contact shading. A second geometry pass would
// double the cost of drawing the ocean reflection and the people aboard.
export function optics(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.32, 0.38, 1.24)
  const u = {
    colorFrame: { value: target.texture },
    depthFrame: { value: target.depthTexture },
    pixel: { value: new T.Vector2(1, 1) },
    nearClip: { value: 0.1 },
    focal: { value: 500 },
  }
  const grade = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
   varying vec2 coord;
   uniform sampler2D colorFrame;
   uniform sampler2D depthFrame;
   uniform float nearClip;
   uniform float focal;
   uniform vec2 pixel;
   float depth(vec2 p){return nearClip/(1.-texture2D(depthFrame,p).x+nearClip/5400.);}
   void main(){
    vec3 col=texture2D(colorFrame,coord).rgb;
    float d=depth(coord);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(d<70.){
     float r=clamp(.65*focal/d,4.,57.);
     float ao=0.;
     vec2 normal=vec2(cos(grain*6.283),sin(grain*6.283));
     for(int i=0;i<14;i++){
       normal=mat2(-.73737,.67549,-.67549,-.73737)*normal;
       float offset=1.+pow((float(i)+grain)/14.,1.6)*r;
       vec2 delta=pixel*offset*normal;
       float spread=max(.005,d*offset/focal);
       float a=(d-depth(coord+delta))/spread, b=(d-depth(coord-delta))/spread;
       float ax=a*inversesqrt(1.+a*a),bx=b*inversesqrt(1.+b*b);
       float limit=1.-smoothstep(.36,1.38,max(a,b)*spread);
       ao+=clamp(ax+bx-.064,0.,1.)*limit;
     }
     col*=1.-.68*ao/14.;
    }
    vec2 q=coord-.5;
    col*=1.-.68*dot(q,q);
    col=pow(max(col,vec3(.0)),vec3(1.035,1.015,.983));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain-.5)*.012;
   }`,
    }),
  )
  const size = new T.Vector2()
  return (scene: T.Scene, camera: T.PerspectiveCamera, night: boolean) => {
    renderer.getDrawingBufferSize(size)
    if (size.x !== target.width || size.y !== target.height) {
      target.setSize(size.x, size.y)
      bloom.setSize(size.x, size.y)
      u.pixel.value.set(1 / size.x, 1 / size.y)
    }
    u.nearClip.value = camera.near
    u.focal.value = (size.y * 0.5) / Math.tan((camera.fov * Math.PI) / 360)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    bloom.strength = night ? 0.16 : 0.174
    bloom.threshold = night ? 0.75 : 1.54
    bloom.render(renderer, target, target, 0, false)
    renderer.setRenderTarget(null)
    grade.render(renderer)
  }
}
