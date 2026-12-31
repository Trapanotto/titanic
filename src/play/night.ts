/**
 * The last night: one guided story of about seven minutes, 14 April 1912, 23:38, to 2:20.
 * Each beat is a short script; Stage runs the clock, the ship's attitude, the guidance and the tidy-up.
 */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import type { Kind, Person, Pose } from '../world/people.ts'
import { createBerg } from '../world/berg.ts'
import { BOATS, launch } from '../world/deck.ts'
import { order } from '../world/bridge.ts'
import { BEAM, DECK } from '../core/plan.ts'
import { CUT, Stage, free, smooth } from './night-stage.ts'
import { BURST, Rocket, ice, lifeboat, rocketStand, moorings } from './night-fx.ts'
import { Sinking } from './sinking.ts'

interface Beat { id: string; run: (skipped: boolean) => Promise<void> }
type XYZ = { x: number; y: number; z: number }
const PORT = -Math.PI / 2, STARBOARD = Math.PI / 2, AFT = Math.PI
const near = (o: XYZ, dx: number, dz: number): XYZ => ({ x: o.x + dx, y: o.y, z: o.z + dz })
/** Letters S O S: short, short, short, long … */
const SOS = [0, 0, 0, 1, 1, 1, 0, 0, 0]

export class Night {
  active = false
  stage: Stage | null = null
  private ctx!: Ctx
  private done: () => void = () => {}
  private run = 0
  private at = 0
  private sinking: Sinking | null = null
  private boat: { g: T.Group; crew: { p: Person; seat: T.Vector3; yaw: number }[]; eye: T.Vector3 } | null = null
  private clara: Person | null = null
  private ice: T.Group | null = null
  private boarded = false
  private mates: Record<string, Person> = {}
  private v = new T.Vector3()

  /** Name of the running beat, for tests. */
  get beat() { return this.active ? this.beats[this.at]?.id ?? 'end' : null }
  /** Next walking target, for tests. */
  get next() { return this.stage?.next ?? null }

  start(ctx: Ctx, done: () => void) {
    this.stop()
    this.ctx = ctx; this.done = done; this.active = true
    ctx.sky.set('night'); ctx.sea.speed = 1
    this.stage = new Stage(ctx)
    this.stage.setTime(38)
    ctx.player.camera = null
    ctx.player.place(this.stage.spot('boatdeckPort'))
    ctx.world.cull(ctx.player.pos, ctx)
    void this.play(0, false)
  }

  /** Leave the story at any moment; the ship is as before. */
  stop() {
    if (!this.active) return
    this.active = false; this.run++
    this.sinking?.dispose(); this.sinking = null
    this.stage?.dispose(); this.stage = null; order()
    if (this.boat) this.sink(this.boat.g)
    this.boat = this.clara = this.ice = null; this.mates = {}; this.boarded = false
    document.getElementById('end')!.hidden = true
    if (this.faded) { this.faded = false; void this.ctx.ui.fade(false, 0.4) }
  }

  update(dt: number, _ctx: Ctx) { this.stage?.update(dt) }

  /** Jump to the next beat (tests). */
  debugSkip() {
    if (!this.active || this.at >= this.beats.length - 1) return
    void this.play(this.at + 1, true)
  }

  private async play(from: number, skipped: boolean) {
    const run = ++this.run
    this.stage?.cut()
    if (skipped && this.faded) { this.faded = false; void this.ctx.ui.fade(false, 0.1) }
    for (let i = from; i < this.beats.length; i++) {
      if (run !== this.run) return
      this.at = i
      try { await this.beats[i].run(skipped) } catch (e) {
        if (run !== this.run) return
        // A scene that cannot be played must never lock the player in: go on with the next one.
        if (e !== CUT) console.error('night', this.beats[i].id, e)
        skipped = true
        this.stage?.cut()
        continue
      }
      if (run !== this.run) return
      this.stage?.cut(); skipped = false
    }
  }

  // ---- helpers ------------------------------------------------------------------
  private faded = false
  private async dark(on: boolean, s = 0.5) { this.faded = on; void this.ctx.ui.fade(on, s); await this.stage!.wait(s + (on ? 0.05 : 0)) }
  private person(kind: Kind, o: XYZ, yaw: number, pose: Pose = 'stand', seed = 1) { return this.stage!.cast({ kind, x: o.x, y: o.y, z: o.z, yaw, pose, seed }) }
  /** Number of extras by quality. */
  private n(...by: [number, number, number, number]) { return by[this.ctx.q.tier] }
  /** Player to a spot when a beat was entered by a jump. */
  private put(s: XYZ & { yaw?: number }) {
    const { player, world } = this.ctx
    player.camera = null
    player.place({ x: s.x, y: s.y, z: s.z, yaw: s.yaw ?? 0 }); player.freeze(false)
    world.cull(player.pos, this.ctx)
  }
  /** Look at a point of the ship without taking the view away: only when nobody steers. */
  private get deckPort(): XYZ { return this.stage!.spot('boatdeckPort') }
  private get stairDoor(): XYZ { return { x: 41, y: DECK.boat, z: -8.6 } }
  private bridgeCast() {
    const s = this.stage!, b = s.spot('bridge'), w = s.spot('wheel')
    this.mates.murdoch ??= this.person('officer', near(b, 0.5, 3.1), PORT, 'stand', 11)
    this.mates.helm ??= this.person('sailor', near(w, -0.75, 0), 0, 'work', 12)
    this.mates.murdoch.attentive = true
  }
  private radioCast() {
    const s = this.stage!, o = s.spot('operator'), r = s.spot('radio')
    this.mates.phillips ??= this.person('operator', o, s.spot('operator').yaw, 'sit', 21)
    this.mates.bride ??= this.person('operator', near(r, 1.0, 1.05), Math.PI * 0.75, 'stand', 22)
    this.mates.bride.attentive = true
  }

  // ---- the story ------------------------------------------------------------------
  private beats: Beat[] = [
    { id: 'tee', run: async () => {
      const s = this.stage!, { ui, player } = this.ctx, b = s.spot('bridge')
      s.setTime(38); s.slack = 0.4; this.ctx.sea.speed = 1; order(120)
      this.bridgeCast()
      const p = this.deckPort
      this.extras([[p.x + 11, p.z - 0.9, 'gentleman', PORT], [p.x + 12.1, p.z - 1, 'lady', PORT]], 30)
      player.freeze(false)
      await s.wait(0.9)
      void ui.say('', 'Sonntag, 14. April 1912. Kein Mond, kein Wind. Die See ist glatt wie Glas.', 5)
      await s.wait(3)
      s.goal('Bring dem Ersten Offizier den Tee auf die Brücke', b, [['', 'Die Brücke liegt vorn, am Ende des Bootsdecks.']])
      s.want = 39.4
      await s.reach(b, 3.2)
      s.goal('Stell den Tee ab', this.mates.murdoch.pos)
      await s.act('Tee abstellen', this.mates.murdoch.pos, 2.4, 40)
      s.goal(null)
      await s.say('Murdoch', 'Danke. So still habe ich die See noch nie gesehen.')
    } },

    { id: 'eisberg', run: async skipped => {
      const s = this.stage!, { sound, sea } = this.ctx, b = s.spot('bridge')
      s.setTime(39.6)
      this.bridgeCast()
      if (skipped) { sea.speed = 1; order(120); this.put(b); await s.wait(0.4) }
      const m = this.mates.murdoch, tele = s.place('telegraph', near(b, 1.2, -1.2))
      const berg = createBerg(this.ctx.q)
      void this.ctx.renderer.compileAsync(berg, this.ctx.camera, this.ctx.scene).catch(() => {})
      s.later(() => { free(berg); berg.removeFromParent() })
      await s.wait(1)
      for (let i = 0; i < 3; i++) { sound.play('bell', { x: 86, y: 28, z: 0 }); await s.wait(0.85) }
      // The berg comes out of the dark ahead and slides along the starboard side as the bow swings to port.
      const box = new T.Box3().setFromObject(berg), half = (box.max.z - box.min.z) / 2, mid = (box.max.z + box.min.z) / 2
      s.outside.add(berg)
      let x = 330, hit = false
      const clear = BEAM / 2 + half * 0.82 - mid
      const put = () => { const k = smooth((330 - x) / 215); berg.position.set(x, -0.2, T.MathUtils.lerp(5 - mid, clear + (x > 0 ? 0 : -x * 0.05), k)); berg.rotation.y = 0.0012 * (330 - x) }
      put()
      s.frame(dt => {
        x -= dt * (x > 120 ? 9.6 : 5 + 4.6 * Math.max(0.25, sea.speed)); put()
        if (x < 121 && !hit) hit = true
        if (x < -320) berg.visible = false
      })
      s.want = 40
      s.look({ x: 300, y: 20, z: 0 }, 1.6)
      await s.say('Ausguck', 'Eisberg, direkt voraus!', 2.4)
      s.goal('Zieh den Maschinentelegrafen zurück', tele)
      void this.ctx.ui.say('Murdoch', 'Ruder hart Steuerbord! Maschinen volle Kraft zurück!', 3.6)
      if (!await s.act('Volle Kraft zurück', tele, 2.3, 11)) void this.ctx.ui.say('Murdoch', 'Ich mache es selbst.', 2)
      // The real instruments move with it.
      order(-120); sound.play('telegraph', { x: tele.x, y: tele.y, z: tele.z })
      s.goal(null)
      s.frame(dt => { sea.speed = Math.max(hit ? 0 : 0.55, sea.speed - dt * (hit ? 0.075 : 0.03)) })
      await s.wait(2.4)
      void this.ctx.ui.say('Rudergänger', 'Ruder liegt hart über, Sir.', 2.6)
      await s.until(() => hit)
      s.shake = 1.7; s.flicker = 0.35
      sound.play('impact', { x: 110, y: 0, z: 13 })
      this.dropIce()
      await s.wait(4.2)
      s.shake = Math.max(s.shake, 0.4)
      await s.say('Murdoch', 'Maschinen stopp. Schotten schließen.')
      order(0); sound.play('telegraph')
      s.want = 41
      await s.until(() => sea.speed <= 0.02 || x < -60)
      sea.speed = 0
      m.attentive = true
      s.goal(null)
      await s.wait(1.4)
      await s.say('', 'Die Maschinen stehen. Zum ersten Mal seit vier Tagen ist es still.', 4)
    } },

    { id: 'kapitaen', run: async skipped => {
      const s = this.stage!, b = s.spot('bridge'), c = s.spot('captain'), { sea } = this.ctx
      this.bridgeCast(); sea.speed = 0; order(0)
      if (skipped) { this.dropIce(true); this.put(b); s.setTime(41) }
      const cap = this.mates.captain ??= this.person('captain', c, AFT, 'stand', 1)
      cap.attentive = true
      s.look(cap.pos)
      await s.say('Kapitän Smith', 'Mr. Murdoch, was war das?', 2.4)
      await s.say('Murdoch', 'Ein Eisberg, Sir.', 2.2)
      await this.dark(true, 0.6)
      s.setTime(73)
      s.dismiss(this.mates.helm); delete this.mates.helm
      this.crowdDeck(1)
      await s.wait(0.5)
      await this.dark(false, 0.9)
      s.goal('Sprich mit dem Kapitän', cap.pos, [['Kapitän Smith', 'Zu mir, bitte.']])
      await s.reach(cap.pos, 3.4)
      s.goal(null)
      await s.say('Kapitän Smith', 'Fünf Abteilungen laufen voll. Mr. Andrews gibt dem Schiff noch zwei Stunden.')
      await s.say('Kapitän Smith', 'Bringen Sie das in den Funkraum: 41 Grad 46 Nord, 50 Grad 14 West. Sie sollen um Hilfe rufen.')
    } },

    { id: 'funk', run: async skipped => {
      const s = this.stage!, { sound, ui } = this.ctx, r = s.spot('radio')
      if (skipped) { s.setTime(73); this.ctx.sea.speed = 0; this.dropIce(true); this.crowdDeck(1); this.put(s.spot('bridge')) }
      this.radioCast()
      s.goal('Bring die Position in den Funkraum', r, [['Offizier', 'Der Funkraum ist achtern, Backbordseite. Schnell!']])
      s.want = 75
      await s.until(() => this.ctx.world.current === 'radio')
      s.goal(null)
      await s.say('Phillips', '41,46 Nord. 50,14 West. Verstanden.', 2.6)
      await s.say('Bride', 'Gib SOS. Es ist der neue Ruf, vielleicht hast du nie wieder Gelegenheit dazu.')
      const key = s.place('key', near(s.spot('operator'), 0.5, -0.5))
      let i = 0, last = -9, idle = s.t
      const line = () => SOS.map((l, k) => (k && k % 3 === 0 ? '   ' : k ? ' ' : '') + (l ? (k < i ? '▬' : '▭') : k < i ? '●' : '○')).join('')
      const show = () => ui.goal('Sende den Notruf', line())
      s.goal('Sende den Notruf', near(r, -0.7, 0.8)); s.look(key); show()
      const tap = () => {
        // Any press counts; a long sign simply needs a moment before the next.
        if (i >= 9 || s.t - last < (i && SOS[i - 1] ? 0.3 : 0.1)) return
        last = idle = s.t
        sound.play('morse', { volume: 0.8, text: SOS[i] ? '-' : '.' })
        i++; show()
      }
      const drop = s.anywhere(() => (SOS[Math.min(i, 8)] ? 'Lang' : 'Kurz'), tap)
      let helped = 0
      s.frame(() => {
        if (i < 9 && s.t - idle > 7 && s.t - helped > 7) { helped = s.t; void ui.say('Phillips', i < 3 || i > 5 ? 'Dreimal kurz.' : 'Dreimal lang.', 2) }
        // Phillips takes over when the hand stays still.
        if (i < 9 && s.t - idle > 24) tap()
      })
      await s.until(() => i >= 9)
      drop()
      await s.wait(0.7)
      s.want = 85
      s.goal(null)
      await s.wait(1.2)
      sound.play('morse', { volume: 0.35, text: 'MPA' }); await s.wait(1.6)
      await s.say('Phillips', 'Antwort von der Carpathia. „Kommen sofort. Sind 58 Meilen entfernt.“')
      await s.say('Bride', 'Dann braucht sie vier Stunden.', 2.6)
      await s.say('Phillips', 'Ich sende weiter. Gehen Sie an Deck und helfen Sie.', 3)
    } },

    { id: 'clara', run: async skipped => {
      const s = this.stage!, { ui } = this.ctx, girl = s.spot('loungeGirl'), door = this.stairDoor
      if (skipped) { s.setTime(88); this.ctx.sea.speed = 0; this.dropIce(true); this.crowdDeck(1); this.put(near(s.spot('radio'), 0, 0)) }
      const mother = this.mates.mother ??= this.person('lady', near(door, 2.4, -0.6), 0, 'stand', 41)
      mother.attentive = true
      this.clara ??= this.person('girl', girl, girl.yaw, 'stand', 8)
      this.clara.attentive = true
      this.crowdInside()
      s.goal('Hilf auf dem Bootsdeck', mother.pos)
      s.want = 96
      await s.reach(mother.pos, 2.4)
      s.goal(null)
      s.look(mother.pos)
      await s.say('Mutter', 'Bitte, meine Tochter! Clara ist acht. Sie wartet unten im Salon.', 3.8)
      s.goal('Finde Clara im Salon', girl, [['Steward', 'Der Salon liegt ein Deck tiefer: die große Treppe hinunter, dann nach achtern.'], ['', 'Das Deck neigt sich. Die Treppe steht schon schief.']])
      s.want = 112
      const inStair = () => this.ctx.world.current === 'stair'
      void s.until(inStair).then(() => { s.flicker = 0.7; this.ctx.sound.play('creak', { volume: 0.6 }) }, () => {})
      let next = s.t + 22
      s.frame(() => { if (s.t > next) { next = s.t + 26; s.flicker = 0.5; this.ctx.sound.play('creak', { volume: 0.4 }) } })
      await s.reach(girl, 9)
      void ui.say('Clara', 'Hallo? Ist da jemand?', 2.6)
      await s.reach(girl, 2.4)
      s.goal('Nimm Clara mit', girl)
      await s.act('Clara an die Hand nehmen', girl, 2.6)
      s.goal(null)
      s.want = 122
      this.clara.follow(true)
      s.look(this.clara.pos)
      await s.say('Clara', 'Mama hat gesagt, ich soll hier warten. Warum ist alles so schief?')
      await s.say('', '„Komm mit nach oben. Sie wartet auf dich.“', 2.6)
    } },

    { id: 'treppe', run: async skipped => {
      const s = this.stage!, { sound } = this.ctx, door = this.stairDoor, girl = s.spot('loungeGirl')
      if (skipped) { s.setTime(122); this.ctx.sea.speed = 0; this.dropIce(true); this.put(girl); this.crowdInside() }
      // Her mother is already at the boat.
      s.dismiss(this.mates.mother); delete this.mates.mother
      this.withClara()
      if (s.now < 121) s.setTime(121)
      this.crowdDeck(2); this.band()
      s.goal('Bring Clara hinauf zum Bootsdeck, Backbord', door, [['Clara', 'Ist es die Treppe hinauf?'], ['Steward', 'Alle Damen und Kinder an Deck, bitte. Backbord.']])
      s.want = 146
      sound.music('hymn')
      let next = s.t + 12
      s.frame(() => { if (s.t > next) { next = s.t + 19; s.flicker = 0.8; sound.play(s.t % 2 > 1 ? 'creak' : 'china', { volume: 0.6 }) } })
      const inStair = () => this.ctx.world.current === 'stair'
      void s.until(inStair).then(() => this.ctx.ui.say('Clara', 'Hörst du? Da spielt jemand Musik.', 3), () => {})
      await s.reach(door, 2.2)
      s.goal(null)
    } },

    { id: 'rakete', run: async skipped => {
      const s = this.stage!, { sound, ui } = this.ctx, d = s.spot('boatD')
      if (skipped) { s.setTime(146); this.ctx.sea.speed = 0; this.dropIce(true); this.crowdDeck(2); this.band(); this.put({ ...this.stairDoor, z: -9.6, yaw: 0 }) }
      s.dismiss(this.mates.mother); delete this.mates.mother
      this.withClara()
      sound.music('hymn')
      const y = DECK.boat
      const at = { x: d.x - 0.9, y: s.floor(d.x - 0.9, -12.6, y), z: -12.9 }
      s.aboard.add(rocketStand(this.ctx, at.x, at.y, at.z))
      const boxhall = this.mates.boxhall ??= this.person('officer', near(at, 1.5, 0.7), Math.PI * 0.8, 'stand', 14)
      boxhall.attentive = true
      s.goal('Geh nach vorn zu Boot D', at, [['Offizier', 'Hierher! Ich brauche eine Hand.'], ['Clara', 'Da vorn stehen Leute.']])
      s.want = 158
      await s.reach(at, 4)
      s.goal('Zünde die Notrakete', at)
      void ui.say('Offizier Boxhall', 'Dort drüben ist ein Licht. Vielleicht sehen sie uns. Zünden Sie die Rakete.', 4.6)
      await s.act('Rakete zünden', near(at, 0, 0.3), 2.4)
      s.goal(null)
      const r = new Rocket(this.ctx, s.outside)
      s.later(() => { free(s.outside) })
      s.frame(dt => r.update(dt))
      sound.play('rocket', { x: at.x, y: at.y, z: at.z, time: 1.9 })
      r.fire(this.ctx.world.toWorld(this.v.set(at.x, at.y + 1.3, at.z)))
      s.look({ x: at.x + BURST.x, y: at.y + BURST.y - 12, z: at.z + BURST.z }, 5, true)
      await s.wait(3.2)
      await s.say('Clara', 'So viele Sterne.', 2.4)
      await s.wait(1.4)
      s.look(boxhall.pos, 1.6)
      await s.say('Offizier Boxhall', 'Das Licht rührt sich nicht. … Bringen Sie das Kind zum Boot.', 3.8)
      // Let the stars burn out before the scene is tidied.
      await s.until(() => r.t < 0)
    } },

    { id: 'boot', run: async skipped => {
      const s = this.stage!, { sound, ui, player } = this.ctx, d = s.spot('boatD')
      if (skipped) { s.setTime(160); this.ctx.sea.speed = 0; this.dropIce(true); this.crowdDeck(2); this.band(); this.put(near(d, -7, 1)) }
      this.withClara()
      sound.music('hymn')
      // The boat, its people and Lightoller are there after a short darkness; Boxhall has left with his own boat.
      if (!skipped) await this.dark(true, 0.4)
      s.dismiss(this.mates.boxhall); delete this.mates.boxhall
      const boat = this.makeBoat()
      const l = this.mates.lightoller ??= this.person('officer', near(d, 1.9, 0.5), Math.PI, 'stand', 13)
      l.attentive = true
      if (!skipped) await this.dark(false, 0.6)
      s.goal('Bring Clara zu Boot D', d, [['Offizier Lightoller', 'Frauen und Kinder! Hierher!'], ['Clara', 'Ist das unser Boot?']])
      s.want = 177
      await s.reach(d, 2.6)
      s.goal(null)
      s.look({ x: DAVIT.x - 1, y: 0, z: DAVIT.z })
      await s.say('Mutter', 'Clara! Gott sei Dank.', 2.4)
      s.goal('Hilf Clara ins Boot', d)
      await s.act('Clara ins Boot heben', d, 3.2)
      s.goal(null)
      await this.dark(true, 0.3)
      this.clara!.follow(false)
      boat.crew.push({ p: this.clara!, seat: new T.Vector3(-1.05, 0.02, 0.1), yaw: 0 }); this.clara!.pose = 'sit'
      await this.dark(false, 0.5)
      await s.say('Clara', 'Kommst du nicht mit?', 2.4)
      s.want = 184
      await s.say('Offizier Lightoller', 'Im Boot fehlt jemand am Ruder. Können Sie rudern?', 3.4)
      let pick = -1
      while (pick < 0) {
        player.freeze(true)
        pick = (await s.follow(ui.choose('Boot D', ['Einsteigen', 'Zurückbleiben und helfen']))) ?? -1
        player.freeze(false)
        if (pick >= 0) break
        // Closed without an answer: the way back stays visible.
        s.goal('Entscheide dich bei Boot D', d, [['Offizier Lightoller', 'Können Sie rudern? Wir müssen fieren!']])
        await s.act('Entscheiden', d, 4)
        s.goal(null)
      }
      this.boarded = pick === 0
      if (!this.boarded) player.lock()
    } },

    { id: 'abschied', run: async skipped => {
      const s = this.stage!
      if (skipped) {
        s.setTime(184); this.ctx.sea.speed = 0; this.crowdDeck(2); this.put(s.spot('boatD')); this.withClara(); this.clara!.follow(false)
        const b = this.makeBoat()
        if (!b.crew.some(c => c.p === this.clara)) { b.crew.push({ p: this.clara!, seat: new T.Vector3(-1.05, 0.02, 0.1), yaw: 0 }); this.clara!.pose = 'sit' }
        this.boarded = !this.debugStay
      }
      if (this.boarded) await this.ride(); else await this.remain()
    } },

    { id: 'untergang', run: async skipped => {
      const s = this.stage!, { ui, player, sound } = this.ctx
      sound.music(null)
      if (skipped) await this.dark(true, 0.2)
      ui.goal(null)
      s.freePose = true
      s.dismiss(...s.folk); this.mates = {}; this.clara = null
      if (this.boat) this.sink(this.boat.g)
      this.boat = null
      free(s.aboard); free(s.outside); this.ice = null; s.release()
      this.ctx.sea.speed = 0
      const film = this.sinking = new Sinking(this.ctx)
      s.later(() => { film.dispose(); if (this.sinking === film) this.sinking = null; s.freePose = false; this.ctx.world.only = null })
      const work = film.build()
      await s.until(() => { const t = performance.now(); while (performance.now() - t < 12) if (work.next().done) return true; return false })
      const hold = player.pos.clone()
      player.freeze(false)
      // After staying aboard the ship already lies deeper.
      film.start(this.boarded || skipped ? 0 : 5)
      let skip = false, last = 0, on = true, fresh = true
      s.frame(dt => {
        film.update(dt)
        player.pos.copy(hold); player.speed = 0
        const v = film.veil > 0 ? 1 : 0
        if (v !== last && film.t > 1) { last = v; void ui.fade(!!v, v ? 0.3 : 0.45); this.faded = !!v }
      })
      await s.wait(0.25)
      await this.dark(false, 1.6)
      await s.wait(1.4)
      const drop = s.anywhere('Überspringen', () => { if (fresh) skip = true })
      // The button leaves the picture until somebody touches a control; a press that begins without it only brings it back.
      const key = document.getElementById('use')!, wake = (e: Event) => { if (e.type !== 'pointermove') fresh = on; seen = s.t }
      let seen = s.t
      for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, wake, true)
      s.later(() => { for (const e of ['pointerdown', 'pointermove', 'keydown']) removeEventListener(e, wake, true); key.style.cssText = '' })
      s.frame(() => { on = s.t - seen < 4; key.style.cssText = `transition:opacity .6s;opacity:${on ? 1 : 0};pointer-events:${on ? 'auto' : 'none'}` })
      const tell = (t: number, text: string, sec: number) => s.until(() => film.t > t).then(() => { if (!skip) void ui.say('', text, sec) }, () => {})
      void tell(5.4, '2:15 Uhr', 3)
      void tell(35.6, '2:18 Uhr. Das Licht erlischt.', 3.6)
      void tell(66, '2:20 Uhr', 3.4)
      await s.until(() => film.done || skip)
      drop()
      if (skip) { await this.dark(true, 0.6); film.t = Math.max(film.t, 67); film.update(0); await this.dark(false, 1) }
      ui.hush(); sound.music('elegy')
      player.freeze(true)
      ui.end(['Die Titanic sank am 15. April 1912 um 2.20 Uhr.', 'Etwa 1.500 Menschen starben. Rund 700 überlebten.'], [
        { label: 'Noch einmal', main: true, on: () => void this.again() },
        { label: 'Menü', on: () => { void ui.fade(true, 0.4).then(() => { this.done(); return ui.fade(false) }) } },
      ])
      // The quiet sea stays behind the card until a button is pressed.
      await s.until(() => false)
    } },
  ]
  /** Tests: take the second ending when jumping over the choice. */
  debugStay = false

  private async again() {
    const { ctx, done } = this
    await ctx.ui.fade(true, 0.5)
    this.start(ctx, done)
    await ctx.ui.fade(false, 0.8)
  }

  // ---- people ------------------------------------------------------------------------
  private extras(list: [number, number, Kind, number, Pose?][], seed: number) {
    return list.map(([x, z, k, yaw, pose], i) => {
      // Beside the boats while they are still on their chocks.
      const at = this.ctx.physics.move({ x, y: DECK.boat, z }, 0, 0)
      return this.person(k, at, yaw, pose ?? 'stand', seed + i)
    })
  }
  /** 1: boats are made ready. 2: the last boats, many people. */
  private crowdDeck(level: 1 | 2) {
    const s = this.stage!
    s.boats(level)
    if (level === 2) s.shutLadders()
    if (this.mates['deck' + level]) return
    if (level === 2) for (const k of Object.keys(this.mates)) if (/^crowd1/.test(k)) { s.dismiss(this.mates[k]); delete this.mates[k] }
    const early: [number, number, Kind, number, Pose?][] = [
      [51, -12.2, 'sailor', PORT, 'work'], [54.5, -12.2, 'sailor', PORT, 'work'], [36, -11.8, 'gentleman', PORT], [37, -12, 'lady', PORT], [33.5, -9.2, 'steward', 0], [29, -12.1, 'sailor', PORT, 'work'],
      [26, -10.8, 'lady', 0.4], [25, -11.4, 'gentleman', 0.2], [57, 11.8, 'sailor', STARBOARD, 'work'], [20, -9.4, 'gentleman', 0], [48.8, -11.9, 'officer', PORT], [17, -11.6, 'lady', 0],
    ]
    const late: [number, number, Kind, number, Pose?][] = [
      [46, -12.3, 'gentleman', PORT], [44.6, -11.9, 'gentleman', PORT], [42.5, -12.2, 'lady', PORT], [35.6, -12.3, 'gentleman', PORT, 'wave'], [31.8, -11.9, 'gentleman', PORT], [30.8, -12.2, 'lady', PORT], [31, -9.3, 'steward', 0],
      [27, -12, 'gentleman', PORT], [25, -10, 'stoker', 0], [24.2, -10.6, 'stoker', 0], [21, -12, 'gentleman', PORT], [19, -10.9, 'lady', 0], [18, -10, 'gentleman', 0], [60.8, -9.2, 'sailor', PORT], [62, -10.4, 'gentleman', AFT],
      [16, -12, 'stoker', PORT], [14, -10.4, 'gentleman', 0], [12, -11.6, 'sailor', 0], [10, -10, 'gentleman', 0], [8, -11.4, 'lady', 0],
    ]
    const n = level === 1 ? this.n(4, 6, 9, 12) : this.n(6, 10, 15, 20)
    const p = this.extras((level === 1 ? early : late).slice(0, n), level * 100)
    p.forEach((a, i) => { this.mates[`crowd${level}-${i}`] = a })
    this.mates['deck' + level] = p[0]
  }
  private crowdInside() {
    if (this.mates.steward) return
    const s = this.stage!, l = s.spot('lounge'), st = s.spot('stair')
    this.mates.steward = this.person('steward', near(st, 1.2, 0.8), Math.PI * 0.5, 'stand', 51)
    this.mates.steward.attentive = true
    if (this.ctx.q.tier > 0) this.mates.in1 = this.person('gentleman', near(l, -4, 2.4), 0.6, 'stand', 52)
    if (this.ctx.q.tier > 1) this.mates.in2 = this.person('gentleman', near(l, -4.9, 3.1), -0.4, 'stand', 53)
  }
  private band() {
    if (this.mates.band0) return
    // Wallace Hartley's musicians played on the boat deck near the staircase entrance.
    const list: [number, number, number][] = [[37.4, -8.3, -1.2], [36.2, -8.1, -1.5], [35, -8.3, -1.9], [36.6, -9.3, 1.5]]
    list.slice(0, this.n(3, 3, 4, 4)).forEach(([x, z, yaw], i) => { this.mates['band' + i] = this.person('musician', { x, y: DECK.boat, z }, yaw, 'violin', 60 + i) })
  }
  private withClara() {
    const p = this.ctx.player.pos, d = this.ctx.player.dir
    if (!this.clara) this.clara = this.person('girl', { x: p.x - d.x * 1.2, y: p.y, z: p.z - d.z * 1.2 }, 0, 'stand', 8)
    this.clara.follow(true)
  }
  private dropIce(settled = false) {
    if (this.ice) return
    const s = this.stage!, w = s.spot('welldeck'), g = this.ice = ice(this.ctx, w, (x, z) => s.floor(x, z, w.y))
    s.aboard.add(g)
    if (settled) return
    let v = 0
    g.position.y = 9
    const stop = s.frame(dt => { v += 9 * dt; g.position.y = Math.max(0, g.position.y - v * dt); if (!g.position.y) stop() })
    s.later(() => { g.position.y = 0 })
  }

  private sink(g: T.Group) { free(g); g.removeFromParent() }

  // ---- boat D ---------------------------------------------------------------------------
  private makeBoat() {
    if (this.boat) return this.boat
    const s = this.stage!, d = s.spot('boatD')
    s.boats(2)
    s.takeBoatD()
    const { g, parts } = lifeboat(this.ctx, 0, 3)
    const boat = this.boat = { g, crew: [] as { p: Person; seat: T.Vector3; yaw: number }[], eye: new T.Vector3(-2.9, 1.66, -0.1) }
    g.userData.oars = parts
    // Shipped until the boat is afloat.
    for (const [k, o] of Object.entries(parts)) { const side = k.endsWith('-1') ? -1 : 1; o.userData.z = o.position.z; o.position.z -= side * 0.42; o.position.y -= 0.3; o.rotation.y = -side * 1.5 }
    const seat = (k: Kind, x: number, z: number, yaw: number, pose: Pose, seed: number) => boat.crew.push({ p: this.person(k, d, yaw, pose, seed), seat: new T.Vector3(x, 0.02, z), yaw })
    if (!this.mates.mother) this.mates.mother = this.person('lady', d, 0, 'sit', 41)
    this.mates.mother.pose = 'sit'; this.mates.mother.attentive = false
    boat.crew.push({ p: this.mates.mother, seat: new T.Vector3(-1.1, 0.02, 0.62), yaw: 0 })
    seat('sailor', 0.55, 0.3, AFT, 'row', 71)
    if (this.ctx.q.tier > 0) seat('sailor', 0.55, -0.42, AFT, 'row', 72)
    seat('lady', 1.6, 0.35, AFT, 'sit', 73); seat('lady', -1.1, -0.6, 0.2, 'sit', 74)
    if (this.ctx.q.tier > 1) { seat('girl', 1.55, -0.35, AFT, 'sit', 75); seat('lady', 2.6, 0.1, AFT, 'sit', 76) }
    this.ctx.scene.add(g)
    let level = DECK.boat - 0.05, away = 0
    const hang = () => {
      // On the falls: level, straight below the davits. Afloat: free of the ship.
      const { world } = this.ctx, p = this.v.set(DAVIT.x, level, DAVIT.z)
      if (away <= 0) launch(world, 2, 1, Math.max(0, DECK.boat - level))
      world.toWorld(p)
      const afloat = p.y <= 0.02 || away > 0
      boat.g.position.set(p.x + away * 0.24, afloat ? 0.02 + 0.05 * Math.sin(s.t * 0.9) : p.y, p.z - away)
      if (!afloat) boat.g.rotation.set(0.012 * Math.sin(s.t * 1.7), 0, 0.02 * Math.sin(s.t * 2.3) * Math.min(1, DECK.boat - level))
      else boat.g.rotation.set(0.016 * Math.sin(s.t * 1.1), Math.min(1.15, away * 0.03), 0.014 * Math.sin(s.t * 0.8))
      boat.g.updateMatrixWorld()
      const inv = world.ship.matrixWorld.clone().invert()
      for (const c of boat.crew) { this.v.copy(c.seat).applyMatrix4(boat.g.matrixWorld).applyMatrix4(inv); c.p.pos.copy(this.v); c.p.yaw = c.yaw - boat.g.rotation.y }
    }
    boat.g.userData.set = (l: number, a: number) => { level = l; away = a }
    s.keep(hang)
    hang()
    return boat
  }

  /** Boarding: down along the lit hull, then away from the ship. */
  private async ride() {
    const s = this.stage!, { player, sound, world } = this.ctx, boat = this.boat ?? this.makeBoat()
    await this.dark(true, 0.4)
    for (const k of ['lightoller', 'boxhall']) if (this.mates[k]) this.mates[k].attentive = false
    const hold = player.pos.clone(), eye = new T.Vector3(), f = new T.Vector3()
    player.yaw = STARBOARD - 0.5; player.pitch = 0.05
    player.camera = cam => {
      eye.copy(boat.eye).applyMatrix4(boat.g.matrixWorld)
      const c = Math.cos(player.pitch)
      f.set(Math.cos(player.yaw) * c, Math.sin(player.pitch), Math.sin(player.yaw) * c)
      cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(eye.add(f)); cam.rotateZ(-boat.g.rotation.x * 0.6)
    }
    s.later(() => { player.camera = null; world.only = null })
    let level = DECK.boat, away = 0, phase = 0, stroke = 0
    // The view follows the ship slowly unless the player looks around.
    let yaw = player.yaw, free = 0
    s.frame(dt => {
      player.pos.copy(hold); player.speed = 0
      if (Math.abs(player.yaw - yaw) > 1e-4) free = s.t + 5
      if (s.t > free && away > 4) player.yaw += (Math.atan2(-boat.g.position.z, 18 - boat.g.position.x) - player.yaw) * (1 - Math.exp(-dt * 0.35))
      yaw = player.yaw
      if (phase === 1) {
        // Paid out by hand, in small jerks.
        const jerk = 0.45 + 0.55 * Math.max(0, Math.sin(s.t * 2.1))
        level -= dt * 0.98 * jerk
      } else if (phase === 2) {
        stroke += dt / 2.7
        away += dt * Math.min(3.1, 0.5 + away * 0.12) * (0.75 + 0.4 * Math.sin(stroke * 6.283))
        const oars = boat.g.userData.oars as Record<string, T.Group>
        for (const [k, o] of Object.entries(oars)) { const side = k.endsWith('-1') ? -1 : 1, a = stroke * 6.283; if (o.userData.z) { o.position.z = o.userData.z; o.position.y += 0.3; o.userData.z = 0 } o.rotation.set(side * (0.16 + 0.15 * Math.cos(a)), side * 0.5 * Math.sin(a), 0) }
      }
      boat.g.userData.set(level, away)
    })
    const steer = player.frozen
    if (steer) player.freeze(false)
    s.want = 186
    await s.wait(0.3)
    await this.dark(false, 0.8)
    await s.say('Offizier Lightoller', 'Langsam fieren! Vorn und achtern zugleich!', 3)
    sound.play('creak', { volume: 0.4 }); phase = 1
    await s.wait(7)
    void this.ctx.ui.say('Clara', 'In den Fenstern ist noch Licht.', 3)
    await s.until(() => boat.g.position.y < 0.4)
    sound.play('splash', { volume: 0.5 })
    await s.wait(1.6)
    void this.ctx.ui.say('Matrose', 'Riemen raus! Rudert, so weit ihr könnt.', 3)
    phase = 2
    let beat = 0
    const oar = s.frame(() => { const k = Math.floor(stroke); if (k !== beat) { beat = k; sound.play('splash', { volume: 0.16 }) } })
    await s.until(() => away > 30)
    void this.ctx.ui.say('Mutter', 'Sieh nicht hin, mein Schatz.', 3)
    await s.until(() => away > 54)
    oar()
    await this.dark(true, 1)
  }

  /** Staying: one more boat to free while the sea comes up the deck. */
  private async remain() {
    const s = this.stage!, { player, sound, ui } = this.ctx, boat = this.boat ?? this.makeBoat(), d = s.spot('boatD')
    player.freeze(false)
    let level = DECK.boat, away = 0
    s.frame(dt => {
      if (boat.g.position.y > 0.1 && !away) level -= dt * 0.9; else away += dt * Math.min(2.4, 0.4 + away * 0.1)
      boat.g.userData.set(level, away)
    })
    // The clock waits for the player here, or the decks below would lie under the sea.
    s.slack = 0.4
    this.clara!.pose = 'sit'
    void ui.say('Clara', 'Danke!', 2)
    await s.wait(2.4)
    s.want = 189
    await s.say('Offizier Lightoller', 'Auf dem Dach liegt noch ein Faltboot. Helfen Sie, es loszumachen.', 3.6)
    // Everybody forward walks aft, away from the water.
    s.dismiss(this.mates.murdoch); delete this.mates.murdoch
    let k = 0
    for (const p of s.folk) if (p.pos.x > d.x - 4 && p !== this.mates.lightoller && p !== this.mates.captain && !boat.crew.some(c => c.p === p)) void p.goTo([[d.x - 8 - k, -9.6], [d.x - 14 - 1.4 * k++, -9.8]], 1.3).catch(() => {})
    const wall = -7.2, ropes = [0, 1, 2].map(i => { const x = d.x + 2.6 - i * 1.9; return { x, y: s.floor(x, -8.4, DECK.boat), z: -8.2 } })
    const lines = moorings(this.ctx, DECK.boat + 2.91, ropes, wall)
    s.aboard.add(...lines)
    this.mates.lightoller?.goTo([[ropes[0].x + 1.2, -8.9]], 1.4).catch(() => {})
    for (const [i, at] of ropes.entries()) {
      s.goal('Löse die Leinen des letzten Faltboots', at, [['Offizier Lightoller', 'Hierher, an die Leinen!']])
      await s.act('Leine lösen', at, 1.9)
      lines[i].visible = false
      sound.play('snap', { volume: 0.35 }); s.haste = 3; s.want = 190.4 + i * 1.3
      if (i === 0) {
        void ui.say('Matrose', 'Das Wasser kommt aufs Vorschiff.', 2.8)
        void this.mates.captain?.goTo([[66, -8.2], [d.x + 5.5, -9.4]], 1.5).catch(() => {})
      }
      if (i === 1) { sound.play('creak', { volume: 0.8 }); s.flicker = 0.7 }
      await s.wait(1.6)
    }
    s.goal(null)
    s.haste = 6; s.want = 199
    if (this.mates.captain) s.look(this.mates.captain.pos, 2)
    void ui.say('Kapitän Smith', 'Sie haben Ihre Pflicht getan. Mehr kann niemand verlangen.', 4.4)
    await s.wait(2.5)
    s.look({ x: 100, y: 13, z: -13 }, 3)
    void this.mates.captain?.goTo([[d.x - 6, -10.3], [d.x - 18, -10.5]], 1.1).catch(() => {})
    void this.mates.lightoller?.goTo([[d.x - 6, -9.2], [d.x - 18, -9.6]], 1.1).catch(() => {})
    // The sea reaches the boat deck; nothing more is shown.
    const height = () => { this.ctx.world.toWorld(this.v.copy(player.pos)); return this.v.y }
    const end = s.t + 17
    await s.until(() => height() < 0.9 || s.t > end)
    sound.music(null)
    await this.dark(true, 2.6)
    await s.wait(1.2)
  }
}
/** Boat D used the davits of cutter 2. */
const DAVIT = BOATS.find(b => b.n === 2)!
