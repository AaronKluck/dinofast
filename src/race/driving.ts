import { ROAD, WALL, type Track } from './track'

/** Units are about 1.2 meters for the size of the cars, and seconds. */
export const RULES = {
  topSpeed: 23,
  /** How quickly a car gets up to speed. */
  pickup: 0.75,
  /** On the grass, cars slow down to this part of their top speed. */
  grass: 0.5,
  /** How fast full steering turns the car, and how fast it straightens up by itself. */
  turn: 1.25,
  straighten: 2.2,
  /** How much of a bend the car takes without steering. The rest is up to the driver. */
  help: 0.5,
  /** What is left of the speed after running into the bushes. */
  bump: 0.55,
  /** Half the width of a car. */
  carSide: 1.2,
}

export interface Car {
  /** Along the middle of the road, from the start. It keeps growing with every lap. */
  distance: number
  /** How far right of the middle. */
  side: number
  /** Which way it points, compared with the road. Left is positive. */
  heading: number
  speed: number
  /** Seconds since it last ran into the bushes. */
  sinceBump: number
}

export const newCar = (distance = 0, side = 0): Car => ({ distance, side, heading: 0, speed: 0, sinceBump: 99 })

/** Moves a car by a short time. `steer` goes from -1 (left) to 1 (right). The gas is always on, and `pace` is the part of the top speed it aims for. Grass does not slow down a car that `flies`. */
export function drive(car: Car, steer: number, track: Track, dt: number, pace = 1, flies = false): void {
  const { bend } = track.at(car.distance)
  const top = RULES.topSpeed * pace * (Math.abs(car.side) > ROAD && !flies ? RULES.grass : 1)
  // Slowing down on grass is quicker than speeding up.
  car.speed += (top - car.speed) * Math.min(1, dt * RULES.pickup * (car.speed > top ? 3 : 1))
  const along = (car.speed * Math.cos(car.heading)) / (1 + car.side * bend)
  car.heading -= (steer * RULES.turn * grip(car) + along * bend * (1 - RULES.help) + car.heading * RULES.straighten) * dt
  car.distance += along * dt
  car.side -= car.speed * Math.sin(car.heading) * dt
  car.sinceBump += dt
  keepIn(car)
}

/** A car that hardly moves cannot turn. */
const grip = (car: Car): number => Math.min(1, car.speed / 6)

/** The bushes push the car back towards the road, and cost it speed. */
function keepIn(car: Car): void {
  const limit = WALL - RULES.carSide
  if (Math.abs(car.side) < limit) return
  const right = Math.sign(car.side)
  car.side = limit * right
  if (car.sinceBump > 0.5) {
    car.speed *= RULES.bump
    car.sinceBump = 0
  }
  car.heading = Math.max(car.heading * right, 0.22) * right
}

/** Steering that follows the road well: for opponents, and for cruising after the finish. `lane` is where to be across the road. */
export function steerWell(car: Car, track: Track, lane = 0): number {
  const ahead = track.at(car.distance + 6).bend
  const need = -(ahead * car.speed * (1 - RULES.help)) / RULES.turn
  return Math.max(-1, Math.min(1, need + (lane - car.side) * 0.22 + car.heading * 1.2))
}
