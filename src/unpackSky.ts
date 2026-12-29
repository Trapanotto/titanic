import * as T from 'three'
import { screenPass } from './temporal.ts'

export function unpackSky(renderer: T.WebGLRenderer, image: ImageBitmap, into?: T.WebGLRenderTarget) {
  const packed = new T.Texture(image as unknown as HTMLImageElement)
  packed.flipY = false
  packed.generateMipmaps = false
  packed.minFilter = packed.magFilter = T.NearestFilter
  packed.needsUpdate = true
  const sky =
    into ??
    new T.WebGLRenderTarget(image.width, image.width / 2, {
      type: T.HalfFloatType,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      generateMipmaps: true,
      minFilter: T.LinearMipMapLinearFilter,
      magFilter: T.LinearFilter,
    })
  sky.setSize(image.width, image.width / 2)
  sky.texture.name = 'Sky'
  // Nothing looks up the ground, so the lowest stored row continues there.
  const pass = screenPass(
    { packed: { value: packed as T.Texture } },
    `uniform sampler2D packed;
    void main(){
      ivec2 s=textureSize(packed,0);
      int rows=s.y/2;
      ivec2 at=ivec2(gl_FragCoord.x,min(s.x/2-1-int(gl_FragCoord.y),rows-1));
      vec3 light=texelFetch(packed,at,0).rgb;
      float e=floor(texelFetch(packed,at+ivec2(0,rows),0).g*255.+.5);
      gl_FragColor=vec4(min(light*exp2(e-128.),vec3(65000.)),1.);
    }`,
  )
  const previous = renderer.getRenderTarget()
  renderer.setRenderTarget(sky)
  pass.render(renderer)
  renderer.setRenderTarget(previous)
  packed.dispose()
  image.close()
  return sky
}
