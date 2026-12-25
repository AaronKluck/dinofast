import { describe, expect, it } from 'vitest'
import { RACERS } from '..'
import { bounce, FOOT, jump, ON_HEAD, type Moment } from './jump'

const HEADS = RACERS.map(({ id, headHeight }) => [id, headHeight] as const)
const TIMES = Array.from({ length: 301 }, (_, i) => i / 100)
/** How far the spring's foot is above the ground. */
const foot = ({ height, spring }: Moment): number => height + FOOT - spring

describe.each(HEADS)('the bounce off the head of %s', (_, head) => {
  const at = (since: number) => bounce(since, head)

  it('keeps the foot on the head from 0.78 to 0.92, and only then', () => {
    expect(ON_HEAD).toEqual([0.78, 0.92])
    for (const since of [0.78, 0.8, 0.85, 0.9, 0.919]) expect(foot(at(since))).toBeCloseTo(head, 2)
    for (const since of [0.6, 1.05]) expect(foot(at(since))).toBeGreaterThan(head + 0.1)
  })

  it('squeezes the spring in the middle, with the car above frills and sails', () => {
    expect(at(0.85).spring).toBeLessThan(at(0.78).spring - 0.3)
    for (const since of [0.78, 0.85, 0.92]) expect(at(since).height).toBeGreaterThanOrEqual(3.2)
  })

  it('hops higher the second time', () => {
    const top = (from: number, to: number) => Math.max(...TIMES.filter((t) => t >= from && t < to).map((t) => at(t).height))
    expect(top(0.92, 1.6)).toBeGreaterThan(top(0, 0.78) + 0.2)
  })

  it('never jumps from one place to another', () => {
    for (const since of TIMES) {
      expect(Math.abs(at(since + 0.01).height - at(since).height)).toBeLessThan(0.35)
      expect(Math.abs(foot(at(since + 0.01)) - foot(at(since)))).toBeLessThan(0.45)
    }
  })
})

it('jumps high enough to pass over another racer, for about half a second', () => {
  const high = TIMES.filter((since) => jump(since).height > 2.9)
  expect(high[high.length - 1] - high[0]).toBeGreaterThan(0.45)
})

describe.each([['the bounce', (since: number) => bounce(since, 2.5)], ['the jump over nobody', jump]])('%s', (_, at) => {
  it('never goes below the ground', () => {
    for (const since of TIMES) {
      expect(at(since).height).toBeGreaterThanOrEqual(0)
      expect(foot(at(since))).toBeGreaterThanOrEqual(-0.001)
    }
  })

  it('starts on the ground', () => {
    for (const since of [0, 0.32]) expect(at(since).height).toBeCloseTo(0, 5)
  })

  it('is over after three seconds', () => {
    for (const since of [3, 99]) for (const value of Object.values(at(since))) expect(value).toBeCloseTo(0)
  })
})
