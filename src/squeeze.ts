import type { WebGLRenderer } from 'three'

// Most pictures on board are painted while the ship loads, so there are no
// files that could have been compressed beforehand. Instead the graphics chip
// packs every colour picture right after it has arrived: 4 x 4 pixels into 16
// bytes, a quarter of the memory. Monitors' chips read BC7, phones ASTC.
//
// This sits between Three.js and the graphics interface. Three.js keeps its own
// texture object, which stands for the packed one from then on.
type GL = WebGL2RenderingContext
type Entry = {
  own: WebGLTexture
  // What is really bound when Three.js asks for `own`.
  real: WebGLTexture
  width: number
  height: number
  levels: number
  uploads: number
  packed: boolean
  parameters: Map<number, [number, boolean]>
  since: number
}
const SRGB = 0x8c43
const formats = { bc7: 0x8e8d, astc: 0x93d0 }
// Smaller ones are not worth the switch of state.
const worthwhile = 128 * 128

const shared = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D picture; uniform int level, firstRow;
out uvec4 sheet;
uvec4 block;
vec4 pixel[16];
vec4 low,high; bool opaque;
vec3 encode(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
void gather(){
  ivec2 size=textureSize(picture,level), at=(ivec2(gl_FragCoord.xy)+ivec2(0,firstRow))*4;
  opaque=true;
  for(int i=0;i<16;i++){
    vec4 c=texelFetch(picture,min(at+ivec2(i&3,i>>2),size-1),level);
    pixel[i]=vec4(encode(c.rgb),c.a)*255.;
    if(c.a<.998)opaque=false;
  }
}
// The line through the sixteen colours along which they differ most.
void line(){
  vec4 mean=vec4(0.),lo=vec4(255.),hi=vec4(0.);
  for(int i=0;i<16;i++){ mean+=pixel[i]; lo=min(lo,pixel[i]); hi=max(hi,pixel[i]); }
  mean/=16.;
  mat4 m=mat4(0.);
  for(int i=0;i<16;i++){ vec4 d=pixel[i]-mean; m+=outerProduct(d,d); }
  vec4 axis=hi-lo;
  // Channels that run against each other start with opposite signs.
  int lead=axis.g>=axis.r&&axis.g>=axis.b?1:axis.r>=axis.b?0:2;
  axis=m[lead]+axis*1e-3;
  for(int k=0;k<6;k++){ vec4 v=m*axis; float s=max(max(abs(v.x),abs(v.y)),max(abs(v.z),abs(v.w))); if(s<1e-4)break; axis=v/s; }
  float l=dot(axis,axis); axis=l>1e-8?axis/sqrt(l):vec4(.5);
  float a=1e9,b=-1e9;
  for(int i=0;i<16;i++){ float t=dot(pixel[i]-mean,axis); a=min(a,t); b=max(b,t); }
  low=mean+axis*a; high=mean+axis*b;
}
float along(int i,vec4 a,vec4 b){ vec4 d=b-a; float l=dot(d,d); return l<1e-4?0.:clamp(dot(pixel[i]-a,d)/l,0.,1.); }
// Move the ends to where they fit the chosen steps best.
void refine(float steps){
  float aa=0.,ab=0.,bb=0.; vec4 pa=vec4(0.),pb=vec4(0.);
  for(int i=0;i<16;i++){
    float t=floor(along(i,low,high)*steps+.5)/steps;
    aa+=(1.-t)*(1.-t); ab+=t*(1.-t); bb+=t*t; pa+=(1.-t)*pixel[i]; pb+=t*pixel[i];
  }
  float det=aa*bb-ab*ab;
  if(det<1e-3)return;
  low=clamp((pa*bb-pb*ab)/det,0.,255.); high=clamp((pb*aa-pa*ab)/det,0.,255.);
}
void put(int at,uint value){
  int word=at>>5,bit=at&31;
  block[word]|=value<<bit;
  if(bit>24&&word<3)block[word+1]|=value>>(32-bit);
}
`
const shaders = {
  // Mode 6: one line per block, ends in 7 bits and a shared lowest one, 16 steps.
  bc7: `${shared}
void ends(vec4 e,out uvec4 seven,out uint last){
  vec4 a=floor(clamp(e*.5,0.,127.)+.5),b=floor(clamp((e-1.)*.5,0.,127.)+.5);
  vec4 x=a*2.-e,y=b*2.+1.-e;
  bool odd=opaque||dot(y,y)<dot(x,x);
  seven=uvec4(odd?b:a); last=odd?1u:0u;
  if(opaque)seven.a=127u;
}
void main(){
  gather(); line(); refine(15.); refine(15.);
  if(along(0,low,high)>=.5){ vec4 t=low; low=high; high=t; }
  uvec4 a,b; uint pa,pb;
  ends(low,a,pa); ends(high,b,pb);
  vec4 p=vec4(a*2u+pa),q=vec4(b*2u+pb);
  block=uvec4(0u);
  put(0,64u);
  for(int c=0;c<4;c++){ put(7+c*14,a[c]); put(14+c*14,b[c]); }
  put(63,pa); put(64,pb);
  int at=65;
  for(int i=0;i<16;i++){
    uint w=uint(along(i,p,q)*15.+.5);
    if(i==0)w=min(w,7u);
    put(at,w); at+=i==0?3:4;
  }
  sheet=block;
}`,
  // One line per block, ends in 8 bits. Eight steps, or four where the picture
  // is partly transparent and the ends need the room.
  astc: `${shared}
void main(){
  gather(); line();
  float steps=opaque?7.:3.;
  refine(steps); refine(steps);
  uvec4 a=uvec4(clamp(low,0.,255.)+.5),b=uvec4(clamp(high,0.,255.)+.5);
  // The brighter end has to come second.
  if(a.r+a.g+a.b>b.r+b.g+b.b){ uvec4 t=a; a=b; b=t; }
  block=uvec4(0u);
  put(0,opaque?0x53u:0x42u);
  put(13,opaque?8u:12u);
  for(int c=0;c<(opaque?3:4);c++){ put(17+c*16,a[c]); put(25+c*16,b[c]); }
  int bits=opaque?3:2;
  for(int i=0;i<16;i++){
    uint w=uint(along(i,vec4(a),vec4(b))*steps+.5);
    // The steps are written backwards from the end of the block.
    for(int k=0;k<bits;k++)put(127-i*bits-k,(w>>k)&1u);
  }
  sheet=block;
}`,
}

export function squeeze(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as GL
  const kind = gl.getExtension('EXT_texture_compression_bptc')
    ? 'bc7'
    : gl.getExtension('WEBGL_compressed_texture_astc')
      ? 'astc'
      : undefined
  const tally = { pictures: 0, before: 0, after: 0 }
  if (!kind) return { work: () => false, pending: false, tally, kind }
  // For comparisons: `?test&plain` leaves every picture as it came.
  if (new URLSearchParams(location.search).has('plain')) return { work: () => false, pending: false, tally, kind: undefined }
  const entries = new Map<WebGLTexture, Entry>()
  const queue = new Set<Entry>()
  // Three.js chooses filters and edges before it asks for the memory, so they
  // are kept for every texture. Without them the far floor would turn to mush.
  const chosen = new WeakMap<WebGLTexture, Entry['parameters']>()
  const units = new Map<number, WebGLTexture | null>()
  let unit = gl.TEXTURE0 as number
  const raw = {
    activeTexture: gl.activeTexture.bind(gl),
    bindTexture: gl.bindTexture.bind(gl),
    texStorage2D: gl.texStorage2D.bind(gl),
    texParameteri: gl.texParameteri.bind(gl),
    texParameterf: gl.texParameterf.bind(gl),
    deleteTexture: gl.deleteTexture.bind(gl),
    texSubImage2D: gl.texSubImage2D.bind(gl) as (...a: unknown[]) => void,
  }
  const bound = (target: number) =>
    target === gl.TEXTURE_2D ? entries.get(units.get(unit) as WebGLTexture) : undefined

  gl.activeTexture = (which) => {
    unit = which
    raw.activeTexture(which)
  }
  gl.bindTexture = (target, texture) => {
    if (target === gl.TEXTURE_2D) units.set(unit, texture)
    raw.bindTexture(target, (texture && entries.get(texture)?.real) ?? texture)
  }
  gl.texStorage2D = (target, levels, format, width, height) => {
    raw.texStorage2D(target, levels, format, width, height)
    const own = target === gl.TEXTURE_2D ? units.get(unit) : undefined
    if (!own || format !== SRGB || width * height < worthwhile) return
    // BC7 pictures come in whole blocks.
    if (kind === 'bc7' && (width % 4 || height % 4)) return
    entries.set(own, {
      own,
      real: own,
      width,
      height,
      // Three.js passes the plain logarithm, WebGL drops the fraction.
      levels: Math.floor(levels),
      uploads: 0,
      packed: false,
      parameters: chosenFor(own),
      since: 0,
    })
  }
  function chosenFor(texture: WebGLTexture) {
    let known = chosen.get(texture)
    if (!known) chosen.set(texture, (known = new Map()))
    return known
  }
  function remember(target: number, name: number, value: number, whole: boolean) {
    const texture = target === gl.TEXTURE_2D && units.get(unit)
    if (texture) chosenFor(texture).set(name, [value, whole])
  }
  gl.texParameteri = (target, name, value) => {
    remember(target, name, value, true)
    raw.texParameteri(target, name, value)
  }
  gl.texParameterf = (target, name, value) => {
    remember(target, name, value, false)
    raw.texParameterf(target, name, value)
  }
  function dress(entry: Entry) {
    for (const [name, [value, whole]] of entry.parameters)
      if (whole) raw.texParameteri(gl.TEXTURE_2D, name, value)
      else raw.texParameterf(gl.TEXTURE_2D, name, value)
  }
  gl.texSubImage2D = ((...a: unknown[]) => {
    const entry = bound(a[0] as number)
    if (entry) {
      // Painted anew: a packed picture cannot be written to. Those that change
      // more than once stay as they are.
      if (entry.packed) {
        raw.deleteTexture(entry.real)
        entry.real = gl.createTexture()
        raw.bindTexture(gl.TEXTURE_2D, entry.real)
        raw.texStorage2D(gl.TEXTURE_2D, entry.levels, SRGB, entry.width, entry.height)
        dress(entry)
        entry.packed = false
        tally.pictures--
      }
      if (a[1] === 0) entry.uploads++
      entry.since = performance.now()
      if (entry.uploads < 3) queue.add(entry)
      else queue.delete(entry)
    }
    raw.texSubImage2D(...a)
  }) as GL['texSubImage2D']
  gl.deleteTexture = (texture) => {
    const entry = texture && entries.get(texture)
    if (entry) {
      queue.delete(entry)
      entries.delete(texture)
      if (entry.real !== texture) raw.deleteTexture(entry.real)
    }
    raw.deleteTexture(texture)
  }

  let program: WebGLProgram | undefined,
    tools:
      { level: WebGLUniformLocation; firstRow: WebGLUniformLocation; vao: WebGLVertexArrayObject } | undefined
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  // Building the program takes the driver most of a second. Nobody waits for it.
  function build() {
    program = gl.createProgram()
    for (const [type, source] of [
      [
        gl.VERTEX_SHADER,
        `#version 300 es
void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }`,
      ],
      [gl.FRAGMENT_SHADER, shaders[kind!]],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
  }
  build()
  let useless = false
  function ready() {
    if (tools) return true
    if (useless || !program) return false
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false
    // Without it the pictures simply stay as they came.
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      useless = true
      return false
    }
    tools = {
      level: gl.getUniformLocation(program, 'level')!,
      firstRow: gl.getUniformLocation(program, 'firstRow')!,
      vao: gl.createVertexArray(),
    }
    return true
  }
  function pack(batch: Entry[], wide: number, tall: number, bytes: number) {
    const { level, firstRow, vao } = tools!,
      format = formats[kind!]
    // Each draw and read covers just its own rectangle at the origin.
    // Reuse the sheet and transfer buffer until this frame's work is done.
    const sheet = gl.createTexture(),
      frame = gl.createFramebuffer(),
      buffer = gl.createBuffer()
    raw.activeTexture(gl.TEXTURE0)
    raw.bindTexture(gl.TEXTURE_2D, sheet)
    raw.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, wide, tall)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_COPY)
    gl.useProgram(program!)
    gl.bindVertexArray(vao)
    for (const s of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(s)
    gl.colorMask(true, true, true, true)
    for (const [name, value] of [
      [gl.PACK_ALIGNMENT, 4],
      [gl.PACK_ROW_LENGTH, 0],
      [gl.UNPACK_ROW_LENGTH, 0],
      [gl.UNPACK_SKIP_ROWS, 0],
      [gl.UNPACK_SKIP_PIXELS, 0],
    ])
      gl.pixelStorei(name, value)
    for (const entry of batch) {
      const { width, height, levels } = entry
      const packed = gl.createTexture()
      raw.bindTexture(gl.TEXTURE_2D, packed)
      raw.texStorage2D(gl.TEXTURE_2D, levels, format, width, height)
      dress(entry)
      for (let n = 0; n < levels; n++) {
        const w = Math.max(1, width >> n),
          h = Math.max(1, height >> n),
          bw = Math.ceil(w / 4),
          bh = Math.ceil(h / 4)
        gl.uniform1i(level, n)
        // Copy whole four-pixel block rows, clipping only the final strip
        // at the mip edge. This keeps even a large painting within budget.
        for (let row = 0; row < bh; row += tall) {
          const rows = Math.min(tall, bh - row)
          raw.bindTexture(gl.TEXTURE_2D, entry.real)
          gl.uniform1i(firstRow, row)
          gl.viewport(0, 0, bw, rows)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          // From the chip to the chip, the page never sees the blocks.
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
          gl.readPixels(0, 0, bw, rows, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0)
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
          gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buffer)
          raw.bindTexture(gl.TEXTURE_2D, packed)
          gl.compressedTexSubImage2D(
            gl.TEXTURE_2D,
            n,
            0,
            row * 4,
            w,
            Math.min(rows * 4, h - row * 4),
            format,
            bw * rows * 16,
            0,
          )
          gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
        }
      }
      raw.deleteTexture(entry.real)
      entry.real = packed
      entry.packed = true
      const texels = (width * height * (levels > 1 ? 4 : 3)) / 3
      tally.pictures++
      tally.before += texels * 4
      tally.after += texels
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(frame)
    gl.deleteBuffer(buffer)
    raw.deleteTexture(sheet)
  }
  // Packs what has arrived, up to `budget` pixels at a time. True while more waits.
  // Each block costs 16 bytes on the sheet and another 16 for transfer.
  // Limit the two scratch allocations to a combined 1 MiB.
  function work(budget = 3e6, maxBlocks = 32768) {
    if (!queue.size || gl.isContextLost() || !ready()) return false
    const target = renderer.getRenderTarget()
    const batch: Entry[] = []
    let wide = 0,
      tall = 0,
      bytes = 0
    for (const entry of queue) {
      const w = Math.ceil(entry.width / 4),
        h = Math.ceil(entry.height / 4)
      // Do not combine a panorama and a tall strip into a huge square.
      if (Math.max(wide, w) * Math.max(tall, h) > wide * tall + w * h) break
      wide = Math.max(wide, w)
      tall = Math.max(tall, h)
      bytes = Math.max(bytes, w * h * 16)
      batch.push(entry)
      queue.delete(entry)
      if ((budget -= entry.width * entry.height) <= 0) break
    }
    tall = Math.min(tall, Math.max(1, Math.floor(maxBlocks / wide)))
    pack(batch, wide, tall, Math.min(bytes, wide * tall * 16))
    raw.activeTexture(unit)
    renderer.resetState()
    renderer.setRenderTarget(target)
    return queue.size > 0
  }
  renderer.domElement.addEventListener('webglcontextlost', () => {
    entries.clear()
    queue.clear()
    units.clear()
    tools = undefined
  })
  renderer.domElement.addEventListener('webglcontextrestored', build)
  return {
    work,
    tally,
    kind,
    get pending() {
      return !useless && queue.size > 0
    },
  }
}
