import { describe, expect, it } from 'vitest'
import { RACERS } from '../../racers'
import { COURSES } from '../courses'
import { paces } from '../difficulty'
import { steerWell } from '../driving'
import { Field } from '../field'
import { begin } from '../power'
import { CHOMP, POWERS } from '../powers'
import { passing } from '../rival'
import { Ears, type Moment } from './ears'
import { soundOf } from './sounds'
import { placeOf } from './soundtrack'

const DT = 1 / 60
const volcano = COURSES.find(({ id }) => id === 'volcano')!
const { track, hazard } = volcano
const river = COURSES.find(({ id }) => id === 'river')!

/** Everything the player's car does that can be heard, while it drives in a lane from one place to another. */
function drive(from: number, to: number, lane: number, course = volcano): Moment[] {
  const field = new Field(course.track, [], 1, [CHOMP], course.hazard)
  const { car } = field.player
  Object.assign(car, { distance: from, side: lane, speed: 22 })
  const ears = new Ears()
  const heard = [...ears.listen(field)]
  while (car.distance < to) {
    field.tick(steerWell(car, course.track, lane), DT)
    heard.push(...ears.listen(field))
  }
  return heard.map(({ moment }) => moment)
}

describe('ears', () => {
  it('hear nothing when nothing happens', () => expect(drive(40, 90, 0)).toEqual([]))
  it('hear a jump and its landing, once', () => expect(drive(110, 165, -1.9)).toEqual(['jump', 'land']))
  it('hear lava', () => expect(drive(110, 165, 3.8)).toEqual(['burn']))
  it('hear a river, but not on a bridge', () => {
    expect(drive(235, 270, 2.6, river)).toEqual(['splash'])
    expect(drive(235, 270, -2.6, river)).toEqual([])
  })

  it('hear a power, and when it is ready again', () => {
    const field = new Field(track, [], 1, [CHOMP])
    const ears = new Ears()
    ears.listen(field)
    begin(field.player)
    const heard = ears.listen(field)
    for (let t = 0; t < CHOMP.recharge + 1; t += DT) {
      field.tick(steerWell(field.player.car, track), DT)
      heard.push(...ears.listen(field))
    }
    expect(heard.map(({ moment }) => moment)).toEqual(['power', 'ready'])
  })

  it('hear the power of a dino that was just picked', () => {
    const field = new Field(track, [], 1, [CHOMP])
    begin(field.player)
    expect(new Ears().listen(field).map(({ moment }) => moment)).toEqual(['power'])
  })
})

it('is not too busy in a race', () => {
  const field = new Field(track, paces(0), 3, [...RACERS.slice(1, 5).map(({ id }) => POWERS[id]), CHOMP], hazard)
  const ears = new Ears()
  let [count, time] = [0, 0]
  for (; time < 60; time += DT) {
    if (field.tempting(field.player)) field.usePower(field.player)
    field.tick(steerWell(field.player.car, track, passing(field.player, field)), DT)
    count += ears.listen(field).filter(({ entrant }) => placeOf(entrant, field).loud > 0.2).length
  }
  expect(count / time).toBeGreaterThan(0.2)
  expect(count / time).toBeLessThan(2.5)
})

it('has a sound for the power of every racer', () => {
  for (const { id } of RACERS) expect(soundOf('power', id).length).toBeGreaterThan(0)
})

it('is quieter for cars that are far away, and knows the side', () => {
  const field = new Field(track, [1, 1, 1], 1)
  const [near, far, gone] = field.entrants
  Object.assign(field.player.car, { distance: 5, side: 0 })
  Object.assign(near.car, { distance: 9, side: -3 })
  Object.assign(far.car, { distance: 35, side: 3 })
  Object.assign(gone.car, { distance: 105, side: 0 })
  expect(placeOf(near, field).loud).toBeGreaterThan(placeOf(far, field).loud)
  expect(placeOf(near, field).aside).toBeLessThan(0)
  expect(placeOf(far, field).aside).toBeGreaterThan(0)
  expect(placeOf(gone, field).loud).toBe(0)
  // Right beside the player, but a lap behind.
  gone.car.distance = 5 - track.length
  expect(placeOf(gone, field).loud).toBeCloseTo(1, 1)
})
