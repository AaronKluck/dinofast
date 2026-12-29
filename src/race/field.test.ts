import { describe, expect, it } from 'vitest'
import { dice } from '../world/random'
import { COURSES, type Course } from './courses'
import { paces } from './difficulty'
import { steerWell } from './driving'
import { Field, LAPS } from './field'
import { SPIN, type Power } from './power'
import { CHOMP, POWERS } from './powers'
import { passing } from './rival'
import { JUNGLE, type Track } from './track'

const DT = 1 / 60
type Player = (field: Field, time: number) => number

/** The place of a pretend player at the finish. */
function race(play: Player, losses = 0, seed = 1, power: Power = CHOMP, { track, hazard }: Pick<Course, 'track' | 'hazard'> = { track: JUNGLE }): number {
  const field = new Field(track, paces(losses), seed, powersFor(power, seed), hazard)
  for (let time = 0; !field.player.finished && time < 400; time += DT) field.tick(play(field, time), DT)
  return field.player.finished!
}

/** Steers well, goes around slower cars, water and lava, and uses the power when someone is in reach. */
const goodOn = (track: Track): Player => (field) => {
  if (field.tempting(field.player)) field.usePower(field.player)
  return steerWell(field.player.car, track, passing(field.player, field) ?? field.hazard?.safeLane(field.player.car))
}
const good = goodOn(JUNGLE)

/** Everyone in a race has another power, as in the game. The seed decides who stays at home. */
function powersFor(player: Power, seed: number): Power[] {
  const others = Object.values(POWERS).filter((power) => power !== player)
  others.splice(seed % others.length, 1)
  return [...others, player]
}

/** Follows the road, but reacts late and only corrects when well off the middle. */
const sloppy = (): Player => {
  const queue: number[] = []
  return (field) => {
    queue.push(Math.abs(field.player.car.side) > 2 ? -Math.sign(field.player.car.side) * 0.8 : 0)
    return queue.length > 25 ? queue.shift()! : 0
  }
}

const wild = (seed: number): Player => {
  const random = dice(seed)
  let steer = 0
  return (field, time) => {
    if (time % 0.4 < DT) steer = random() * 2 - 1
    if (random() < 0.05) field.usePower(field.player)
    return steer
  }
}

const places = (player: () => Player, losses = 0, power = CHOMP) => Array.from({ length: 10 }, (_, seed) => race(player(), losses, seed, power))
const average = (numbers: number[]) => numbers.reduce((a, b) => a + b) / numbers.length

describe('a fair race', () => {
  it('is usually won by driving well', () => expect(places(() => good).filter((p) => p === 1).length).toBeGreaterThanOrEqual(6))
  it('makes the player a bit faster than anyone else', () => {
    const { player, entrants } = new Field(JUNGLE, paces(0))
    expect(player.pace).toBeGreaterThan(1)
    expect(player.pace).toBe(Math.max(...entrants.map(({ pace }) => pace)))
  })
  it('is not won by doing nothing', () => expect(race(() => 0)).toBe(5))
  it('is not won by random tapping, even after many losses', () => {
    for (const seed of [1, 2, 3, 4]) expect(race(wild(seed), 9)).toBeGreaterThan(1)
  })
  it('is hard for a sloppy driver at first, and gets easier after losing', () => {
    expect(average(places(sloppy))).toBeGreaterThan(2)
    expect(average(places(sloppy, 4))).toBeLessThan(average(places(sloppy)) - 1)
  })
})

describe.each(COURSES.map((course) => [course.id, course] as const))('a race on the %s track', (_, course) => {
  const seeds = [0, 1, 2, 3, 4, 5]
  it('is usually won by driving well', () => {
    expect(seeds.filter((seed) => race(goodOn(course.track), 0, seed, CHOMP, course) === 1).length).toBeGreaterThanOrEqual(4)
  })
  // Catching up makes a lucky win possible, about once in a hundred races.
  it('is hardly ever won by random tapping', () => {
    expect(seeds.filter((seed) => race(wild(seed), 4, seed, CHOMP, course) === 1).length).toBeLessThanOrEqual(1)
  })
})

it('gives two cars that arrive at the same moment a place each', () => {
  const field = new Field(JUNGLE, paces(0))
  const [behind, , , ahead] = field.entrants
  behind.car.distance = LAPS * JUNGLE.length + 1
  ahead.car.distance = LAPS * JUNGLE.length + 2
  field.tick(0, DT)
  expect([ahead.finished, behind.finished]).toEqual([1, 2])
})

it('never lets cars drive through each other for long', () => {
  const field = new Field(JUNGLE, paces(0))
  let overlap = 0
  for (let t = 0; t < 60; t += DT) {
    field.tick(steerWell(field.player.car, JUNGLE), DT)
    const cars = field.entrants.filter((e) => e.sinceSpin > SPIN.lasts + 0.5).map((e) => e.car)
    const deep = cars.some((a, i) => cars.slice(i + 1).some((b) => Math.abs(a.distance - b.distance) < 3.4 && Math.abs(a.side - b.side) < 1.5))
    overlap = deep ? overlap + DT : 0
    expect(overlap).toBeLessThan(0.7)
  }
  expect(field.player.car.distance).toBeLessThan(LAPS * JUNGLE.length)
})
