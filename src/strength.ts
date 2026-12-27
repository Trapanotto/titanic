// How strong is this graphics chip? A short sum on a canvas of its own, before
// the ship is loaded, tells whether the full picture has a chance of running
// smoothly. Weak chips start with the simple picture, which stays sharp.
const side = 512
const vertex = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}`
const fragment = `#version 300 es
precision highp float;
out vec4 c;
uniform float seed;
void main(){
  vec4 a=vec4(gl_FragCoord.xy*.001,seed,1.);
  for(int i=0;i<32;i++)a=fract(a.yzwx*a+a.zwxy*1.317+.113);
  c=a;
}`

// Milliseconds for the sum, best of several. Other programs only ever add time.
export function graphicsTime(pixels: number): number {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: false })
  if (!gl) return 0
  try {
    const program = gl.createProgram()
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    const seed = gl.getUniformLocation(program, 'seed'),
      pixel = new Uint8Array(4)
    const run = (n: number) => {
      const start = performance.now()
      gl.uniform1f(seed, n * 0.01)
      for (let i = 0; i < 32; i++) gl.drawArrays(gl.TRIANGLES, 0, 3)
      // Reading a pixel waits until everything is drawn.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return performance.now() - start
    }
    // The first run also builds the program and wakes the chip.
    run(0)
    let best = Infinity
    const begin = performance.now()
    for (let n = 1; n < 40 && (n < 4 || performance.now() - begin < 60); n++) {
      best = Math.min(best, run(n))
      // The fastest sample decides. Once it passes, later samples cannot
      // change the verdict, and each readPixels stalls the main thread.
      if (!weakGraphics(best, pixels) || performance.now() - begin > 120) break
    }
    return best
  } finally {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

// An RTX 3080 needs 0.7 ms for the sum and about 6 ms for the full picture on a
// screen of 1920 x 1080. Under load the picture can do with roughly a third.
// The limit is generous: whoever passes and still struggles is caught by
// `FrameBudget.overtaxed` during the walk.
export function weakGraphics(ms: number, pixels: number) {
  return ms > Math.min(9, Math.max(3, (6 * 1920 * 1080) / pixels))
}
