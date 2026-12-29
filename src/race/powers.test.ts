import { describe, expect, it } from 'vitest'
import { steerWell } from './driving'
import { Field, type Entrant } from './field'
import { isDizzy, SPIN, topPace, type Power } from './power'
import { RACERS } from '../racers'
import { ON_HEAD, POUNCE } from './pounce'
import { LANDS } from '../racers/spinosaurus/water'
import { ON_HEAD as SPRING_ON_HEAD } from '../racers/velociraptor/jump'
import { CHARGE, CHOMP, GLIDE } from './powers'
import { PUDDLE, SPLASH } from './splash'
import { TAIL } from './tail'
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
    expect(charge.player.car.distance).toBeGreaterThan(chomp.player.car.distance + 1)
  })
})

describe('the tail', () => {
  /** A Stegosaurus in front of the player, who catches up with it. */
  function approach(power: Power, side = 0, press = false) {
    const { field, player, rivals: [stego] } = use(power, [9, side])
    Object.assign(stego, { power: TAIL, pace: 0.6 })
    stego.car.speed = 13
    if (!press) player.sincePower = 99
    return { field, player, stego }
  }

  it('whacks whoever comes close from behind, without a button', () => {
    const { field, player, stego } = approach(CHOMP)
    run(field, 2)
    expect(wasHit(player)).toBe(true)
    expect(wasHit(stego)).toBe(false)
    expect(Math.abs(stego.towards)).toBeLessThan(0.7)
  })

  it('swings to the side that someone is on', () => {
    for (const side of [-3, 3]) {
      const { field, player, stego } = approach(CHOMP, side)
      run(field, 2)
      expect(wasHit(player)).toBe(true)
      expect(Math.sign(stego.towards)).toBe(-Math.sign(side))
    }
  })

  it('cancels out with a chomp or a charge, so nobody spins', () => {
    for (const power of [CHOMP, CHARGE]) {
      const { field, player, stego } = approach(power, 0, true)
      run(field, 1.4)
      expect(stego.sincePower).toBeLessThan(1.4)
      expect([wasHit(player), wasHit(stego)]).toEqual([false, false])
    }
  })

  it('does not help while it recharges', () => {
    const { field, player, stego } = approach(CHOMP, 0, true)
    stego.sincePower = 2
    run(field, 0.7)
    expect([wasHit(player), wasHit(stego)]).toEqual([false, true])
  })

  it('turns away another tail from beside it, so nobody spins', () => {
    for (const side of [-3.3, 3.3]) {
      const { field, player, stego } = approach(TAIL, side)
      run(field, 2)
      expect(stego.sincePower).toBeLessThan(2)
      expect(player.sincePower).toBeLessThan(2)
      expect([wasHit(player), wasHit(stego)]).toEqual([false, false])
    }
  })

  it('does not turn away another tail from behind it, or while it recharges', () => {
    for (const [side, sincePower] of [[0, 99], [3.3, 2]]) {
      const { field, player } = approach(TAIL, side)
      player.sincePower = sincePower
      run(field, 2)
      expect(wasHit(player)).toBe(true)
    }
  })

  it('makes the player race off for three seconds, but not a rival', () => {
    const { field, player, rivals: [other] } = use(TAIL, [-60, 0])
    other.power = TAIL
    for (const entrant of [player, other]) Object.assign(entrant, { sincePower: 0, spent: true })
    const paceAt = (sincePower: number) => [player, other].map((e) => topPace({ ...e, sincePower }) / e.pace)
    expect(paceAt(0.1)).toEqual([1, 1])
    for (const time of [0.3, 3.2]) expect(paceAt(time)).toEqual([TAIL.boost, 1])
    expect(paceAt(3.4)).toEqual([1, 1])
    run(field, 2)
    expect(player.car.speed).toBeGreaterThan(28)
  })

  it('leaves alone cars that it overtakes', () => {
    const { field, rivals: [slow], player } = use(TAIL, [6, 3])
    slow.pace = 0.5
    slow.car.speed = 11
    run(field, 2)
    expect(slow.car.distance).toBeLessThan(player.car.distance)
    expect(wasHit(slow)).toBe(false)
  })
})

describe('the glide', () => {
  it('passes over cars in the way without touching them', () => {
    const { field, rivals: [slow], player } = use(GLIDE, [14, 0])
    Object.assign(slow, { pace: 0.5, power: { ...CHOMP, recharge: 99 } })
    slow.car.speed = 11
    let sideways = 0
    for (let t = 0; t < 3; t += DT) {
      field.tick(steerWell(field.player.car, JUNGLE), DT)
      sideways = Math.max(sideways, Math.abs(player.car.side))
    }
    expect(player.car.distance).toBeGreaterThan(slow.car.distance + 5)
    expect(sideways).toBeLessThan(1)
    expect([wasHit(player), wasHit(slow)]).toEqual([false, false])
  })

  it('is safe from every other power, from the start until after landing', () => {
    for (const power of [CHOMP, CHARGE, TAIL]) {
      const { field, rivals: [rival], player } = use(GLIDE, [power === TAIL ? 6 : -6, 0])
      rival.power = power
      field.usePower(rival)
      run(field, 4.4)
      expect(wasHit(player)).toBe(false)
    }
  })

  it('does not slow down over grass', () => {
    const { field, player } = use(GLIDE)
    run(field, 1)
    player.car.side = 6.8
    const { speed } = player.car
    field.tick(0, DT)
    expect(player.car.speed).toBeGreaterThanOrEqual(speed)
  })

  it('is above the others exactly while the animation is', () => {
    const racer = RACERS.find(({ id }) => id === 'pteranodon')!.build(false)
    for (const since of [GLIDE.aloft![0], 2, GLIDE.aloft![1]]) expect(racer.height!(since)).toBeGreaterThan(1)
    expect(racer.height!(GLIDE.aloft![0] - 0.4)).toBeLessThan(0.5)
    expect(racer.height!(GLIDE.aloft![1] + 0.4)).toBeLessThan(0.5)
  })
})

describe('the pounce', () => {
  it('bounces off the head of the racer ahead and lands in front, without hurting anyone', () => {
    for (const [gap, side] of [[1.5, 0], [6, 3], [9, -4], [9, 4]] as Place[]) {
      const { field, rivals: [prey], player } = use(POUNCE, [gap, side])
      run(field, 0.78)
      for (let t = 0.78; t < 0.9; t += DT) {
        expect(Math.abs(player.car.distance - prey.car.distance - 0.88)).toBeLessThan(0.35)
        expect(Math.abs(player.car.side - prey.car.side)).toBeLessThan(0.35)
        field.tick(0, DT)
      }
      expect(prey.sinceBonk).toBeLessThan(0.2)
      run(field, 0.75)
      expect(player.car.distance - prey.car.distance).toBeGreaterThan(6.5)
      expect(player.car.distance - prey.car.distance).toBeLessThan(10)
      expect([wasHit(player), wasHit(prey)]).toEqual([false, false])
    }
  })

  it('is on the head when the spring is', () => expect(ON_HEAD).toEqual(SPRING_ON_HEAD))

  it('does nothing without prey, and stays ready', () => {
    for (const place of [[-6, 0], [18, 0]] as Place[]) {
      const { field, player } = use(POUNCE, place)
      expect(player.sincePower).toBe(99)
      expect(field.canUse(player)).toBe(false)
    }
  })

  it('leaps over a Stegosaurus without being whacked', () => {
    const { field, rivals: [stego], player } = use(POUNCE, [8, 0])
    stego.power = TAIL
    run(field, 1.6)
    expect(player.car.distance).toBeGreaterThan(stego.car.distance)
    expect(wasHit(player)).toBe(false)
  })

  it('has a bigger boost than the chomp and the charge', () => {
    expect(POUNCE.boost).toBeGreaterThan(Math.max(CHOMP.boost, CHARGE.boost))
  })
})

describe('the splash', () => {
  it('makes someone behind skid, but not spin', () => {
    const { field, rivals: [other] } = use(SPLASH, [-9, 0])
    run(field, 0.9)
    expect(other.sinceSkid).toBeGreaterThan(10)
    const before = other.car.speed
    run(field, 0.8)
    expect(other.sinceSkid).toBeLessThan(0.8)
    expect(other.car.speed).toBeLessThan(before * 0.95)
    expect(wasHit(other)).toBe(false)
    run(field, 2.5)
    expect(other.car.speed).toBeGreaterThan(before * 0.95)
  })

  it('leaves room to drive around, and dries up', () => {
    const { field, rivals: [aside, late], player } = use(SPLASH, [-9, 4], [-200, 0])
    run(field, 9.5)
    expect(late.car.distance).toBeGreaterThan(player.puddle!.distance)
    expect([aside, late].map((e) => e.sinceSkid > 10)).toEqual([true, true])
  })

  it('does not touch someone in the air', () => {
    const { field, rivals: [flyer] } = use(SPLASH, [-9, 0])
    Object.assign(flyer, { power: GLIDE, sincePower: 0.5 })
    run(field, 2)
    expect(flyer.sinceSkid).toBeGreaterThan(10)
  })

  it('lands where the water does', () => expect(PUDDLE).toMatchObject(LANDS))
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
