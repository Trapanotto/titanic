import { clock, type Night } from './night.ts'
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
    if (last?.title === title && Math.floor(last.save.minutes) === Math.floor(game.minutes)) return
    this.chapters.push({ title, save })
    if (this.chapters.length > 32) this.chapters.splice(1, 1)
  }
  get labels() {
    return this.chapters.map(({ title, save }) => clock(save.minutes) + ' · ' + title)
  }
  replay(index: number) {
    const chapter = this.chapters[index]
    if (!chapter) return
    const restored = restoreNight(chapter.save)
    if (restored) this.chapters.length = index + 1
    return restored
  }
}
