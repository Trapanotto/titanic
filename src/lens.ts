import * as T from 'three'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { scattering, screenVertex } from './scattering.ts'

type Profile = {
  lens: number
  sharpness: number
  shafts: boolean
  vignette: number
  loadLevel: number
}

// Keep the same linear scene shaders on both quality settings. Drawing
// directly to the canvas otherwise recompiles every material on entry.
export function simpleOutput(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const size = new T.Vector2()
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { picture: { value: target.texture } },
      vertexShader: screenVertex,
      fragmentShader: `varying vec2 coord;
    uniform sampler2D picture;
    void main(){
      gl_FragColor=texture2D(picture,coord);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  return (scene: T.Scene, camera: T.PerspectiveCamera) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    pass.render(renderer)
  }
}

// Use the existing depth buffer for contact shading. A second geometry pass would
// double the cost of drawing the ocean reflection and the people aboard.
export function optics(renderer: T.WebGLRenderer) {
  function pipeline(level: number) {
    const target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: level ? 0 : 4,
      depthTexture: new T.DepthTexture(1, 1),
    })
    const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.32, 0.38, 1.24)
    return { target, bloom, beams: scattering(target) }
  }
  // Keep the targets between changes to avoid repeatedly allocating depth
  // and bloom buffers at a threshold. The final grade always runs at native size.
  const pool = [pipeline(0)]
  const u = {
    colorFrame: { value: pool[0].target.texture },
    depthFrame: { value: pool[0].target.depthTexture },
    taps: { value: 14 },
    pixel: { value: new T.Vector2(1, 1) },
    nearClip: { value: 0.1 },
    focal: { value: 500 },
    lens: { value: 0 },
    vignette: { value: 0 },
    sharpness: { value: 0 },
    tour: { value: false },
    shafts: { value: false },
    scatter: { value: pool[0].beams.texture },
    sunPoint: { value: new T.Vector2() },
  }
  const grade = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader: `
   varying vec2 coord;
   uniform sampler2D colorFrame;
   uniform sampler2D depthFrame;
   uniform float nearClip;
   uniform float focal;
   uniform vec2 pixel;
   uniform float lens,sharpness,vignette;
   uniform int taps;
   uniform bool tour,shafts;
   uniform sampler2D scatter;
   uniform vec2 sunPoint;
   float depth(vec2 p){return nearClip/(1.-texture2D(depthFrame,p).x+nearClip/5400.);}
   // A depth-weighted reconstruction keeps light behind furniture silhouettes.
   float shaftsAt(vec2 uv,float d){
     vec2 sum=vec2(0.);
     for(int y=-1;y<=1;++y)for(int x=-1;x<=1;++x){
       vec2 tap=texture2D(scatter,uv+vec2(float(x),float(y))*pixel*2.35).rg;
       float w=1./(1.+abs(tap.y-d)*12.+float(x*x+y*y)*.57);
       sum+=vec2(tap.x,1.)*w;
     }
     return sum.x/max(.001,sum.y);
   }
   void main(){
    vec2 q=coord-.5;
    float radius2=dot(q,q)*2.;
    vec2 uv=.5+q*(1.-.124*lens*(1.-radius2));
    vec3 col=texture2D(colorFrame,uv).rgb;
    float d=depth(uv);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(tour){
      vec2 fringe=q*pixel*radius2*2.9*lens;
      col.r=texture2D(colorFrame,uv+fringe).r;
      col.b=texture2D(colorFrame,uv-fringe).b;
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      vec3 mean=.25*(texture2D(colorFrame,uv+dx).rgb+texture2D(colorFrame,uv-dx).rgb+
                     texture2D(colorFrame,uv+dy).rgb+texture2D(colorFrame,uv-dy).rgb);
      vec3 limit=.18*col+.009;
      vec3 delta=col-mean;
      float edge=taps==14 ? 0. : smoothstep(.21,.85,length(delta)/(length(mean)+.08));
      col+=sharpness*clamp(delta,-limit,limit)*(1.-radius2*.85)*(1.-edge)-delta*.31*edge;
    }
    if(d<70.){
     float r=clamp(.65*focal/d,4.,57.);
     float ao=0.;
     vec3 reflected=vec3(0.);
     vec2 normal=vec2(cos(grain*6.283),sin(grain*6.283));
     for(int i=0;i<taps;i++){
       normal=mat2(-.73737,.67549,-.67549,-.73737)*normal;
       float offset=1.+pow((float(i)+grain)/float(taps),1.6)*r;
       vec2 delta=pixel*offset*normal;
       float spread=max(.005,d*offset/focal);
       float a=(d-depth(uv+delta))/spread, b=(d-depth(uv-delta))/spread;
       float ax=a*inversesqrt(1.+a*a),bx=b*inversesqrt(1.+b*b);
       float limit=1.-smoothstep(.36,1.38,max(a,b)*spread);
       ao+=clamp(ax+bx-.064,0.,1.)*limit;
       if(tour && i>=taps*3/7){
         vec3 incoming=min(vec3(3.),texture2D(colorFrame,uv+delta).rgb);
         reflected+=incoming*max(0.,ax+bx)*limit;
       }
     }
     col*=1.-(tour?.87:.68)*ao/float(taps);
     col+=sqrt(max(col,vec3(0.)))*reflected*(.216/float(taps-taps*3/7));
    }
    if(shafts) col+=vec3(1.,.628,.302)*shaftsAt(uv,d);
    if(tour){
      // The solar image has to be visible in the HDR frame. An intervening
      // wall, handrail or mullion therefore hides the lens star as well.
      if(sunPoint.x>0. && sunPoint.x<1. && sunPoint.y>0. && sunPoint.y<1.){
        vec2 dist=(uv-sunPoint)/pixel*pixel.y;
        float radius=length(dist);
        float source=smoothstep(9.,31.,texture2D(colorFrame,sunPoint).r);
        float crossRay=pow(abs(cos(4.*atan(dist.y,dist.x)+.18)),90.);
        col+=vec3(1.,.566,.15)*source*(crossRay*exp(-radius*22.)*5.2+.12*exp(-radius*6.));
      }
      float lum=dot(max(col,vec3(0.)),vec3(.2126,.7152,.0722));
      col*=mix(vec3(.75,.84,1.05),vec3(1.10,1.03,.96),smoothstep(.01,.64,lum));
      col+=vec3(.002,.004,.009)*(1.-smoothstep(.0,.13,lum));
      col*=1.-vignette*smoothstep(.08,1.,radius2);
    }else col*=1.-.68*dot(q,q);
    col=pow(max(col,vec3(.0)),vec3(1.035,1.015,.983));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain-.5)*(.012+.011*lens);
   }`,
    }),
  )
  const size = new T.Vector2()
  const sunRay = new T.Vector3()
  function present(
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    night: boolean,
    profile?: Profile,
    sun?: T.DirectionalLight,
    interiorSun = false,
  ) {
    renderer.getDrawingBufferSize(size)
    const level = profile?.loadLevel ?? 0
    const { target, bloom, beams } = pool[level] ?? (pool[level] = pipeline(level))
    if (level === 2) size.multiplyScalar(0.8).round()
    if (size.x !== target.width || size.y !== target.height) {
      target.setSize(size.x, size.y)
      const scale = level ? 0.5 : 1
      bloom.setSize(Math.round(size.x * scale), Math.round(size.y * scale))
    }
    u.pixel.value.set(1 / size.x, 1 / size.y)
    u.taps.value = level === 2 ? 5 : level === 1 ? 8 : 14
    u.colorFrame.value = target.texture
    u.depthFrame.value = target.depthTexture
    u.scatter.value = beams.texture
    u.nearClip.value = camera.near
    u.focal.value = (size.y * 0.5) / Math.tan((camera.fov * Math.PI) / 360)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    u.lens.value = profile?.lens ?? 0
    u.vignette.value = profile?.vignette ?? 0
    u.sharpness.value = profile?.sharpness ?? 0
    u.tour.value = !!profile
    u.shafts.value = false
    u.sunPoint.value.set(-1, -1)
    if (profile && sun && !night && sun.intensity > 0) {
      sunRay.subVectors(sun.position, sun.target.position).transformDirection(camera.matrixWorldInverse)
      if (sunRay.z < -0.1) {
        sunRay.applyMatrix4(camera.projectionMatrix)
        u.sunPoint.value.set(sunRay.x * 0.5 + 0.5, sunRay.y * 0.5 + 0.5)
      }
      if (profile.shafts && interiorSun && sun.shadow.map?.depthTexture) {
        beams.draw(renderer, sun, camera)
        u.shafts.value = true
      }
    }
    bloom.strength = profile ? (night ? 0.22 : interiorSun ? 0.205 : 0.142) : night ? 0.16 : 0.174
    bloom.threshold = profile ? (night ? 0.67 : 1.6) : night ? 0.75 : 1.54
    bloom.render(renderer, target, target, 0, false)
    renderer.setRenderTarget(null)
    grade.render(renderer)
  }
  // Upload the shadow receiver and compile the interior scattering pass
  // against a tiny depth texture while the first passage is already visible.
  present.preparePassage = (scene: T.Scene, eye: T.PerspectiveCamera, sun: T.DirectionalLight) => {
    const { target, beams } = pool[0]
    target.setSize(4, 4)
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
    if (sun.shadow.map?.depthTexture) beams.draw(renderer, sun, eye)
  }
  return present
}
