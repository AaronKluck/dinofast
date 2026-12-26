import { describe, expect, it } from 'vitest'
import { THROUGH } from './course/landmarks'
import { COURSES } from './courses'
import { steerWell } from './driving'
import { Field } from './field'
import { lift, RAMP } from './jump'
import type { Lava } from './lava'
import { isJumping, JUMP } from './power'
import { CHOMP } from './powers'
import { HALF } from './stream'
import { ROAD, WALL } from './track'

const DT = 1 / 60
const { track, hazard } = COURSES.find(({ id }) => id === 'volcano')!
const lava = hazard as Lava

/** The only car drives in a lane, from before a ramp to well after the lava. Returns how it went. */
function drivePast(lip: number, lane: number, speed = 23) {
  const field = new Field(track, [], 1, [CHOMP], lava)
  const { player } = field
  Object.assign(player.car, { distance: lip - 12, side: lane, speed })
  const seen = { highest: 0, burned: false, seconds: 0, bounces: 0 }
  let before = 0
  while (player.car.distance < lip + 32) {
    field.tick(steerWell(player.car, track, lane), DT)
    const { height } = lift(player)
    seen.bounces = Math.max(seen.bounces, Math.abs(height - before))
    before = height
    seen.highest = Math.max(seen.highest, height)
    seen.burned ||= player.sinceBurn < 1
    seen.seconds += DT
  }
  return seen
}

/** The lane that is furthest from the ramp. */
const besideRamp = (side: number) => -Math.sign(side) * 3.8

it('crosses the road twice, away from its arches, its sharp bends and the start', () => {
  expect(lava.ramps).toHaveLength(2)
  for (const { lip, side } of lava.ramps) {
    for (let d = -6; d < 24; d++) expect(Math.abs(track.at(lip + d).bend)).toBeLessThan(0.045)
    for (const [part] of THROUGH.volcano) expect(Math.abs(track.between(part * track.length, lip))).toBeGreaterThan(35)
    expect(lip).toBeGreaterThan(80)
    expect(Math.abs(side) + RAMP.half).toBeLessThan(ROAD)
  }
})

it('stays away from the rest of the road', () => {
  for (let d = 0; d < track.length; d++) {
    const { x, z } = track.at(d)
    if (!lava.stream.crosses(d, 16)) expect(lava.stream.away(x, z)).toBeGreaterThan(WALL + HALF)
  }
})

describe.each(lava.ramps)('the ramp at $lip', ({ lip, side }) => {
  it('throws cars over the lava, wherever they are on it', () => {
    for (const lane of [side - 1.8, side, side + 1.8]) {
      const { highest, burned } = drivePast(lip, lane)
      expect(highest).toBeGreaterThan(2)
      expect(burned).toBe(false)
    }
  })

  it('is quicker than driving through the lava', () => {
    const [over, through] = [drivePast(lip, side), drivePast(lip, besideRamp(side))]
    expect(through.burned).toBe(true)
    expect(through.highest).toBe(0)
    expect(through.seconds).toBeGreaterThan(over.seconds + 0.3)
  })

  it('never makes a car jump up or down all at once', () => expect(drivePast(lip, side).bounces).toBeLessThan(0.3))

  it('is where careful drivers go', () => expect(lava.safeLane({ distance: lip - 20 })).toBe(side))
})

it('lets a car jump over others, who cannot reach it', () => {
  const [{ lip, side }] = lava.ramps
  const field = new Field(track, [0.3], 1, [CHOMP, CHOMP], lava)
  const [slow, player] = field.entrants
  Object.assign(slow.car, { distance: lip + 9, side, speed: 0 })
  slow.rival = { steer: () => 0 }
  Object.assign(player.car, { distance: lip - 3, side, speed: 23 })
  player.sinceJump = 99
  let passed = false
  for (let t = 0; t < JUMP.lasts; t += DT) {
    field.tick(steerWell(player.car, track, side), DT)
    if (Math.abs(player.car.distance - slow.car.distance) < 2) {
      passed = true
      expect(isJumping(player)).toBe(true)
      expect(player.car.speed).toBeGreaterThan(21)
    }
  }
  expect(passed).toBe(true)
})
