import * as T from 'three'
import type { Quality } from '../core/quality.ts'
import { skyU } from './sky.ts'

/** Blunt crystal: the inner hull of a few random planes gives long flat faces with sharp ridges. */
function crystal(rnd: () => number, n: number, flat: number) {
  const P: [number, number, number, number][] = [[0.25 - rnd() * 0.5, 0.94, 0.25 - rnd() * 0.5, 1.02 - flat * 0.2]]
  for (let i = 0; i < n; i++) {
    const a = ((i * 0.618 + rnd() * 0.16) % 1) * 6.283, y = 0.08 + rnd() * (0.62 + flat * 0.2), l = Math.sqrt(1 - y * y)
    P.push([Math.cos(a) * l, y, Math.sin(a) * l, (0.56 + rnd() * 0.3) * (1 - flat * y * 0.35)])
  }
  return (x: number, y: number, z: number) => { let r = 9; for (const p of P) { const d = p[0] * x + p[1] * y + p[2] * z; if (d > 0.05) r = Math.min(r, p[3] / d) } return r }
}

const VERT = /* glsl */ `attribute float cav; varying vec3 vW,vN,vL; varying float vC; void main(){ vC=cav; vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const FRAG = /* glsl */ `varying vec3 vW,vN,vL; varying float vC; uniform samplerCube uSky; uniform vec3 uSun,uSunCol,uAmb,uFlash;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1)),f.x),f.y),f.z); }
void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN+1e-5), G=cross(dFdx(vW),dFdy(vW)); G/=max(length(G),1e-12); if(dot(G,V)<0.) G=-G; if(dot(N,V)<-.2) N=-N;
  N=normalize(mix(N,G,.62)); // broken faces rather than soft snow
  #if T>0
  vec3 q=vL*vec3(.55,1.3,.55); vec3 b=vec3(n3(q),n3(q+31.),n3(q+67.))-.5; b+=(vec3(n3(q*3.7),n3(q*3.7+31.),n3(q*3.7+67.))-.5)*.5; N=normalize(N+b*.42);
  #endif
  float top=smoothstep(.15,.7,N.y), melt=smoothstep(3.2,.6,vL.y), str=n3(vec3(vL.x*.03,vL.y*.55+vL.x*.05,vL.z*.03));
  // Old blue ice shows where faces are steep; firn lies on top.
  vec3 ice=mix(vec3(.62,.78,.86),vec3(.93,.95,.96),max(top,.45+.5*str)); ice=mix(ice,vec3(.34,.62,.72),smoothstep(.55,.8,str)*(1.-top)*.45); ice=mix(ice,vec3(.30,.58,.66),melt*.7);
  float nl=dot(N,uSun), sun=max(nl,0.); vec3 amb=uAmb*(.25+.75*(N.y*.5+.5))*mix(.45,1.,vC);
  vec3 c=ice*(uSunCol*sun*mix(.6,1.,vC)+amb);
  // Light that wandered through the ice.
  float th=pow(max(dot(-V,uSun),0.),2.)*.5+.5*max(-nl*.5+.5,0.)*.35; c+=vec3(.05,.22,.29)*uSunCol*th*(1.-vC*.5)*.6+vec3(.05,.16,.2)*uAmb*(1.-vC);
  float f=pow(1.-clamp(dot(N,V),0.,1.),4.); vec3 R=reflect(-V,N); R.y=abs(R.y);
  c+=textureLod(uSky,R,3.5).rgb*(.05+.5*f); vec3 H=normalize(uSun+V); c+=uSunCol*pow(max(dot(N,H),0.),60.)*.22*step(0.,nl);
  c+=ice*uFlash*(.45+.4*N.y);
  float D=length(cameraPosition-vW); vec3 hz=textureLod(uSky,normalize(vec3(-V.x,.01,-V.z)),0.).rgb; c=mix(c,hz,1.-exp(-pow(D/2600.,1.6)));
  gl_FragColor=vec4(clamp(c,0.,20.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** An iceberg about 30 m high and 75 m long, standing in the water at y = 0. Place and turn it freely. */
export function createBerg(q: Quality): T.Group {
  let s = 41044
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v) }
  const noise = (x: number, y: number, z: number) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), m = (p: number, r: number, t: number) => p + (r - p) * t
    return m(m(m(hash(i, j, k), hash(i + 1, j, k), a), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c)
  }
  // Main peak, a lower shoulder, a broad foot and a loose tooth. Closed bodies that cut into each other: offset, size, detail.
  const parts = [
    { f: crystal(rnd, 17, 0), o: [-9, -2, 2], s: [22, 33, 17], k: 1 }, { f: crystal(rnd, 15, 0.4), o: [15, -2, -3], s: [19, 21, 14], k: 0.8 },
    { f: crystal(rnd, 14, 0.6), o: [3, -3, 1], s: [39, 11, 22], k: 0.9 }, { f: crystal(rnd, 11, 0.1), o: [-27, -2, -4], s: [9, 14, 9], k: 0.5 },
    { f: crystal(rnd, 12, 0.2), o: [2, -2, 7], s: [13, 17, 10], k: 0.6 },
  ]
  const n0 = [34, 64, 110, 170][q.tier], pos: number[] = [], cav: number[] = [], idx: number[] = []
  for (const p of parts) {
    const n = Math.max(12, Math.round(n0 * p.k)), m = n >> 1, base = pos.length / 3
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const e = -0.35 + (j / m) * (Math.PI / 2 + 0.35), a = ((i % n) / n) * Math.PI * 2, c = Math.cos(e), X = Math.cos(a) * c, Y = Math.sin(e), Z = Math.sin(a) * c
      const r = p.f(X, Y, Z), x = p.o[0] + X * r * p.s[0], y = p.o[1] + Y * r * p.s[1], z = p.o[2] + Z * r * p.s[2]
      // Chipped faces, melt channels, and a notch washed out at the waterline.
      const chip = 0.5 - Math.abs(noise(x * 0.13, y * 0.17, z * 0.13) * 2 - 1) + (0.5 - Math.abs(noise(x * 0.42, y * 0.5, z * 0.42) * 2 - 1)) * 0.42 + (noise(x * 1.4, y * 1.4, z * 1.4) - 0.5) * 0.16
      const crack = Math.pow(1 - Math.abs(noise(x * 0.1 + 9, y * 0.03, z * 0.1) * 2 - 1), 9), notch = Math.exp(-((y - 0.7) ** 2) / 1.1)
      const d = chip * 2.1 - crack * 2 - notch * 0.9
      pos.push(x + X * d, y + Y * d * 0.8, z + Z * d)
      cav.push(Math.max(0, Math.min(1, 0.72 + chip * 0.6 - crack * 0.6 - notch * 0.25 + Y * 0.25)))
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + n + 1; idx.push(a, b, b + 1, a, b + 1, a + 1) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('cav', new T.Float32BufferAttribute(cav, 1)); g.setIndex(idx); g.computeVertexNormals()
  // Close the shading across the seam of each body.
  const nor = g.attributes.normal as T.BufferAttribute
  let at = 0
  for (const p of parts) { const n = Math.max(12, Math.round(n0 * p.k)), m = n >> 1; for (let j = 0; j <= m; j++) { const a = at + j * (n + 1), b = a + n, x = nor.getX(a) + nor.getX(b), y = nor.getY(a) + nor.getY(b), z = nor.getZ(a) + nor.getZ(b), l = Math.hypot(x, y, z) || 1; nor.setXYZ(a, x / l, y / l, z / l); nor.setXYZ(b, x / l, y / l, z / l) } at += (m + 1) * (n + 1) }
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ defines: { T: q.tier }, uniforms: { ...skyU }, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide }))
  const group = new T.Group()
  group.name = 'berg'; mesh.name = 'berg:ice'; group.add(mesh)
  return group
}
