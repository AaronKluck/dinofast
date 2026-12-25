import { describe, expect, it } from 'vitest'
import { dice } from '../world/random'
import { drive, newCar, steerWell, type Car } from './driving'
import { JUNGLE, turnBetween, WALL } from './track'

const DT = 1 / 60

/** Seconds that a pretend driver takes for one lap, and how often it ends up in the bushes. */
function lap(steer: (car: Car, time: number) => number): { seconds: number; bumps: number } {
  const car = newCar()
  let [time, bumps] = [0, 0]
  while (car.distance < JUNGLE.length && time < 300) {
    drive(car, steer(car, time), JUNGLE, DT)
    if (car.sinceBump === 0) bumps++
    expect(Math.abs(car.side)).toBeLessThan(WALL)
    time += DT
  }
  return { seconds: time, bumps }
}

const good = lap((car) => steerWell(car, JUNGLE))
const idle = lap(() => 0)

describe('track', () => {
  it('is a loop that joins up smoothly', () => {
    const [start, end] = [JUNGLE.at(0), JUNGLE.at(JUNGLE.length - 0.01)]
    expect(Math.hypot(start.x - end.x, start.z - end.z)).toBeLessThan(0.1)
    expect(Math.abs(turnBetween(start.angle, end.angle))).toBeLessThan(0.05)
  })

  it('never bends too sharply, or comes too close to another part of itself', () => {
    for (let d = 0; d < JUNGLE.length; d++) {
      expect(Math.abs(JUNGLE.at(d).bend)).toBeLessThan(0.085)
      for (const side of [-WALL, WALL]) {
        const { x, z } = JUNGLE.beside(d, side)
        expect(JUNGLE.distanceTo(x, z)).toBeGreaterThan(WALL - 0.5)
      }
    }
  })
})

describe('driving', () => {
  it('lets a good driver finish a lap in about half a minute, without touching the bushes', () => {
    expect(good.bumps).toBe(0)
    expect(good.seconds).toBeGreaterThan(20)
    expect(good.seconds).toBeLessThan(40)
  })

  it('gets everyone around, but makes doing nothing clearly slower', () => {
    expect(idle.seconds).toBeLessThan(good.seconds * 3)
    expect(idle.seconds).toBeGreaterThan(good.seconds * 1.2)
  })

  it('makes random steering clearly slower', () => {
    const random = dice(3)
    let steer = 0
    const { seconds } = lap((_, time) => (steer = time % 0.4 < DT ? random() * 2 - 1 : steer))
    expect(seconds).toBeGreaterThan(good.seconds * 1.15)
  })

  it('turns right when steered right', () => {
    const car = newCar()
    for (let i = 0; i < 90; i++) drive(car, 0.5, JUNGLE, DT)
    expect(car.side).toBeGreaterThan(1)
  })
})
