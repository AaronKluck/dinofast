import { describe, expect, it } from 'vitest'
import { AIR, height, pose, REST, springStretch } from './pose'

const moments = Array.from({ length: 101 }, (_, i) => i / 50)

describe('the pounce', () => {
  it('is high enough to pass over another racer, for about half a second', () => {
    const high = moments.filter((since) => height(since) > 2.9)
    expect(high[high.length - 1] - high[0]).toBeGreaterThan(0.45)
  })

  it('starts and ends on the ground', () => {
    for (const since of [0, AIR[0], 1.6, 99]) expect(height(since)).toBeCloseTo(0, 5)
  })

  it('never pushes the spring into the ground', () => {
    // At rest, its foot is 0.1 above the ground.
    for (const since of moments) expect(springStretch(since)).toBeLessThanOrEqual(height(since) + 0.1001)
  })

  it('never lets go of the car', () => {
    for (const since of moments) {
      const joints = pose(since, since)
      const forearm = joints['left-elbow'].distanceTo(joints['left-hand'])
      expect(forearm).toBeCloseTo(REST['left-elbow'].distanceTo(REST['left-hand']), 1)
      expect(joints['left-hand'].distanceTo(REST['left-hand'])).toBe(0)
      expect(joints['left-sole'].distanceTo(REST['left-sole'])).toBe(0)
    }
  })
})
