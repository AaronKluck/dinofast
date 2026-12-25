import { expect, it } from 'vitest'
import { tailEdge } from './pose'

/** Where the tip of the tail is: 0 is straight behind, and positive is to the right. */
function tipAngle(since: number, target: number): number {
  const [, tip] = tailEdge(0, since, target)
  return Math.atan2(tip.z, -tip.x)
}

it.each([['behind', 0], ['behind and right', 0.8], ['right', 1.5], ['behind and left', -0.8], ['left', -1.5]])('sweeps the tail over a target %s', (_, target) => {
  const side = target < 0 ? -1 : 1
  expect((tipAngle(0.26, target) - target) * side).toBeLessThan(0)
  expect((tipAngle(0.44, target) - target) * side).toBeGreaterThan(0)
})

it('brings the tail back to the middle', () => {
  expect(tipAngle(2, 1.5)).toBeCloseTo(tipAngle(99, 0), 5)
})
