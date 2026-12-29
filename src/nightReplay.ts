import { area, clock, launches, type Night } from './night.ts'
import { rehearseRoute } from './nightMap.ts'
import { nightSave, restoreNight } from './nightSave.ts'

type View = Parameters<typeof nightSave>[1]
type Chapter = { title: string; save: ReturnType<typeof nightSave> }

// Only hold the active journey in memory. Replaying a chapter must not
// replace the player's manual save or resurrect choices from a later chapter.
export class NightReplay {
  private chapters: Chapter[] = []
  record(game: Night, view: View, title: string) {
    if (game.ended) return
    const save = nightSave(game, view)
    if (!restoreNight(save)) return
    const last = this.chapters.at(-1)
    if (last?.title === title && Math.floor(last.save.minutes) === Math.floor(game.minutes)) {
      // Repeating the same action can still change the letter, gear or camera.
      last.save = save
      return
    }
    this.chapters.push({ title, save })
    if (this.chapters.length > 32) this.chapters.splice(1, 1)
  }
  get labels() {
    return this.chapters.map(({ title, save }) => clock(save.minutes) + ' · ' + title)
  }
  get rowingStart() {
    return this.chapters.findLastIndex(
      ({ save }) =>
        save.rowing && save.aboard >= 0 && !save.strokes && save.minutes >= launches[save.aboard] + 3,
    )
  }
  // If all boats have gone, start the selector before the last departure.
  // This only identifies a remaining boat, not a guaranteed route to it.
  get lastBoardingChance() {
    return this.chapters.findLastIndex(
      ({ save }) => save.aboard < 0 && save.minutes < launches[launches.length - 1],
    )
  }
  // Work backwards without truncating the timeline. Only replay() commits a choice.
  latestRoute() {
    for (let index = this.lastBoardingChance; index >= 0; index--) {
      const saved = restoreNight(this.chapters[index].save)
      if (!saved || saved.game.aboard >= 0) continue
      const { boat, spare } = rehearseRoute(saved.game, saved.game.duration, 1)
      if (boat >= 0) return { index, boat, spare }
    }
  }
  preview(index: number) {
    const chapter = this.chapters[index]
    if (!chapter) return
    const restored = restoreNight(chapter.save)
    if (!restored) return
    const { game, lantern } = restored
    const location = game.aboard >= 0 ? 'Rettungsboot' : area(game.player.z, game.player.x)
    const sea = game.water > 0.005 ? Math.round(game.water * 100) + ' cm Wasser' : 'trocken'
    const status =
      game.aboard >= 0
        ? game.aboard === 0
          ? 'Backbord'
          : 'Steuerbord'
        : game.boat < 0
          ? 'Alle Boote abgelegt'
          : (game.boat === 0 ? 'Backbord' : 'Steuerbord') + ' · Abfahrt ' + clock(launches[game.boat])
    return {
      location: location + ' · ' + clock(game.minutes) + ' Uhr',
      status,
      gear: [
        game.aboard < 0 ? sea : '',
        game.jacket ? 'Weste angelegt' : 'ohne Weste',
        lantern ? 'Handlampe an' : '',
      ]
        .filter(Boolean)
        .join(' · '),
      next: game.aboard < 0 && game.boat < 0 ? '' : game.target.action || game.target.text,
    }
  }
  replay(index: number) {
    const chapter = this.chapters[index]
    if (!chapter) return
    const restored = restoreNight(chapter.save)
    if (restored) this.chapters.length = index + 1
    return restored
  }
}
