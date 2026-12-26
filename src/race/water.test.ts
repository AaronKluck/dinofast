import { describe, expect, it } from 'vitest'
import { THROUGH } from './course/landmarks'
import { COURSES } from './courses'
import { steerWell } from './driving'
import { Field } from './field'
import { isSkidding, type Power } from './power'
import { CHOMP, GLIDE } from './powers'
import { SPLASH } from './splash'
import { HALF } from './stream'
import { ROAD, WALL } from './track'
import type { Water } from './water'

const DT = 1 / 60
const { track, hazard } = COURSES.find(({ id }) => id === 'river')!
const water = hazard as Water

/** The only car drives in a lane, from `back` units before a place to a bit after it. Returns how it went. */
function drivePast(distance: number, lane: number, power: Power = CHOMP, back = 14) {
  const field = new Field(track, [], 1, [power], water)
  const { player } = field
  Object.assign(player.car, { distance: distance - back, side: lane, speed: 23 })
  const seen = { slowest: 99, deepest: 0, skidded: false, player }
  while (player.car.distance < distance + 9) {
    field.tick(steerWell(player.car, track, lane), DT)
    seen.slowest = Math.min(seen.slowest, player.car.speed)
    seen.deepest = Math.max(seen.deepest, player.depth)
    seen.skidded ||= isSkidding(player)
  }
  return seen
}

describe('the river', () => {
  it('crosses the road where it is almost straight, away from arches and the start', () => {
    expect(water.fords.map(({ distance }) => Math.round(distance))).toHaveLength(3)
    for (const { distance } of water.fords) {
      expect(Math.abs(track.at(distance).bend)).toBeLessThan(0.03)
      for (const [part] of THROUGH.river) expect(Math.abs(part * track.length - distance)).toBeGreaterThan(25)
      expect(distance).toBeGreaterThan(80)
    }
  })

  it('stays away from the rest of the road', () => {
    for (let d = 0; d < track.length; d++) {
      const { x, z } = track.at(d)
      if (!water.stream.crosses(d, 16)) expect(water.stream.away(x, z)).toBeGreaterThan(WALL + HALF)
    }
  })

  it('slows down cars that drive through it, but not on the bridges', () => {
    for (const { distance, bridge } of water.fords) {
      const [wet, dry] = [drivePast(distance, -bridge), drivePast(distance, bridge)]
      expect(wet.deepest).toBe(1)
      expect(wet.slowest).toBeLessThan(20.5)
      expect(dry.deepest).toBe(0)
      expect(dry.slowest).toBeGreaterThan(21.5)
    }
  })

  it('does not slow down a boat, or someone who flies over it', () => {
    const { distance, bridge } = water.fords[0]
    expect(drivePast(distance, -bridge, SPLASH).slowest).toBeGreaterThan(21.5)
    const field = new Field(track, [], 1, [GLIDE], water)
    Object.assign(field.player.car, { distance: distance - 30, side: -bridge, speed: 23 })
    field.usePower(field.player)
    for (let t = 0; t < 1.6; t += DT) {
      field.tick(steerWell(field.player.car, track, -bridge), DT)
      expect(field.player.depth).toBe(0)
    }
    expect(field.player.car.distance).toBeGreaterThan(distance)
  })
})

describe('puddles', () => {
  it('leave room to drive past', () => {
    for (const { distance, side } of water.puddles) {
      expect(Math.abs(side)).toBeLessThan(ROAD - 2)
      expect(drivePast(distance, water.safeLane({ distance: distance - 14, side })!).skidded).toBe(false)
    }
  })

  it('make cars skid, but not a boat', () => {
    const { distance, side } = water.puddles[0]
    expect(drivePast(distance, side).skidded).toBe(true)
    expect(drivePast(distance, side, SPLASH).skidded).toBe(false)
  })

  it('are not at the fords', () => {
    for (const { distance } of water.puddles) expect(water.stream.crosses(distance, 20)).toBe(false)
  })
})

it('shows a careful driver the way over every bridge', () => {
  for (const { distance, bridge } of water.fords) expect(water.safeLane({ distance: distance - 20, side: 0 })).toBe(bridge)
})
