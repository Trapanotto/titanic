import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await createServer({
  cacheDir: 'node_modules/.vite-wardrobe',
  server: { host: '127.0.0.1', port: 5196, watch: null },
  logLevel: 'error',
})
await server.listen()
const dir = 'qa-runs/' + (process.argv[2] || 'figures')
await mkdir(dir, { recursive: true })
await writeFile(
  dir + '/figures.html',
  `<!doctype html><base href="/"><link rel="icon" href="data:,"><style>body{margin:0}</style><script type="module">
import * as T from 'three'
import { materials } from '/src/craft.ts'
import { cast } from '/src/cast.ts'
import { dress } from '/src/tailoring.ts'
await materials()
const scene=new T.Scene(), renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(1440,840)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
renderer.setClearColor(0x78858d)
renderer.autoClear=false
document.body.append(renderer.domElement)
const sky=new T.HemisphereLight(0xe8f6ff,0x977458,1.61),sun=new T.DirectionalLight(0xffedde,3.6)
sun.position.set(-2,4,3)
scene.add(sky,sun)
const camera=new T.OrthographicCamera(-.16,.16,.14,-.14,.01,3)
const people=[]
for(let i=0;i<cast.length;i++){
 const root=new T.Group()
 scene.add(root)
 const member=cast[i]
 const actor=dress(root,member.coat,false,i)
 const build=member.build??1
 actor.base.scale.set(build,1,1+(build-1)*.9)
 actor.head.scale.set(1/build,1,1/actor.base.scale.z)
 people.push({...actor,root}); root.visible=false
}
window.shot=({kind,group})=>{
 renderer.clear()
 const costs=[]
 for(let j=0;j<6;j++){
  const person=people[group[j]]
  person.root.visible=true
  person.blink(1+j*.3)
  for(let i=0;i<3;i++){
   let y=1.615,d=.147,angle= [0,-.83,-1.55][i]
   if(kind==='suit'){y=1.233;d=.745;angle=i*-1.42}
   if(kind==='body'){y=.887;d=1.065;angle=i*-1.55}
   if(kind==='hand'){y=.83;d=.188;angle=i*1.46}
   camera.left=-d*6/7;camera.right=-camera.left;camera.top=d;camera.bottom=-d;camera.updateProjectionMatrix()
   const x=kind==='hand'?.239:0
   camera.position.set(x+Math.sin(angle),y,Math.cos(angle))
   camera.lookAt(x,y,0)
   renderer.setViewport(j*240,(2-i)*280,240,280)
   scene.updateMatrixWorld(true)
   person.root.traverse(o=>{
    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Nonfinite transform')
    if(o.isMesh&&!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('Nonfinite vertex')
   })
   renderer.render(scene,camera)
   if(i===0)costs.push([renderer.info.render.calls,renderer.info.render.triangles])
  }
  person.root.visible=false
 }
 return costs
}
window.ready=true
</script>`,
)
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 700))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.goto(server.resolvedUrls.local[0] + dir + '/figures.html')
  await page.waitForFunction(() => window.ready, undefined, { timeout: 12000 })
  const sheets = {
    base: [0, 1, 2, 3, 4, 5],
    men: [0, 5, 6, 7, 8, 9],
    women: [1, 10, 11, 12, 13, 1],
    crew: [2, 14, 15, 16, 17, 18],
  }
  for (const [prefix, group] of Object.entries(sheets))
    for (const kind of ['face', 'body', 'suit']) {
      const stats = await page.evaluate((k) => window.shot(k), { kind, group })
      if (kind === 'face') console.log('Draws & triangles per figure', stats)
      await page.screenshot({ path: dir + '/' + prefix + '-' + kind + '.jpg', quality: 94 })
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
