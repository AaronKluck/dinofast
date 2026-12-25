import { describe, expect, it } from 'vitest'
import { steerWell } from './driving'
import { Field, type Entrant } from './field'
import { CHARGE, CHOMP, isDizzy, SPIN, type Power } from './powers'
import { JUNGLE } from './track'

const DT = 1 / 60
type Place = [ahead: number, side: number]

/** The player uses a power at full speed, with rivals at these places. */
function use(power: Power, ...places: Place[]) {
  const field = new Field(JUNGLE, places.map(() => 0.9), 1, [...places.map(() => CHOMP), power])
  const rivals = field.entrants.slice(0, -1)
  // They stay in their lanes, or a hit could be luck.
  rivals.forEach((rival) => (rival.rival = { steer: ({ car }) => steerWell(car, JUNGLE, places[rivals.indexOf(rival)][1]) }))
  rivals.forEach(({ car }, i) => Object.assign(car, { distance: 30 + places[i][0], side: places[i][1], speed: 20 }))
  Object.assign(field.player.car, { distance: 30, side: 0, speed: 20 })
  field.usePower(field.player)
  return { field, rivals, player: field.player }
}

function run(field: Field, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) field.tick(steerWell(field.player.car, JUNGLE), DT)
}

const wasHit = (entrant: Entrant) => entrant.sinceSpin < 10

describe('the chomp', () => {
  it('spins out a car just ahead, which soon drives on', () => {
    const { field, rivals } = use(CHOMP, [6, 0])
    run(field, 0.7)
    expect(isDizzy(rivals[0])).toBe(true)
    expect(rivals[0].car.speed).toBeLessThan(12)
    run(field, 4)
    expect(rivals[0].car.speed).toBeGreaterThan(17)
  })

  it('homes in on a car to the left or right', () => {
    for (const side of [-4, 4]) {
      const { field, rivals, player } = use(CHOMP, [6, side])
      run(field, 0.7)
      expect(wasHit(rivals[0])).toBe(true)
      expect(Math.sign(player.car.side)).toBe(Math.sign(side))
    }
  })

  it('catches only one car at a time', () => {
    const { field, rivals } = use(CHOMP, [5, -1.5], [5.5, 1.5])
    run(field, 1)
    expect(rivals.filter(wasHit)).toHaveLength(1)
  })

  it('misses cars that are far away, far to the side or behind', () => {
    for (const place of [[20, 0], [6, 6.5], [-6, 0]] as Place[]) {
      const { field, rivals } = use(CHOMP, place)
      run(field, 1)
      expect(wasHit(rivals[0])).toBe(false)
    }
  })
})

describe('the charge', () => {
  it('spins out everyone in the way', () => {
    const { field, rivals } = use(CHARGE, [7, 0.5], [11, -0.5])
    run(field, 2.1)
    expect(rivals.every(wasHit)).toBe(true)
  })

  it('does not home in, so it misses what the chomp would catch', () => {
    const { field, rivals } = use(CHARGE, [6, 4.5])
    run(field, 2.1)
    expect(wasHit(rivals[0])).toBe(false)
  })

  it('gets further than the chomp', () => {
    const [chomp, charge] = [use(CHOMP), use(CHARGE)]
    for (const { field } of [chomp, charge]) run(field, 3)
    expect(charge.player.car.distance).toBeGreaterThan(chomp.player.car.distance + 5)
  })
})

describe('any power', () => {
  it('needs time to recharge', () => {
    for (const power of [CHOMP, CHARGE]) {
      const { field, player } = use(power)
      run(field, power.recharge - 0.1)
      field.usePower(player)
      expect(player.sincePower).toBeGreaterThan(1)
      run(field, 0.2)
      field.usePower(player)
      expect(player.sincePower).toBe(0)
    }
  })

  it('stops when its owner is hit', () => {
    const { field, rivals, player } = use(CHARGE, [9, 0])
    player.sinceSpin = 0
    run(field, SPIN.lasts)
    expect(wasHit(rivals[0])).toBe(false)
  })
})
