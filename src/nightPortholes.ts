import * as T from 'three'

export const cabinPorts = [8.6, 10.15, 11.7, 13.25]

// Eight panes share one draw. Compute sightlines in world space so the
// horizon stays level when the cabin rolls and the waterline rises.
export function cabinGlass(ship: T.Group) {
  const geometry = new T.BufferGeometry()
  const positions: number[] = [],
    coords: number[] = []
  for (const side of [-1, 1])
    for (const z of cabinPorts) {
      function vertex(u: number, v: number) {
        positions.push(side * 3.718, 1.78 + v * 0.277, z + u * 0.277)
        coords.push(u, v)
      }
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24,
          b = ((i + 1) * Math.PI) / 24
        vertex(0, 0)
        vertex(Math.cos(a), Math.sin(a))
        vertex(Math.cos(b), Math.sin(b))
      }
    }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  const uniforms = { time: { value: 0 }, power: { value: 0 }, flare: { value: 0 } }
  const panes = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      varying vec3 world;
      varying vec2 pane;
      void main(){
        pane=uv;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader: `
      varying vec3 world;
      varying vec2 pane;
      uniform float time;
      uniform float power;
      uniform float flare;
      float hash(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main(){
        vec3 d=normalize(world-cameraPosition);
        float radius=length(pane);
        float haze=exp(-abs(d.y)*8.);
        vec3 sky=mix(vec3(.002,.006,.021),vec3(.048,.091,.15),haze);
        vec2 grid=d.zy*74.+vec2(sign(d.x)*193.,0.);
        vec2 centre=.24+.52*vec2(hash(floor(grid)+14.),hash(floor(grid)-7.));
        float star=step(.956,hash(floor(grid)))*(1.-smoothstep(.02,.18,length(fract(grid)-centre)));
        sky+=vec3(.63,.79,1.)*star*smoothstep(.004,.08,d.y);
        vec3 sea=mix(vec3(.003,.019,.035),vec3(.025,.052,.088),haze);
        if(d.y<.003){
          // Compress the distant wave field to avoid subpixel scintillation.
          float range=max(.1,world.y)/max(-d.y,.002);
          vec2 p=world.xz+d.xz*range;
          float farSea=smoothstep(12.,56.,range);
          vec2 q=vec2(42.*d.z,150.*log(1.+max(0.,-d.y)*2.));
          float bend=sin(q.x*.72+q.y*.27+time*.35)+.6*cos(q.x*.37-q.y*.68);
          float swell=sin(q.y+.6*sin(q.x+time*.48)+time*.83+bend);
          float facets=sin(q.x*1.8+sin(q.y*.47-time)+swell*1.4);
          float gleam=max(0.,.63*swell+.37*facets);
          float lane=exp(-6.*abs(d.z+.105+.036*facets));
          float distant=(.018+.48*lane)*gleam*gleam*gleam*(.66+.34*sin(q.y*1.45+q.x+bend));
          float nearWave=sin(p.x*1.1+time+sin(p.y*1.9))+sin(p.y*2.6-time*.7);
          float ripple=sin(p.x*5.+p.y*7.+nearWave*3.+time);
          float closeLight=pow(max(0.,.38*nearWave+.32*ripple),5.);
          float sparkle=mix(closeLight,distant,farSea)*smoothstep(.0,.035,-d.y);
          sea+=vec3(.36,.64,.92)*sparkle;
        }
        vec3 view=mix(sea,sky,smoothstep(-.003,.003,d.y));
        view+=vec3(.12,.16,.23)*flare;
        float level=world.y+.017*sin(world.z*7.+time*2.);
        view=mix(vec3(.002,.035,.048)*exp(min(0.,level)),view,smoothstep(-.01,.01,level));
        float edge=smoothstep(.76,1.,radius);
        float reflection=exp(-16.*abs(pane.x+.29*pane.y+.38))*.12;
        view+=vec3(1.,.65,.33)*power*(reflection+.12*edge)*smoothstep(-.4,.8,pane.y);
        view*=1.-.68*smoothstep(.90,1.,radius);
        gl_FragColor=vec4(view,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  ship.add(panes)
  return (visible: boolean, t: number, power: number, flare: number) => {
    panes.visible = visible
    uniforms.time.value = t
    uniforms.power.value = power
    uniforms.flare.value = flare
  }
}
