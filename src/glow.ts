import * as T from 'three'
import { screenPass } from './temporal.ts'

// Light scattered inside a lens. Every bright and every dim point spreads the
// same small share of itself, so no threshold cuts lamps out of the picture.
export function glow(renderer: T.WebGLRenderer) {
  const count = 6
  const make = () =>
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false })
  const levels = Array.from({ length: count }, make)
  const u = {
    picture: { value: null as T.Texture | null },
    texel: { value: new T.Vector2() },
    first: { value: true },
    spread: { value: 1 },
  }
  const shrink = screenPass(
    u,
    `uniform sampler2D picture; uniform vec2 texel; uniform bool first;
    vec3 at(float x,float y){return min(textureLod(picture,coord+texel*vec2(x,y),0.).rgb,vec3(60.));}
    // One glittering pixel on the sea must not become a pulsing disc.
    vec4 calm(vec3 c){if(first) c*=1.+3.2*smoothstep(1.15,2.7,max(c.r,max(c.g,c.b))); float w=first ? 1./(1.+.12*max(c.r,max(c.g,c.b))) : 1.; return vec4(c*w,w);}
    void main(){
      vec3 a=at(-2.,2.),b=at(0.,2.),c=at(2.,2.),d=at(-2.,0.),e=at(0.,0.),f=at(2.,0.),g=at(-2.,-2.),h=at(0.,-2.),i=at(2.,-2.);
      vec3 j=at(-1.,1.),k=at(1.,1.),l=at(-1.,-1.),m=at(1.,-1.);
      vec4 s=calm((j+k+l+m)*.25)*.5+(calm((a+b+d+e)*.25)+calm((b+c+e+f)*.25)+calm((d+e+g+h)*.25)+calm((e+f+h+i)*.25))*.125;
      gl_FragColor=vec4(s.rgb/s.a,1.);
    }`,
  )
  const widen = screenPass(
    u,
    `uniform sampler2D picture; uniform vec2 texel; uniform float spread;
    vec3 at(float x,float y){return textureLod(picture,coord+texel*vec2(x,y),0.).rgb;}
    void main(){
      vec3 c=at(0.,0.)*4.+(at(-1.,0.)+at(1.,0.)+at(0.,-1.)+at(0.,1.))*2.+at(-1.,-1.)+at(1.,-1.)+at(-1.,1.)+at(1.,1.);
      gl_FragColor=vec4(c/16.,spread);
    }`,
  )
  const mat = widen.material as T.ShaderMaterial
  mat.transparent = true
  mat.blending = T.CustomBlending
  mat.blendSrc = T.SrcAlphaFactor
  mat.blendDst = T.OneMinusSrcAlphaFactor
  return {
    release() {
      for (const level of levels) level.setSize(1, 1)
    },
    get texture() {
      return levels[0].texture
    },
    // A few dozen pixels that stand for the whole picture.
    get overview() {
      return levels[count - 1].texture
    },
    draw(picture: T.Texture, width: number, height: number) {
      let w = width,
        h = height,
        source = picture
      const { autoClear } = renderer
      for (const [i, level] of levels.entries()) {
        u.texel.value.set(1 / w, 1 / h)
        w = Math.max(1, Math.round(w / 2))
        h = Math.max(1, Math.round(h / 2))
        level.setSize(w, h)
        u.first.value = !i
        u.picture.value = source
        renderer.setRenderTarget(level)
        shrink.render(renderer)
        source = level.texture
      }
      renderer.autoClear = false
      for (let i = count - 1; i > 0; i--) {
        u.picture.value = levels[i].texture
        u.texel.value.set(1 / levels[i].width, 1 / levels[i].height)
        u.spread.value = 0.54
        renderer.setRenderTarget(levels[i - 1])
        widen.render(renderer)
      }
      renderer.autoClear = autoClear
    },
  }
}

// The eye settles on the light around it. The range is narrow on purpose:
// a cellar stays darker than a deck, but its corners can be read.
export function adaptation(renderer: T.WebGLRenderer) {
  const make = () =>
    new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
  let [now, last] = [make(), make()]
  const u = {
    overview: { value: null as T.Texture | null },
    before: { value: null as T.Texture | null },
    rate: { value: 1 },
    range: { value: new T.Vector2(1, 1) },
    aim: { value: 0.27 },
  }
  const pass = screenPass(
    u,
    `uniform sampler2D overview,before; uniform float rate,aim; uniform vec2 range;
    void main(){
      float sum=0.,weight=0.;
      for(int y=0;y<7;++y)for(int x=0;x<7;++x){
        vec2 p=(vec2(float(x),float(y))+.5)/7.;
        float w=1.2-length(p-.5);
        sum+=w*log(.004+dot(min(textureLod(overview,p,0.).rgb,vec3(4.)),vec3(.2126,.7152,.0722)));
        weight+=w;
      }
      float want=clamp(pow(aim/exp(sum/weight),.3),range.x,range.y);
      float old=textureLod(before,vec2(.5),0.).r;
      gl_FragColor=vec4(old>.01 ? mix(old,want,rate) : want,0.,0.,1.);
    }`,
  )
  return {
    get texture() {
      return now.texture
    },
    draw(overview: T.Texture, dt: number, low: number, high: number) {
      ;[now, last] = [last, now]
      u.overview.value = overview
      u.before.value = last.texture
      u.range.value.set(low, high)
      u.rate.value = 1 - Math.exp(-dt * 1.7)
      renderer.setRenderTarget(now)
      pass.render(renderer)
    },
  }
}
