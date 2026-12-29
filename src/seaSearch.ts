import { cells, columns, goldTurns, seaBearing, seaHint, seaRoute } from './seaRoute.ts'

import { seaSignal, signalCaption } from './seaSignal.ts'

const symbols = {
  boat: ['◈', 'Dein Boot'],
  water: ['∼', 'Wasser'],
  ice: ['▲', 'Eis'],
  light: ['✦', 'Hilferuf'],
  ship: ['⚓', 'Schiff'],
}
export function seaSearch(open: HTMLButtonElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#search')!
  const sea = dialog.querySelector<HTMLElement>('#sea')!
  const undo = dialog.querySelector<HTMLButtonElement>('#seaUndo')!
  const hint = dialog.querySelector<HTMLButtonElement>('#seaHint')!
  const fogButton = dialog.querySelector<HTMLButtonElement>('#seaFog')!
  const listen = dialog.querySelector<HTMLButtonElement>('#seaListen')!
  const chart = dialog.querySelector<HTMLButtonElement>('#seaChart')!
  const replay = dialog.querySelector<HTMLButtonElement>('#seaReplay')!
  const time = dialog.querySelector<HTMLInputElement>('#seaTime')!
  const prev = dialog.querySelector<HTMLButtonElement>('#seaPrev')!
  const next = dialog.querySelector<HTMLButtonElement>('#seaNext')!
  const title = dialog.querySelector<HTMLElement>('#seaTitle')!
  const arrows = new Map([
    [1, ['→', 'rechts']],
    [-1, ['←', 'links']],
    [columns, ['↓', 'unten']],
    [-columns, ['↑', 'oben']],
  ])
  const controls = dialog.querySelector<HTMLElement>('#seaControls')!
  const normalControls = controls.textContent
  const signal = seaSignal()
  let fog = false
  fogButton.onclick = () => {
    fog = !fog
    draw()
  }
  listen.onclick = () => {
    const bearing = seaBearing(route)
    if (!bearing) return
    dialog.querySelector('#seaStory')!.textContent = signalCaption(bearing)
    signal.play(bearing)
  }
  const play = dialog.querySelector<HTMLButtonElement>('#seaPlay')!
  let playback: number | undefined
  function pause() {
    window.clearInterval(playback)
    playback = undefined
    play.textContent = 'Abspielen'
  }
  dialog.onclose = () => {
    pause()
    signal.close()
  }
  window.addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause()
      signal.stop()
    }
  })
  const storageKey = 'titanic.seaSearch.v1'
  let route = seaRoute([])
  try {
    fog = sessionStorage.getItem(storageKey + '.fog') === 'on'
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) route = seaRoute(saved)
    else if ((saved?.current === true || saved?.current === 'tide') && Array.isArray(saved.path))
      route = seaRoute(saved.path, saved.current)
  } catch {
    // The search works without storage.
  }
  const drills = document.querySelector<HTMLDialogElement>('#drills')!
  const options = Array.from(drills.querySelectorAll<HTMLButtonElement>('[data-drill]'))
  const practiceFog = [false, false, false]
  const practice = ([false, true, 'tide'] as const).map((type, i) => {
    let path: number[] = []
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey + '.drill' + i) ?? '[]')
      if (Array.isArray(saved)) path = saved
      else if (Array.isArray(saved?.path)) {
        path = saved.path
        practiceFog[i] = saved.fog === true
      }
    } catch {
      // Training also works in memory.
    }
    return seaRoute(path, type)
  })
  const bestKey = storageKey + '.best.'
  function readBest(index: number) {
    try {
      const path = JSON.parse(localStorage.getItem(bestKey + index) ?? 'null')
      if (Array.isArray(path)) {
        const result = seaRoute(path, practice[index].current)
        if (result.arrived && result.rescued === 3) return result.path.length
      }
    } catch {
      // Records are optional on private devices.
    }
    return Infinity
  }
  const records = practice.map((_, i) => readBest(i))
  let campaign = route
  let campaignFog = fog
  let drill = -1
  function labels() {
    options.forEach((button, i) => {
      const state = practice[i]
      const record = records[i]
      const gold = record === goldTurns[i]
      button.classList.toggle('gold', gold)
      button.querySelector('strong')!.textContent = gold
        ? '★ Gold · ' + record + ' Züge'
        : Number.isFinite(record)
          ? 'Bestmarke ' + record + ' · Gold mit ' + goldTurns[i]
          : 'Gold mit ' + goldTurns[i] + ' Zügen'
      button.querySelector('span')!.textContent = state.arrived
        ? state.rescued + ' / 3 gerettet · ' + state.path.length + ' Züge'
        : !state.left
          ? 'Erschöpft · Rückblick'
          : (state.path.length ? 'Fortsetzen · ' : 'Start · ') +
            state.left +
            (state.left === 1 ? ' Zug' : ' Züge')
    })
  }
  document.getElementById('drillOpen')!.onclick = () => {
    labels()
    drills.showModal()
  }
  document.getElementById('drillClose')!.onclick = () => drills.close()
  options.forEach((button, i) => {
    button.onclick = () => {
      drill = i
      route = practice[i]
      fog = practiceFog[i]
      draw()
      dialog.showModal()
    }
  })
  const coordinate = (i: number) => String.fromCharCode(65 + (i % columns)) + (1 + Math.floor(i / columns))
  hint.onclick = () => {
    signal.stop()
    const advice = seaHint(route)
    const story = dialog.querySelector('#seaStory')!
    if (!advice) {
      story.textContent = 'Das Schiff ist zu weit entfernt. Nimm einen Zug zurück.'
      return
    }
    const offset = route.drift(advice.next)
    const landing = offset ? ' → ' + coordinate(advice.next + offset) : ''
    tiles[advice.next].classList.add('hint')
    if (offset) tiles[advice.next + offset].classList.add('landing')
    story.textContent =
      (advice.next === route.boat ? 'Warte im Boot' : 'Rudere nach ' + coordinate(advice.next) + landing) +
      '. Ziel in ' +
      advice.distance +
      (advice.distance === 1 ? ' Zug' : ' Zügen') +
      ' mit ' +
      advice.rescued +
      ' von 3 Geretteten.'
  }
  const tiles = Array.from({ length: cells }, (_, i) => {
    const tile = document.createElement('button')
    tile.onclick = () => row(i)
    sea.append(tile)
    return tile
  })
  function row(index: number) {
    if (!route.canRow(index)) return
    const start = route.boat
    const before = route.rescued
    route = seaRoute([...route.path, index], route.current)
    draw(route.rescued > before)
    if (index === start) {
      if (route.left) {
        const opened = tiles.flatMap((_, i) =>
          route.channel(i) === 2 && route.canRow(i) ? [coordinate(i)] : [],
        )
        dialog.querySelector('#seaStory')!.textContent =
          'Du wartest einen Zug. ' +
          (opened.length ? 'Jetzt offen · ' + opened.join(' und ') : 'Prüfe die neuen Öffnungen im Eis.')
      }
      return
    }
    if (route.boat !== index && route.left && !route.arrived) {
      const story = dialog.querySelector('#seaStory')!
      story.textContent =
        'Die Strömung trägt dich von ' +
        coordinate(index) +
        ' nach ' +
        coordinate(route.boat) +
        '.' +
        (route.rescued > before ? ' Eine Person steigt zu.' : '')
    }
    animateBoat(start, index, route.boat)
  }
  function animateBoat(start: number, index: number, end: number) {
    if (start === end || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const destination = tiles[end]
    const icon = destination.querySelector('svg')
    if (!icon?.animate) return
    const steps = end === index ? [start, index] : [start, index, end]
    const frames = steps.map((i) => ({
      transform:
        'translate(' +
        (tiles[i].offsetLeft - destination.offsetLeft) +
        'px,' +
        (tiles[i].offsetTop - destination.offsetTop) +
        'px)',
    }))
    icon.animate(frames, { duration: steps.length === 3 ? 400 : 180, easing: 'ease-in-out' })
  }
  function draw(saved = false) {
    const { left, arrived, rescued, path } = route
    if (drill >= 0) {
      practice[drill] = route
      practiceFog[drill] = fog
      if (arrived && rescued === 3) {
        const best = Math.min(records[drill], readBest(drill))
        records[drill] = Math.min(best, path.length)
        if (path.length < best) {
          try {
            localStorage.setItem(bestKey + drill, JSON.stringify(path))
          } catch {
            // Keep the best result for this visit.
          }
        }
      }
      labels()
      try {
        sessionStorage.setItem(storageKey + '.drill' + drill, JSON.stringify({ path, fog }))
      } catch {
        // Keep the route in memory.
      }
    } else {
      campaign = route
      campaignFog = fog
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify(route.current ? { current: route.current, path } : path),
        )
        sessionStorage.setItem(storageKey + '.fog', fog ? 'on' : 'off')
      } catch {
        // Keep in-memory undo available.
      }
    }
    signal.stop()
    pause()
    time.hidden = true
    fogButton.hidden = false
    dialog.querySelector<HTMLElement>('#seaActions')!.hidden = false
    dialog.querySelector<HTMLElement>('#replayTools')!.hidden = true
    replay.hidden = !(arrived || !left)
    hint.hidden = !replay.hidden
    controls.textContent =
      route.current === 'tide'
        ? 'Zahl = offene Züge · × = gesperrt. Boot antippen oder W zum Warten (1 Zug).'
        : normalControls
    chart.hidden = !arrived
    dialog.querySelector<HTMLElement>('#seaLegend')!.hidden = arrived
    chart.textContent =
      route.current === 'tide'
        ? 'Zur ersten Karte'
        : route.current
          ? 'Dritte Suche · Treibeis'
          : 'Zweite Suche · In der Strömung'
    if (drill >= 0) chart.textContent = 'Weitere Seeübungen'
    title.textContent = route.current === 'tide' ? 'Treibeis' : route.current ? 'Strömung' : 'Lichter im Eis'
    sea.classList.toggle('fog', fog)
    sea.style.setProperty('--boat-x', (((route.boat % columns) + 0.5) / columns) * 100 + '%')
    sea.style.setProperty(
      '--boat-y',
      (((Math.floor(route.boat / columns) + 0.5) * columns) / cells) * 100 + '%',
    )
    fogButton.setAttribute('aria-pressed', String(fog))
    listen.hidden = !fog
    listen.disabled = arrived || !left
    hint.disabled = arrived || !left
    undo.disabled = !path.length
    dialog.querySelector('#seaStats')!.textContent =
      left +
      (route.current === 'tide'
        ? left === 1
          ? ' Zug'
          : ' Züge'
        : left === 1
          ? ' Ruderschlag'
          : ' Ruderschläge') +
      ' übrig · ' +
      rescued +
      ' / 3 gerettet'
    dialog.querySelector('#seaStory')!.textContent = arrived
      ? rescued === 3
        ? 'Alle drei sind sicher an Bord. Die Besatzung reicht euch warme Decken.'
        : 'Am Schiff angekommen. Du hast ' + rescued + ' von 3 Menschen gerettet.'
      : !left
        ? 'Die Kraft reicht nicht bis zum Schiff. Nimm einen Zug zurück.'
        : saved
          ? 'Du ziehst jemanden ins Boot. ' +
            (rescued === 3
              ? 'Jetzt zum Schiff!'
              : fog
                ? 'Lausche erneut.'
                : 'Weitere Lichter blinken im Eis.')
          : fog
            ? rescued === 3
              ? 'Alle sind im Boot. Lausche dem Nebelhorn des Schiffs.'
              : 'Im Nebel siehst du nur nahe Lichter. „Lauschen“ zeigt die Richtung zum nächsten Signal.'
            : 'Rette möglichst viele Menschen und erreiche das Schiff, bevor deine Kraft nachlässt.'
    if (drill >= 0 && arrived && rescued === 3) {
      dialog.querySelector('#seaStory')!.textContent =
        path.length === goldTurns[drill]
          ? 'Alle drei gerettet! ★ Gold mit ' + path.length + ' Zügen.'
          : 'Alle drei gerettet! ' + path.length + ' Züge · Gold mit ' + goldTurns[drill] + '.'
    }
    if (route.current === true && !arrived && left && !saved && rescued < 3) {
      dialog.querySelector('#seaStory')!.textContent =
        'Pfeile tragen dich ein Feld weiter, ohne Kraft zu kosten. Rette drei Menschen und erreiche das Schiff.'
    }
    if (route.current === 'tide' && !arrived && left && !saved) {
      dialog.querySelector('#seaStory')!.textContent =
        rescued === 3
          ? 'Alle im Boot! Steuere das Schiff oben rechts an.'
          : fog
            ? 'Lausche den Hilferufen. Warte bei Bedarf, bis sich das Eis öffnet.'
            : 'Rette drei Menschen und erreiche das Schiff. Die Eispassagen wechseln mit jedem Zug.'
    }
    drawTiles(route)
  }
  function drawTiles(route: ReturnType<typeof seaRoute>, trail?: Set<number>) {
    tiles.forEach((tile, i) => {
      const actual = route.kind(i)
      const kind = !trail && fog && actual === 'light' && !route.canRow(i) ? 'water' : actual
      tile.classList.remove('hint', 'landing')
      tile.removeAttribute('aria-keyshortcuts')
      tile.dataset.kind = kind
      tile.disabled = !!trail || !route.canRow(i)
      tile.classList.toggle('trail', !!trail?.has(i) && kind !== 'boat')
      const turns = route.channel(i)
      if (turns !== undefined && kind !== 'boat') {
        tile.dataset.kind = turns ? 'channel' : 'blocked'
        tile.textContent = turns ? String(turns) : '×'
        tile.setAttribute(
          'aria-label',
          'Eispassage · ' +
            coordinate(i) +
            ' · ' +
            (turns === 0 ? 'jetzt gesperrt' : turns === 1 ? 'nur jetzt offen' : 'zwei Züge offen'),
        )
        return
      }
      const arrow = arrows.get(route.drift(i) ?? 0)
      if (arrow) {
        const landing = coordinate(i + route.drift(i)!)
        const blocked = i + route.drift(i)! === route.boat
        tile.dataset.kind = 'current'
        tile.textContent = arrow[0]
        tile.setAttribute(
          'aria-label',
          'Strömung nach ' +
            arrow[1] +
            ' · ' +
            coordinate(i) +
            ' bis ' +
            landing +
            (blocked ? ' · führt zurück zum Boot' : ''),
        )
        return
      }
      if (kind === 'boat' || kind === 'ship') {
        tile.innerHTML = `<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#icon-${kind}"/></svg>`
      } else tile.textContent = symbols[kind][0]
      const wait = kind === 'boat' && !tile.disabled
      tile.setAttribute(
        'aria-label',
        symbols[kind][1] + ' · ' + coordinate(i) + (wait ? ' · Einen Zug warten (W)' : ''),
      )
      if (wait) tile.setAttribute('aria-keyshortcuts', 'w')
    })
  }
  // Reconstruct each turn independently so reviewing a voyage never changes its save or undo history.
  function review(animate = false) {
    const n = time.valueAsNumber
    const frame = seaRoute(route.path.slice(0, n), route.current)
    const before = seaRoute(route.path.slice(0, Math.max(0, n - 1)), route.current)
    const trail = new Set([seaRoute([], route.current).boat])
    for (const index of frame.path) {
      trail.add(index)
      trail.add(index + (route.drift(index) ?? 0))
    }
    drawTiles(frame, trail)
    prev.disabled = n === 0
    next.disabled = n === route.path.length
    const target = frame.path.at(-1)
    if (animate && target !== undefined) animateBoat(before.boat, target, frame.boat)
    if (next.disabled) pause()
    time.setAttribute('aria-valuetext', 'Zug ' + n + ' von ' + route.path.length)
    const position = coordinate(frame.boat)
    const action =
      target === undefined
        ? 'Start auf ' + position
        : before.boat === frame.boat
          ? 'Warten auf ' + position
          : frame.boat !== target
            ? 'Strömung von ' + coordinate(target) + ' nach ' + position
            : coordinate(before.boat) + ' → ' + position
    dialog.querySelector('#seaStats')!.textContent =
      'Zug ' + n + ' / ' + route.path.length + ' · ' + frame.rescued + ' / 3 gerettet'
    dialog.querySelector('#seaStory')!.textContent =
      action +
      (frame.rescued > before.rescued ? ' · Person aufgenommen.' : '') +
      (frame.arrived ? ' · Schiff erreicht.' : !frame.left ? ' · Keine Kraft mehr.' : '')
  }
  replay.onclick = () => {
    signal.stop()
    chart.hidden = listen.hidden = fogButton.hidden = true
    dialog.querySelector<HTMLElement>('#seaLegend')!.hidden = true
    dialog.querySelector<HTMLElement>('#seaActions')!.hidden = true
    dialog.querySelector<HTMLElement>('#replayTools')!.hidden = false
    sea.classList.remove('fog')
    title.textContent = 'Dein Kurs · Rückblick'
    time.hidden = false
    time.max = String(route.path.length)
    time.value = '0'
    review()
    time.focus()
  }
  play.onclick = () => {
    if (playback !== undefined) return pause()
    if (next.disabled) {
      time.value = '0'
      review()
    }
    play.textContent = 'Pause'
    playback = window.setInterval(() => {
      if (!dialog.open || time.hidden || document.hidden) return pause()
      time.stepUp()
      review(true)
    }, 900)
  }
  time.onpointerdown = pause
  time.oninput = () => {
    pause()
    review()
  }
  prev.onclick = () => {
    pause()
    time.stepDown()
    review()
  }
  next.onclick = () => {
    pause()
    time.stepUp()
    review(true)
  }
  dialog.querySelector<HTMLButtonElement>('#seaReturn')!.onclick = () => {
    draw()
    replay.focus()
  }
  // An occupied tile becomes disabled and Chromium can move focus to body.
  document.addEventListener('keydown', (event) => {
    if (!dialog.open || !time.hidden || event.altKey || event.metaKey || event.ctrlKey) return
    if (route.current === 'tide' && event.key.toLowerCase() === 'w') {
      event.preventDefault()
      if (!event.repeat) row(route.boat)
      return
    }
    const step = new Map([
      ['ArrowLeft', -1],
      ['ArrowRight', 1],
      ['ArrowUp', -columns],
      ['ArrowDown', columns],
    ]).get(event.key)
    if (!step) return
    event.preventDefault()
    if (!event.repeat) row(route.boat + step)
  })
  undo.onclick = () => {
    route = seaRoute(route.path.slice(0, -1), route.current)
    draw()
  }
  chart.onclick = () => {
    if (drill >= 0) return dialog.close()
    route = seaRoute([], route.current === true ? 'tide' : !route.current)
    draw()
    fogButton.focus()
  }
  dialog.querySelector<HTMLButtonElement>('#seaReset')!.onclick = () => {
    route = seaRoute([], route.current)
    draw()
  }
  dialog.querySelector<HTMLButtonElement>('#seaClose')!.onclick = () => dialog.close()
  open.onclick = () => {
    drill = -1
    route = campaign
    fog = campaignFog
    draw()
    dialog.showModal()
  }
  return () => {
    drill = -1
    fog = campaignFog
    route = seaRoute([])
    draw()
  }
}
