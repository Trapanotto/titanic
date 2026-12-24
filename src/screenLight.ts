import * as T from 'three'
import { screenPass } from './temporal.ts'

// View space from depth, and the surface record packed by surfaces.ts.
export const screenLibrary = `
uniform highp sampler2D depthFrame;
uniform sampler2D colorFrame;
uniform vec2 pixel;
uniform vec4 lensMap; // xy: screen to slope, zw: slope at the left lower corner
uniform float nearClip,phase;
float depthAt(vec2 p){return nearClip/(1.-textureLod(depthFrame,p,0.).x+nearClip/5400.);}
vec3 place(vec2 uv,float d){return vec3((uv*lensMap.xy+lensMap.zw)*d,-d);}
vec2 screen(vec3 p){return (p.xy/-p.z-lensMap.zw)/lensMap.xy;}
struct Record { bool solid; bool metal; float shade,rough,mirror; };
Record recordOf(float a){
  float v=floor(a-1.5), top=floor(v/128.);
  return Record(a>1.75,mod(floor(v/64.),2.)>.5,top/7.,mod(floor(v/8.),8.)/7.,mod(v,8.)/7.);
}
// The flatter of the two neighbours on each axis lies on the same surface.
vec3 normalAt(vec2 uv,vec3 p){
  vec2 x=vec2(pixel.x,0.), y=vec2(0.,pixel.y);
  vec3 r=place(uv+x,depthAt(uv+x))-p, l=p-place(uv-x,depthAt(uv-x));
  vec3 u=place(uv+y,depthAt(uv+y))-p, d=p-place(uv-y,depthAt(uv-y));
  return normalize(cross(abs(r.z)<abs(l.z) ? r : l,abs(u.z)<abs(d.z) ? u : d));
}
float weave(vec2 p){return fract(52.982*fract(dot(p+phase*5.588,vec2(.06711056,.00583715))));}
`
export type ScreenState = {
  depthFrame: { value: T.Texture | null }
  colorFrame: { value: T.Texture | null }
  pixel: { value: T.Vector2 }
  lensMap: { value: T.Vector4 }
  nearClip: { value: number }
  phase: { value: number }
}

// Two results per half-size pixel: how open the surface is to its surroundings
// with the light bounced by its neighbours, and whether something small stands
// between it and the sun which the shadow map is too coarse to hold.
export function occlusion(renderer: T.WebGLRenderer, shared: ScreenState) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const u = {
    ...shared,
    toSun: { value: new T.Vector3() },
    sunlit: { value: false },
    slices: { value: 2 },
  }
  const pass = screenPass(
    u,
    screenLibrary +
      `uniform vec3 toSun; uniform bool sunlit; uniform int slices;
    void main(){
      vec2 uv=(floor(coord/pixel)+.5)*pixel;
      float d=depthAt(uv);
      if(textureLod(colorFrame,uv,0.).a<1.75 || d>700.){ gl_FragColor=vec4(0.,0.,0.,64.); return; }
      vec3 p=place(uv,d), n=normalAt(uv,p), view=normalize(-p);
      p*=.9985;
      float noise=weave(gl_FragCoord.xy), second=fract(noise*7.13+.618*phase);
      // A hand's breadth in a cabin, a deck's height from a mile away.
      float radius=clamp(d*.032,.5,5.);
      float reach=clamp(radius/(d*lensMap.y*pixel.y),3.,90.);
      float open=0.; vec3 bounce=vec3(0.);
      for(int k=0;k<slices;++k){
        float phi=(float(k)+noise)*3.14159265/float(slices);
        vec2 way=vec2(cos(phi),sin(phi));
        vec3 dir=vec3(way,0.), ortho=dir-dot(dir,view)*view, axis=normalize(cross(ortho,view));
        vec3 flat3=n-axis*dot(n,axis);
        float size=max(1e-4,length(flat3));
        float cosN=clamp(dot(flat3,view)/size,-1.,1.);
        float angle=sign(dot(ortho,flat3))*acos(cosN);
        vec2 low=vec2(cos(angle+1.5707963),cos(angle-1.5707963)), top=low;
        for(int i=0;i<4;++i){
          vec2 o=way*(1.4+reach*pow((float(i)+second)/4.,1.7))*pixel;
          for(int side=0;side<2;++side){
            vec2 q=side==0 ? uv+o : uv-o;
            q=(floor(q/pixel)+.5)*pixel;
            vec3 v=place(q,depthAt(q))-p;
            float l=max(1e-4,length(v));
            float near=clamp(1.35-l/radius*1.35,0.,1.);
            float h=dot(v/l,view);
            // Ropes and rails are thin: where the ground behind them reappears,
            // light passes and the horizon sinks again.
            if(side==0){ h=mix(low.x,h,near); top.x=h>top.x ? h : mix(top.x,h,.3); }
            else { h=mix(low.y,h,near); top.y=h>top.y ? h : mix(top.y,h,.3); }
            float faces=max(0.,dot(n,v/l)-.06)*near;
            if(faces>0.) bounce+=min(textureLod(colorFrame,q,0.).rgb,vec3(3.))*faces;
          }
        }
        float a=-acos(clamp(top.y,-1.,1.)), b=acos(clamp(top.x,-1.,1.));
        open+=size*.25*(2.*cosN+2.*(a+b)*sin(angle)-cos(2.*a-angle)-cos(2.*b-angle));
      }
      open=clamp(open/float(slices),0.,1.);
      bounce/=float(slices*8);
      float clear=1.;
      if(sunlit){
        float facing=dot(n,toSun);
        if(facing>.02){
          float far=clamp(d*.055,.13,1.6), step=far/10.;
          vec3 at=p+n*(.0022*d+.0015);
          for(int i=0;i<10;++i){
            vec3 r=at+toSun*step*(float(i)+.25+noise*.9);
            if(r.z>-nearClip) break;
            vec2 q=screen(r);
            if(any(lessThan(q,vec2(0.))) || any(greaterThan(q,vec2(1.)))) break;
            float gap=-r.z-depthAt(q);
            if(gap>.0009*d+.0006 && gap<step*3.+.034*d){ clear=smoothstep(.55,1.,float(i)/10.); break; }
          }
        }
      }
      // Openness in whole steps, sunlight in the fraction.
      gl_FragColor=vec4(bounce,floor(open*63.+noise)+.96*clear);
    }`,
  )
  return {
    target,
    draw(frame: T.WebGLRenderTarget, sun: T.Vector3 | null, level: number) {
      target.setSize(Math.ceil(frame.width / 2), Math.ceil(frame.height / 2))
      u.sunlit.value = !!sun
      if (sun) u.toSun.value.copy(sun)
      u.slices.value = level ? 1 : 2
      renderer.setRenderTarget(target)
      pass.render(renderer)
    },
  }
}

// Follow mirrored rays through the picture. Where they leave it, the light
// probe already contained in the colour remains.
export function reflections(renderer: T.WebGLRenderer, shared: ScreenState) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const u = {
    ...shared,
    steps: { value: 22 },
  }
  const pass = screenPass(
    u,
    screenLibrary +
      `uniform int steps;
    void main(){
      gl_FragColor=vec4(0.);
      vec2 uv=(floor(coord/pixel)+.5)*pixel;
      Record s=recordOf(textureLod(colorFrame,uv,0.).a);
      float rough=s.rough;
      if(!s.solid || rough>.52) return;
      float d=depthAt(uv);
      if(d>260.) return;
      vec3 p=place(uv,d), flat3=normalAt(uv,p), n=flat3, eye=normalize(p);
      float noise=weave(gl_FragCoord.xy), second=fract(noise*11.7+.618*phase)*6.2831853;
      // Rough surfaces scatter their rays; successive pictures average them.
      float cone=rough*rough*.55*sqrt(noise);
      vec3 side=normalize(abs(n.y)<.9 ? cross(n,vec3(0.,1.,0.)) : cross(n,vec3(1.,0.,0.)));
      n=normalize(n+cone*(cos(second)*side+sin(second)*cross(n,side)));
      vec3 r=reflect(eye,n);
      float away=1.-smoothstep(.25,.72,r.z);
      if(away<=0.) return;
      float reach=clamp(d*2.4,2.5,60.), before=0.;
      vec3 start=p+flat3*(.003*d+.002);
      for(int i=0;i<steps;++i){
        float t=reach*pow((float(i)+.35+noise*.65)/float(steps),2.);
        vec3 q=start+r*t;
        if(q.z>-nearClip) return;
        vec2 at=screen(q);
        if(any(lessThan(at,vec2(0.))) || any(greaterThan(at,vec2(1.)))) return;
        float gap=-q.z-depthAt(at);
        if(gap>0.){
          if(gap>(t-before)*1.4+.02*d+.03){ before=t; continue; }
          float a=before,b=t;
          for(int k=0;k<5;++k){
            float m=.5*(a+b); vec3 h=start+r*m;
            if(-h.z-depthAt(screen(h))>0.) b=m; else a=m;
          }
          at=screen(start+r*b);
          vec2 edge=smoothstep(vec2(0.),vec2(.09),at)*smoothstep(vec2(0.),vec2(.09),1.-at);
          // The far side of an object is not in the picture.
          float front=smoothstep(.08,-.12,dot(normalAt(at,place(at,depthAt(at))),r));
          float sure=edge.x*edge.y*away*front*(1.-smoothstep(.34,.52,rough))*(1.-smoothstep(.65,1.,b/reach));
          gl_FragColor=vec4(min(textureLod(colorFrame,at,0.).rgb,vec3(7.))*sure,sure);
          return;
        }
        before=t;
      }
    }`,
  )
  return {
    target,
    draw(frame: T.WebGLRenderTarget, level: number) {
      target.setSize(Math.ceil(frame.width / 2), Math.ceil(frame.height / 2))
      u.steps.value = [22, 14, 11][level]
      renderer.setRenderTarget(target)
      pass.render(renderer)
    },
  }
}

// Bring the half-size results to full size along depth edges and apply each to
// the part of the light it concerns.
export function combine(renderer: T.WebGLRenderer, shared: ScreenState) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const u = {
    ...shared,
    openness: { value: null as T.Texture | null },
    mirrored: { value: null as T.Texture | null },
    scatter: { value: null as T.Texture | null },
    shafts: { value: false },
    depthOfShade: { value: 0.92 },
  }
  const pass = screenPass(
    u,
    screenLibrary +
      `uniform sampler2D openness,mirrored,scatter;
    uniform bool shafts; uniform float depthOfShade;
    // A depth-weighted reconstruction keeps light behind furniture silhouettes.
    float shaftsAt(vec2 uv,float d){
      vec2 sum=vec2(0.);
      for(int y=-1;y<=1;++y)for(int x=-1;x<=1;++x){
        vec2 tap=textureLod(scatter,uv+vec2(float(x),float(y))*pixel*2.35,0.).rg;
        float w=1./(1.+abs(tap.y-d)*12.+float(x*x+y*y)*.57);
        sum+=vec2(tap.x,1.)*w;
      }
      return sum.x/max(.001,sum.y);
    }
    void main(){
      vec4 source=textureLod(colorFrame,coord,0.);
      vec3 col=max(source.rgb,vec3(0.));
      float d=depthAt(coord);
      Record s=recordOf(source.a);
      if(s.solid && d<700.){
        vec4 near=vec4(0.), glint=vec4(0.); float clear=0., total=0.;
        ivec2 at=ivec2(gl_FragCoord.xy)/2, limit=textureSize(openness,0)-1;
        // Distance measured across the surface, so a floor seen at a flat
        // angle is not mistaken for a series of edges.
        vec3 p=place(coord,d), n=normalAt(coord,p);
        for(int y=-1;y<=2;++y)for(int x=-1;x<=2;++x){
          ivec2 o=(ivec2(gl_FragCoord.xy)&1)*2-1;
          ivec2 q=clamp(at+ivec2(x,y)*o,ivec2(0),limit);
          vec4 t=texelFetch(openness,q,0);
          vec2 where=(floor((vec2(q)+.5)/vec2(textureSize(openness,0))/pixel)+.5)*pixel;
          float off=abs(dot(place(where,depthAt(where))-p,n));
          float w=1./(1.+off*90./(1.+d*.6)+.0)*exp(-dot(vec2(float(x),float(y))-.25,vec2(float(x),float(y))-.25)*.26);
          w*=w;
          float open=min(63.,floor(t.a))/63.;
          near+=vec4(t.rgb,open)*w; clear+=(t.a>63.5 ? 1. : fract(t.a)/.96)*w; glint+=texelFetch(mirrored,q,0)*w; total+=w;
        }
        near/=total; glint/=total; clear/=total;
        float far=1.-smoothstep(420.,700.,d);
        // Rails and rigging a hundred metres away are thinner than a pixel of
        // this pass. Let the shade fade before it turns into dirt.
        float open=mix(1.,near.a,depthOfShade*far*mix(1.,.3,smoothstep(25.,170.,d)));
        float share=s.shade;
        vec3 plain=col;
        // Bright surfaces light their own corners: the shade keeps their hue.
        vec3 tone=clamp(col/(max(col.r,max(col.g,col.b))+.05),0.,1.);
        vec3 shade=mix(vec3(open),vec3(1.),(1.-open)*tone*.32*open);
        col*=shade*share+clear*(1.-share);
        col+=tone*near.rgb*.8*far;
        float mirror=s.metal ? .66 : .04, rough=s.rough;
        if(glint.a>.002){
          float facing=clamp(dot(n,normalize(-p)),0.,1.);
          vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
          float a=min(r.x*r.x,exp2(-9.28*facing))*r.x+r.y;
          vec2 ab=vec2(-1.04,1.04)*a+r.zw;
          vec3 tint=mix(vec3(1.),tone/max(.25,dot(tone,vec3(.2126,.7152,.0722))),smoothstep(.25,.6,mirror));
          float gain=mirror*ab.x+ab.y;
          // Swap the general surroundings for what is really there.
          col*=1.-glint.a*s.mirror*.97;
          col+=glint.rgb*gain*tint;
        }
      }
      if(shafts) col+=vec3(1.,.628,.302)*shaftsAt(coord,d);
      gl_FragColor=vec4(min(col,vec3(200.)),1.);
    }`,
  )
  return {
    target,
    uniforms: u,
    draw(frame: T.WebGLRenderTarget) {
      target.setSize(frame.width, frame.height)
      renderer.setRenderTarget(target)
      pass.render(renderer)
    },
  }
}
