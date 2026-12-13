import * as T from 'three'
import { cast } from './cast.ts'
import { costumes, clamp } from './craft.ts'

// Atlas coordinates in pixels. These are measured separately for both eyes
// of each portrait. The eyelids move with the face, the iris follows the gaze.
const pupils = [
  [
    [183, 201],
    [338, 201],
  ],
  [
    [702, 213],
    [855, 213],
  ],
  [
    [1215, 210],
    [1364, 210],
  ],
  [
    [190, 702],
    [351, 702],
  ],
  [
    [696, 690],
    [867, 690],
  ],
  [
    [1208, 695],
    [1368, 695],
  ],
]
const eyePairs = [
  [246, 7],
  [161, 163],
  [160, 144],
  [159, 145],
  [158, 153],
  [157, 154],
  [173, 155],
  [398, 382],
  [384, 381],
  [385, 380],
  [386, 374],
  [387, 373],
  [388, 390],
  [466, 249],
]
const skins = new Map<number, T.MeshStandardMaterial>()
export function complexion(identity: number) {
  if (skins.has(identity)) return skins.get(identity)!
  const m = cast[identity]
  const surface = new T.MeshStandardMaterial({ map: costumes[2], roughness: 0.578, side: T.DoubleSide })
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.undertone = { value: new T.Color(m.complexion ?? 0xfff9f4) }
    shader.uniforms.irisTone = { value: m.iris ? new T.Color(m.iris) : new T.Color(0) }
    shader.vertexShader =
      'attribute vec3 socket; attribute vec3 secondary; varying vec3 patchUV; varying vec3 vSocket; varying vec2 gaze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vSocket=socket;
   patchUV=secondary;
   gaze=vec2(morphTargetInfluences[3],morphTargetInfluences[4]);`,
      )
    shader.fragmentShader =
      'uniform vec3 irisTone,undertone; varying vec3 patchUV; varying vec3 vSocket; varying vec2 gaze;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
  vec3 skin=texture2D(map,vMapUv).rgb;
  if(patchUV.z>.002)skin=mix(skin,texture2D(map,patchUV.xy).rgb,patchUV.z);
  skin*=undertone;
  skin+=vec3(.021,.0078,.0037)*smoothstep(.02,.15,skin.r);
  if(vSocket.z>.998){
    vec2 size=vec2(1536.,1024.);
    vec2 xy=(vMapUv-vSocket.xy)*size;
    vec2 pupil=xy-gaze*vec2(9.2,6.75);
    float r=length(pupil);
    vec3 globe=vec3(.458,.411,.378)*(.746-.33*smoothstep(12.,36.,abs(xy.x)));
    vec3 iris=texture2D(map,vSocket.xy+pupil/size).rgb;
    if(irisTone.g>.001)iris=mix(iris,irisTone*dot(iris,vec3(.91,1.35,.86)),.78);
    vec3 shade=mix(iris*.34,iris,smoothstep(4.,8.,r));
    shade*=1.-.43*smoothstep(10.,14.,r);
    shade=mix(shade,globe,smoothstep(13.,15.52,r));
    float light=length(pupil-vec2(-3.4,3.));
    float catchlight=1.-smoothstep(.93,2.83,light);
    shade+=vec3(.088,.13,.16)*(1.-smoothstep(1.,6.,length(pupil-vec2(1.,4.))));
    shade*=.77+.23*smoothstep(-7.,6.,-xy.y);
    shade+=vec3(1.61,1.74,1.85)*catchlight;
    skin=mix(skin,shade,1.-smoothstep(21.,29.,abs(xy.x)));
  }
  diffuseColor.rgb*=skin;`,
      )
  }
  skins.set(identity, surface)
  return surface
}

export function features(g: T.BufferGeometry, pos: number[], id: number) {
  const socket = new Float32Array(pos.length)
  function rim(i: number) {
    const [u, v] = pupils[id][pos[i * 3] > 0 ? 1 : 0]
    socket.set([u / 1536, 1 - v / 1024, 1], i * 3)
  }
  for (const i of [33, 133, 263, 362]) rim(i)
  for (const [hi, lo] of eyePairs) {
    rim(hi)
    rim(lo)
    const opening = (pos[3 * hi + 1] - pos[3 * lo + 1]) * (id === 1 ? 0.17 : 0.117)
    pos[3 * hi + 1] += opening
    pos[3 * lo + 1] -= opening * 0.39
  }
  g.setAttribute('socket', new T.BufferAttribute(socket, 3))
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const closed = pos.slice(),
    smile = pos.slice(),
    raise = pos.slice(),
    side = pos.slice(),
    up = pos.slice(),
    speak = pos.slice()
  for (const [upper, lower] of eyePairs) {
    for (let a = 0; a < 3; a++) {
      const edge = pos[upper * 3 + a] * 0.23 + pos[lower * 3 + a] * 0.77
      closed[upper * 3 + a] = closed[lower * 3 + a] = edge
    }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      y = pos[i + 1],
      z = pos[i + 2]
    if (z < 0.046) continue
    // Articulate the jaw about the hinge near the ears. Preserve the lip
    // corners while opening the lower lip and tucking the chin back.
    const jaw = clamp((0.06 - y) / 0.005) * clamp((z - 0.046) / 0.041)
    const lip = Math.exp(-((x / 0.019) ** 2 + ((y - 0.058) / 0.012) ** 2))
    speak[i + 1] -= jaw * 0.0056
    speak[i + 2] += lip * 0.0015 - jaw * Math.max(0, 0.057 - y) * 0.046
    speak[i] -= pos[i] * lip * 0.095
    const corners = Math.exp(-(((x - 0.024) / 0.012) ** 2 + ((y - 0.057) / 0.012) ** 2))
    const cheek = Math.exp(-(((x - 0.041) / 0.023) ** 2 + ((y - 0.089) / 0.022) ** 2))
    smile[i] += Math.sign(pos[i]) * 0.0027 * corners
    smile[i + 1] += 0.0042 * corners + 0.0016 * cheek
    smile[i + 2] += 0.0018 * cheek
    const brow = Math.exp(-(((x - 0.03) / 0.023) ** 2 + ((y - 0.144) / 0.009) ** 2))
    raise[i + 1] += (pos[i] > 0 ? 0.0031 : 0.0022) * brow
    const lid = Math.exp(-(((x - 0.032) / 0.012) ** 2 + ((y - 0.129) / 0.007) ** 2))
    side[i] += 0.00043 * lid
    up[i + 1] += 0.00166 * lid
  }
  g.morphAttributes.position = [closed, smile, raise, side, up, speak].map(
    (v) => new T.Float32BufferAttribute(v, 3),
  )
}

export function expression(face: T.Mesh, id: number) {
  const m = face.morphTargetInfluences!
  let lookX = 0,
    lookY = 0,
    interest = 0
  return (t: number, x = 0, y = 0, focus = 0, dt = 1 / 60, speaking = 0, smile = 0) => {
    const interval = 3.86 + Math.cos(id * 2.53) * 0.847
    const cycle = Math.floor((t + 1.54) / interval)
    const gap = ((t + 1.54) % interval) - 0.612 * Math.sin(cycle * 5.121) - 1.21
    const blink = (q: number) => (q < 0 ? clamp(1 + q / 0.067) : clamp(1 - q / 0.124))
    m[0] = Math.max(
      0.037 + 0.026 * Math.sin(t * 1.73 + id) + 0.052 * interest,
      blink(gap),
      cycle % 4 === 0 ? blink(gap - 0.327) : 0,
    )
    const step = Math.floor(t * 1.13 + 0.15 * Math.cos(4.1 * t))
    const fix = 1 - Math.exp(-dt * 26)
    lookX += (clamp(x, -0.87, 0.87) + (0.326 - 0.271 * focus) * Math.sin(step * 13.86) - lookX) * fix
    lookY += (clamp(y, -0.65, 0.65) + (0.211 - 0.17 * focus) * Math.cos(step * 7.7) - lookY) * fix
    interest += (focus - interest) * (1 - Math.exp(-dt * 4.7))
    m[1] = clamp(
      (id === 4 ? 0.087 : 0.127) + (0.38 + 0.305 * Math.sin(2.13 * t + 0.46 * id)) * interest + 0.54 * smile,
    )
    m[2] = (0.33 + 0.22 * Math.sin(t * 2.733)) * interest + 0.115 * Math.sin(1.16 * t) + 0.25 * smile
    m[3] = lookX
    m[4] = lookY
    // Short syllable clusters with breathing pauses. This is visual
    // conversational timing, independent of the ambient sound bed.
    const phrase = clamp(1.4 + Math.sin(t * 2.62) * 1.43 + Math.sin(t * 3.85) * 0.73)
    const vowel = clamp(0.47 + 0.31 * Math.sin(t * 21.91) + 0.22 * Math.sin(t * 29.157))
    m[5] = speaking * phrase * vowel
  }
}
