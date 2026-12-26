import { dice } from '../world/random'
import { steerWell } from './driving'
import type { Entrant, Field } from './field'
import { ROAD, type Track } from './track'

/** A driver that is not the player. */
export interface Rival {
  steer(self: Entrant, field: Field, track: Track, dt: number): number
}

/** How often a rival looks out for water and lava. */
const CAREFUL = 0.6

/** Rivals drift between lanes, go around cars in front of them and often around water and lava, and use their power now and then. */
export function planRival(seed: number): Rival {
  const random = dice(seed + 11)
  const own = { lane: 0, careful: true, untilLane: 0, untilPower: 6 + random() * 8 }
  return {
    steer(self, field, track, dt) {
      own.untilLane -= dt
      own.untilPower -= dt
      if (own.untilLane < 0) {
        own.lane = (random() * 2 - 1) * (ROAD - 2)
        own.careful = random() < CAREFUL
        own.untilLane = 2 + random() * 3
      }
      if (own.untilPower < 0 && field.tempting(self)) {
        field.usePower(self)
        own.untilPower = 9 + random() * 9
      }
      return steerWell(self.car, track, passing(self, field) ?? (own.careful ? field.hazard?.safeLane(self.car) : undefined) ?? own.lane)
    },
  }
}

/** The lane to go around a slower car just ahead, on the side with more room. */
export function passing(self: Entrant, field: Field): number | undefined {
  const { distance, side, speed } = self.car
  const block = field.entrants.find(({ car }) => {
    const ahead = car.distance - distance
    return car !== self.car && ahead > 0 && ahead < 11 && Math.abs(car.side - side) < 2.7 && car.speed < speed + 0.5
  })
  return block && block.car.side + (block.car.side > 0 ? -3.2 : 3.2)
}
