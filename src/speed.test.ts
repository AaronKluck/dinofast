import { expect, it } from 'vitest'
import { Tally } from './speed'

/** So many frames that all take the same time. */
function run(tally: Tally, frames: number, gap: number, at = 0): void {
  for (let i = 0; i < frames; i++) tally.add(gap, 4, at)
}

it('has nothing to say before the first frame', () => expect(new Tally('River').report).toBe('River: …'))

it('counts a smooth race', () => {
  const tally = new Tally('River')
  run(tally, 600, 1000 / 60)
  expect(tally.report).toBe('River: 60 fps, slowest second 60 at 0 m, 0% late, script 4.0 ms')
})

it('finds the slowest second, and where that was', () => {
  const tally = new Tally('Meadow')
  run(tally, 90, 20, 100)
  run(tally, 10, 20, 300)
  run(tally, 20, 50, 594)
  run(tally, 80, 20, 700)
  expect(tally.report).toBe('Meadow: 43 fps, slowest second 20 at 594 m, 10% late, script 4.0 ms')
})

it('leaves out the time when the page was hidden', () => {
  const tally = new Tally('Jungle')
  run(tally, 100, 20)
  tally.add(60_000, 4, 0)
  run(tally, 100, 20)
  expect(tally.report).toContain('Jungle: 50 fps')
})
