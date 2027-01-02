/** Morse alphabet for the telegram and the progress through a word. */
export const alphabet: Record<string, string> = {
  A: '.-',
  B: '-...',
  D: '-..',
  E: '.',
  G: '--.',
  K: '-.-',
  L: '.-..',
  N: '-.',
  R: '.-.',
  T: '-',
}

/** Progress through a word, sign by sign. Pure. */
export class Wire {
  word: string
  letter = 0
  index = 0
  constructor(word: string) { this.word = word }
  get done() { return this.letter >= this.word.length }
  get want() { return this.done ? '' : alphabet[this.word[this.letter]][this.index] }
  /** False when it was the wrong sign; nothing is lost then. */
  tap(sign: string) {
    if (this.done || sign !== this.want) return false
    if (++this.index === alphabet[this.word[this.letter]].length) { this.letter++; this.index = 0 }
    return true
  }
}
