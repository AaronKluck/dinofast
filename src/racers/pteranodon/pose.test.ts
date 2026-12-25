import { describe, expect, it } from 'vitest'
import { flight, height, pose, REST } from './pose'

describe('the glide', () => {
  it('goes higher than the other racers are tall, for about two seconds', () => {
    for (const since of [1.2, 2, 3.1]) expect(height(since)).toBeGreaterThanOrEqual(3)
  })

  it('starts and ends on the ground', () => {
    for (const since of [0, 0.4, 4.1, 99]) expect(height(since)).toBeCloseTo(0, 5)
  })

  it('never lets go of the perch', () => {
    for (let since = 0; since < 5; since += 0.1) {
      const joints = pose(since, flight(since))
      expect(joints['left-sole'].distanceTo(REST['left-sole'])).toBeCloseTo(0, 5)
      expect(joints['left-knee'].distanceTo(joints['left-ankle'])).toBeCloseTo(REST['left-knee'].distanceTo(REST['left-ankle']), 1)
      expect(joints['left-hip'].distanceTo(joints['left-knee'])).toBeCloseTo(REST['left-hip'].distanceTo(REST['left-knee']), 1)
    }
  })

  it('spreads its wings wide, the same on both sides', () => {
    const joints = pose(2, flight(2))
    expect(joints['right-arm5'].z).toBeGreaterThan(2)
    expect(joints['left-arm5'].z).toBeCloseTo(-joints['right-arm5'].z, 5)
  })
})
