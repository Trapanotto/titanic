import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'qa-runs/' + (process.argv[2] || 'figures')
await mkdir(dir, { recursive: true })
await writeFile(
  dir + '/figures.html',
  `<!doctype html><base href="/"><link rel="icon" href="data:,"><style>body{margin:0}</style><script type="module">
import * as T from 'three'
import { materials } from '/src/craft.ts'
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
for(let i=0;i<6;i++){
 const root=new T.Group()
 scene.add(root)
 people.push({...dress(root,i),root}); root.visible=false
}
window.shot=(kind)=>{
 renderer.clear()
 const costs=[]
 for(let j=0;j<6;j++){
  const person=people[j]
  person.root.visible=true
  person.blink(1+j*.3)
  for(let i=0;i<3;i++){
   let y=1.615,d=.147,angle=i*-1.37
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
  await page.goto('http://127.0.0.1:5188/' + dir + '/figures.html')
  await page.waitForFunction(() => window.ready, undefined, { timeout: 12000 })
  for (const kind of ['face', 'suit', 'hand', 'body']) {
    const stats = await page.evaluate((k) => window.shot(k), kind)
    if (kind === 'face') console.log('Draws & triangles per figure', stats)
    await page.screenshot({ path: dir + '/' + kind + '.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
