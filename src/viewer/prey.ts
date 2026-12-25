import { BoxGeometry, Group, Mesh, type Scene } from 'three'
import { HEAD_X, RACERS } from '../racers'
import type { Racer } from '../racers/racer'
import { SPRING } from '../racers/velociraptor/car'
import { ON_HEAD } from '../racers/velociraptor/jump'
import { matte } from '../world/light'

/** Where the middle of the prey is while the foot of the Velociraptor's spring is on its head. */
const UNDER = SPRING.x - HEAD_X
/** How fast he catches up with it, and leaves it behind. */
const [GAINS, LEAVES] = [16, 12]
const GONE = 2

/** A racer that drives by under one that jumps on others. Every press of the power picks another, and the last time nobody. */
export class Prey {
  private readonly group = new Group()
  private readonly racers: Racer[]

  constructor(scene: Scene, full: boolean) {
    this.racers = RACERS.map(({ build, colors }) => {
      const racer = build(full)
      racer.setColors(colors)
      return racer
    })
    const road = new Mesh(new BoxGeometry(40, 0.05, 2.9), matte(full, '#bd8650'))
    road.position.y = -0.03
    this.group.add(road, ...this.racers.map((racer) => racer.group))
    scene.add(this.group)
  }

  show(jumper: Racer, time: number, since: number, presses: number): void {
    const chosen = (presses - 1) % (RACERS.length + 1)
    const prey = since < GONE ? this.racers[chosen] : undefined
    jumper.setPrey?.(prey && RACERS[chosen].headHeight)
    this.group.visible = prey !== undefined
    this.racers.forEach((racer) => (racer.group.visible = racer === prey))
    if (!prey) return
    prey.live(time, 99)
    prey.group.position.x = UNDER + GAINS * Math.max(0, ON_HEAD[0] - since) - LEAVES * Math.max(0, since - ON_HEAD[1])
    prey.roll(since * 20)
  }
}
