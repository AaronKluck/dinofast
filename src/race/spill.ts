import type { Object3D } from 'three'
import { pulse, type Leftover } from '../racers/racer'
import type { Entrant } from './field'
import { PUDDLE } from './splash'
import type { Track } from './track'

/** A bit bigger than it was made, so that it is easy to see from behind. */
const SIZE = 1.3
/** Just above the road. */
const Y = 0.05

/** Shows the puddle that a racer left on the road. There is never more than one, because it dries before the next. */
export class Spill {
  private readonly puddle: Object3D

  constructor(to: Object3D, leftover: Leftover) {
    this.puddle = leftover.build()
    to.add(this.puddle)
  }

  hide(): void {
    this.puddle.visible = false
  }

  show({ puddle, sincePower }: Entrant, track: Track): void {
    const { when, dries } = PUDDLE
    // It spreads out quickly, and shrinks as it dries.
    const size = puddle ? SIZE * pulse([when, when + 0.3], [dries - 0.8, dries], sincePower) : 0
    this.puddle.visible = size > 0
    if (!puddle || !size) return
    const { x, z, angle } = track.beside(puddle.distance, puddle.side)
    this.puddle.position.set(x, Y, z)
    this.puddle.rotation.y = angle
    this.puddle.scale.setScalar(size)
  }
}
