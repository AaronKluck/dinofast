import { paintBroadLeaves, paintCrown, paintPalm, paintTrunk, paintVine, type Greens } from '../foliage'
import { HIGH, spread, WIDE, type Pen } from './brush'

/** A row of jungle trees. */
export interface Row {
  /** How high the crowns are, and how much that changes. */
  top: number
  wave: number
  crown: number
  every: number
  greens: Greens
  bark: string
  /** How many of the trees are palms, from 0 to 1. */
  palms?: number
}

export function paintWoods(c: Pen, row: Row): void {
  const { top, wave, crown, every, greens } = row
  c.fillStyle = greens[0]
  c.fillRect(0, HIGH - top + crown, WIDE, top)
  spread(top, every, (x, random) => {
    const y = HIGH - top - Math.sin((x / WIDE) * Math.PI * 6 + top) * wave * 0.6 - random() * wave
    paintTree(c, row, x, y, random)
  })
}

function paintTree(c: Pen, { crown, greens, bark, palms = 0.18 }: Row, x: number, y: number, random: () => number): void {
  const [size, seed] = [crown * (0.8 + random() * 0.6), random() * 1e6]
  if (random() < palms) return paintPalm(c, x, HIGH, HIGH - y + crown, bark, greens, seed)
  paintTrunk(c, x, y, HIGH, size * 0.13, bark, greens[0])
  paintCrown(c, x, y, size, greens, seed)
  if (random() < 0.5) paintVine(c, x + size * 0.5, y + size * 0.3, size * (1 + random() * 1.2), greens[1], seed)
}

/** Big leaves along the bottom. */
export function paintUndergrowth(c: Pen, greens: Greens, tall = 60): void {
  spread(77, 30, (x, random) => paintBroadLeaves(c, x, HIGH - 6, tall * (1 + random()), greens, random() * 1e6))
}
