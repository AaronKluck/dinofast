import { describe, expect, it } from 'vitest'
import { THROUGH } from './course/landmarks'
import { COURSES } from './courses'
import { steerWell } from './driving'
import { Field } from './field'
import { sinceSlap, SLAP, STANDS, type Giants } from './giants'
import { isDizzy } from './power'
import { CHOMP, POWERS } from './powers'
import { ROAD, WALL } from './track'

const DT = 1 / 60
const { track, hazard } = COURSES.find(({ id }) => id === 'meadow')!
const giants = hazard as Giants

/** The only car drives past a giant in a lane, and gets to it so many seconds after a slap. */
function drivePast(giant: (typeof giants.all)[number], lane: number, late: number, power = CHOMP) {
  const field = new Field(track, [], 1, [power], giants)
  const { player } = field
  Object.assign(player.car, { distance: giant.distance - 23, side: lane, speed: 23 })
  field.time = giant.first + late - 1 + SLAP.every
  let hits = 0
  while (player.car.distance < giant.distance + 20) {
    const before = isDizzy(player)
    field.tick(steerWell(player.car, track, lane), DT)
    if (isDizzy(player) && !before) hits++
  }
  return hits
}
const LATE = Array.from({ length: 14 }, (_, i) => i * 0.3)

it('has giants away from its arches, its sharp bends and the start', () => {
  expect(giants.all).toHaveLength(2)
  for (const { distance } of giants.all) {
    for (let d = -25; d < 10; d++) expect(Math.abs(track.at(distance + d).bend)).toBeLessThan(0.03)
    for (const [part] of THROUGH.meadow) expect(Math.abs(track.between(part * track.length, distance))).toBeGreaterThan(60)
    expect(distance).toBeGreaterThan(80)
  }
})

it('has room for them beside the road', () => {
  for (const { distance, right } of giants.all) {
    for (let out = STANDS.from; out < STANDS.to; out += 2) {
      const { x, z } = track.beside(distance, right * out)
      expect(track.distanceTo(x, z)).toBeGreaterThan(WALL + STANDS.wide - 1)
      expect(giants.room(x, z)).toBeLessThan(0)
    }
    const across = track.beside(distance, right * -12)
    expect(giants.room(across.x, across.z)).toBeGreaterThan(5)
  }
})

describe.each(giants.all)('the giant at $distance', (giant) => {
  const lane = (side: number) => side * giant.right

  it('hits whoever is under its tail when that lands, once', () => {
    for (const side of [0, 2.5, 5]) expect(drivePast(giant, lane(side), 0.1)).toBe(1)
  })

  it('can be passed on its side of the road when the tail is up', () => expect(drivePast(giant, lane(3), 2.2)).toBe(0))

  it('leaves most cars alone, even if they never look out', () => {
    const hits = LATE.filter((late) => drivePast(giant, lane(3), late) > 0).length
    expect(hits).toBeGreaterThanOrEqual(3)
    expect(hits).toBeLessThanOrEqual(6)
  })

  it('never reaches the lane where careful drivers go, which is well on the road', () => {
    const safe = giants.safeLane({ distance: giant.distance - 20 })!
    expect(Math.abs(safe)).toBeLessThan(ROAD - 1.5)
    for (const late of LATE) for (const off of [-1.2, 0, 1.2]) expect(drivePast(giant, safe + off, late)).toBe(0)
  })

  it('cannot reach someone who flies', () => {
    const field = new Field(track, [], 1, [POWERS.pteranodon], giants)
    Object.assign(field.player.car, { distance: giant.distance, side: lane(3), speed: 0 })
    field.player.sincePower = 1
    field.time = giant.first
    field.tick(0, DT)
    expect(isDizzy(field.player)).toBe(false)
  })
})

it('starts to count again with every slap', () => {
  const [giant] = giants.all
  expect(sinceSlap(giant, giant.first)).toBe(0)
  expect(sinceSlap(giant, 0)).toBeCloseTo(SLAP.every - giant.first)
  expect(sinceSlap(giant, giant.first + SLAP.every * 2 + 0.5)).toBeCloseTo(0.5)
})

it('shakes the ground just after a slap, and only near it', () => {
  const [giant] = giants.all
  const most = (away: number, since: number) => Math.max(...[0, 1, 2, 3].map((i) => Math.abs(giants.jolt({ distance: giant.distance + away }, giant.first + since + i * 0.02))))
  expect(most(10, 0)).toBeGreaterThan(0.3)
  expect(most(10, 1.5)).toBeLessThan(0.01)
  expect(most(80, 0)).toBe(0)
})
