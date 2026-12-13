import assert from 'node:assert/strict'
export async function follow(page, query) {
  await page.keyboard.press('m')
  if (query) {
    await page.fill('#finder', query)
    await page.locator('#found [data-walk]').first().click()
  } else await page.click('[data-seek="0"]')
  return walkBearing(page, query)
}
export async function walkBearing(page, query) {
  await page.waitForFunction(
    () =>
      document.querySelector('#range').textContent.includes(' · ') && !document.querySelector('#guide').hidden,
  )
  // Read only the displayed bearing. Hold forward across automatic
  // transitions, changing yaw but never assigning a position or scene.
  const result = await page.evaluate(async () => {
    const s = qa.world.state,
      path = []
    const frame = () => new Promise(requestAnimationFrame)
    const stop = performance.now() + (s.compartment || s.id === 'engine' ? 135000 : 44000)
    const status = document.querySelector('#status')
    const arrow = document.querySelector('#bearing')
    const label = document.querySelector('#range')
    const start = performance.now()
    let arrived = false,
      stuck = 0
    s.keys.add('KeyW')
    s.keys.add('ShiftLeft')
    try {
      while (performance.now() < stop) {
        const position =
          s.id +
          (s.compartment ? '/' + s.compartment.title : '') +
          (s.id === 'stairs' ? '/' + s.floor.tier : '') +
          (s.current ? '/' + s.current.key : '')
        if (path.at(-1) !== position) path.push(position)
        if (status.textContent.startsWith('Angekommen')) {
          arrived = true
          break
        }
        if (document.querySelector('#guide').hidden) break
        const before = { ...s.view }
        const turn = Number(arrow.style.transform.split('(')[1].split('rad')[0])
        s.view.yaw -= turn
        await frame()
        stuck = Math.hypot(s.view.x - before.x, s.view.z - before.z) < 0.002 ? stuck + 1 : 0
        if (stuck > 65) break
      }
    } finally {
      s.keys.clear()
    }
    return {
      arrived,
      path,
      view: s.view,
      seconds: (performance.now() - start) / 1000,
      guide: label.textContent,
    }
  })
  console.log(query || 'Marked location', result)
  assert.ok(result.arrived)
  return result
}
