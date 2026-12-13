import * as T from 'three'
import { rng } from './craft.ts'

// A launch point slides along the rising bow. The analytical trajectories follow
// the clock used by the sea, so rewinding the film has no particle history to reset.
export function bowSpray(uniforms: Record<string, T.IUniform>) {
  const samples = 5340,
    random = rng(1912)
  const seeds = new Float32Array(samples * 3)
  const wind = new Float32Array(samples * 2)
  for (let n = 0; n < samples; n++) {
    seeds.set([random(), (n % 2 ? 1 : -1) * (0.001 + random()), random()], 3 * n)
    wind.set([random(), random()], 2 * n)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  geo.setAttribute('wind', new T.BufferAttribute(wind, 2))
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: uniforms.time,
      night: uniforms.night,
      haze: uniforms.haze,
      wake: uniforms.wake,
      twilight: uniforms.twilight,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time,wake,night,haze,twilight;
      attribute vec2 wind;
      varying float opacity;
      varying vec3 foam;
      void main(){
        float s=sign(position.y);
        float pulse=sin(2.68*time+s)*.51+sin(time*4.238)*.25;
        float age=fract(position.x+time*(.813+.38*wind.y));
        float lift=(.63+wind.y*.456)*(1.-.723*night+.515*twilight);
        float launch=1.18+21.94*pow(abs(position.y),1.64);
        float run=launch+age*(8.56+3.55*position.z);
        float z=.366*launch+.204+(.58+position.z*4.5)*age+.568*wind.x;
        // At the waterline a sheet of fine spray has much less vertical
        // speed than the individual droplets that break loose from its crest.
        float spread=fract(dot(wind,vec2(15.37,71.19)));
        float ejection=(2.74+wind.x*2.54+pulse)*(.448+.69*spread);
        float y=.282+.346*exp(-.096*abs(launch-5.8))+age*ejection-4.905*age*age;
        y*=lift*(1.-launch*.019);
        vec4 mv=viewMatrix*vec4(134.53-run,y,s*z,1.);
        float mist=step(.648,wind.x);
        float pointScale=mix(.041+wind.x*.048,.396+position.z*.611,mist);
        gl_PointSize=clamp(pointScale*541.*projectionMatrix[1][1]/max(1.,-mv.z),1.,68.);
        gl_Position=projectionMatrix*mv;
        opacity=wake*(1.-.81*haze)*(1.-.26*night)*mix(.555,.073,mist)*smoothstep(0.,.21,age)*(1.-smoothstep(.59,.979,age))*(1.-smoothstep(5.,24.,launch)*.718);
        foam=mix(vec3(.79,.926,1.),vec3(.06,.096,.12),night)+twilight*vec3(.522,.423,.363);
      }`,
    fragmentShader: `
      varying float opacity;
      varying vec3 foam;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(foam,opacity*(1.-smoothstep(0.,1.,dot(p,p))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const spray = new T.Points(geo, mat)
  spray.frustumCulled = false
  spray.name = 'Bow spray'
  return spray
}
