import { expect, it } from 'vitest'
import { catchUp } from './catchUp'
import { steerWell } from './driving'
import { Field, type Entrant } from './field'
import { JUNGLE } from './track'

/** Cars that are equally good, at these distances from the start. Nobody uses a power. */
function lineUp(...distances: number[]): Entrant[] {
  const field = new Field(JUNGLE, distances.slice(1).map(() => 1))
  field.entrants.forEach((entrant, i) => {
    entrant.pace = 1
    Object.assign(entrant.car, { distance: distances[i], side: 0, speed: 20 })
    entrant.rival = { steer: ({ car }) => steerWell(car, JUNGLE) }
  })
  for (let i = 0; i < 180; i++) field.tick(0, 1 / 60)
  return field.entrants
}

it('gives the leader nothing, and others more the further behind they are', () => {
  expect(catchUp(0)).toBe(1)
  expect(catchUp(10)).toBeGreaterThan(1)
  expect(catchUp(50)).toBeGreaterThan(catchUp(10))
})

it('has a limit', () => expect(catchUp(1000)).toBe(catchUp(100)))

it('works for everyone in a race but the leader', () => {
  const [leader, second, last] = lineUp(200, 160, 100).map(({ car }) => car.speed)
  expect(second).toBeGreaterThan(leader)
  expect(last).toBeGreaterThan(second)
})
