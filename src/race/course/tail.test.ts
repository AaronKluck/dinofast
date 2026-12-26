import { expect, it } from 'vitest'
import { SLAP, TIP } from '../giants'
import { ROAD, WALL } from '../track'
import { tailAt } from './tail'

const COUNT = 30
const lying = tailAt(0.6, 0, COUNT)
const overRoad = (since: number) => tailAt(since, 1, COUNT).filter(({ x }) => x < WALL)

it('lies on the road up to where the rules say that it reaches', () => {
  expect(lying[COUNT - 1].x).toBeCloseTo(TIP, 0)
  for (const { x, y } of lying) if (x < ROAD) expect(y).toBeLessThan(1)
})

it('is high above the road in between, also above the camera', () => {
  for (let since = SLAP.up; since < SLAP.falls - 0.13; since += 0.1) {
    for (const { y } of overRoad(since)) expect(y).toBeGreaterThan(8)
  }
})

it('moves smoothly, except when it falls', () => {
  const tip = (since: number) => tailAt(since, 0, COUNT)[COUNT - 1]
  for (let since = 0.02; since < SLAP.falls - 0.2; since += 1 / 60) expect(tip(since).distanceTo(tip(since + 1 / 60))).toBeLessThan(0.8)
  expect(tip(SLAP.every - 0.001).distanceTo(tip(0))).toBeLessThan(0.6)
})
