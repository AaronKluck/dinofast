import { expect, it } from 'vitest'
import { bounce, jump } from './jump'
import { pose, REST } from './pose'

it.each([['jump', jump], ['bounce', (since: number) => bounce(since, 2.5)]])('never lets go of the car during the %s', (_, at) => {
  for (let since = 0; since < 3; since += 0.02) {
    const { crouch, leap } = at(since)
    const joints = pose(since, crouch, leap)
    const forearm = joints['left-elbow'].distanceTo(joints['left-hand'])
    expect(forearm).toBeCloseTo(REST['left-elbow'].distanceTo(REST['left-hand']), 1)
    expect(joints['left-hand'].distanceTo(REST['left-hand'])).toBe(0)
    expect(joints['left-sole'].distanceTo(REST['left-sole'])).toBe(0)
  }
})
