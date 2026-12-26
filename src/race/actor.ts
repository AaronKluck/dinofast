import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry, Vector3, type Object3D } from 'three'
import type { RacerInfo } from '../racers'
import { ease, type Racer } from '../racers/racer'
import type { Detail } from '../world/detail'
import { softShadow } from '../world/shadow'
import { RULES } from './driving'
import type { Entrant } from './field'
import { lift } from './jump'
import { BURN, isAloft, JUMP, SKID, SPIN } from './power'
import { Spill } from './spill'
import type { Track } from './track'

/** How far cars sink into the river. */
const DEEP = 0.3

/** How far a car can be behind or ahead of the camera's car and still be worth drawing. */
const SEEN = { behind: 14, ahead: 190 }

/** Shows one of the cars in the race. */
export class Actor {
  /** Holds the racer, so that it can lean, hop and spin while its own animation plays. */
  private readonly rider = new Group()
  /** The part of that which goes up when it jumps. Its shadow stays on the ground. */
  private readonly lifted = new Group()
  private readonly stars = ringOfStars()
  private readonly racer: Racer
  private readonly spill?: Spill

  constructor(to: Object3D, info: RacerInfo, { racers, shadows }: Detail) {
    this.racer = info.build(racers)
    this.racer.setColors(info.colors)
    this.lifted.add(this.racer.group, this.stars)
    this.rider.add(this.lifted)
    this.rider.rotation.order = 'YXZ'
    if (shadows) castShadows(this.racer.group)
    else this.rider.add(softShadow(this.racer.axles))
    to.add(this.rider)
    if (this.racer.leaves) this.spill = new Spill(to, this.racer.leaves)
  }

  /** `ready` is whether it could use its power now. */
  update(entrant: Entrant, ready: boolean, track: Track, time: number): void {
    this.place(entrant, track)
    this.spill?.show(entrant, track)
    this.stars.visible = entrant.sinceSpin < SPIN.lasts + 0.6
    this.stars.rotation.y = time * 7
    const duck = ducking(entrant.sinceBonk) + ducking(entrant.sinceJump - JUMP.lasts)
    this.racer.group.scale.set(1 + duck * 0.8, 1 - duck, 1 + duck * 0.8)
    this.racer.roll(entrant.car.distance)
    this.racer.setReady(ready)
    this.racer.live(time, entrant.sincePower, entrant.towards)
  }

  /** Says how high the head is of the one it is after, for racers that bounce off it. */
  jumpOn(headHeight: number | undefined): void {
    this.racer.setPrey?.(headHeight)
  }

  /** How far up the camera should look for it. That is less than a jump is high, or the jump would not show. */
  watchedHeight(entrant: Entrant): number {
    return (this.racer.height?.(entrant.sincePower) ?? 0) + lift(entrant).height * 0.3
  }

  hide(): void {
    this.rider.visible = false
    this.spill?.hide()
  }

  /** Leaves out cars that the camera cannot see. */
  hideUnlessNear(self: Entrant, watched: Entrant, track: Track): void {
    // Someone a lap ahead or behind can still be close by.
    const ahead = track.between(watched.car.distance, self.car.distance)
    this.rider.visible = ahead > -SEEN.behind && ahead < SEEN.ahead
  }

  /** Where the back wheels touch the ground, or nothing if the car is out of view, in the air or hardly moving. */
  wheels(entrant: Entrant): Vector3[] {
    if (!this.rider.visible || entrant.car.speed < 8 || isAloft(entrant)) return []
    this.rider.updateMatrixWorld()
    const { x, z, r } = this.racer.axles[0]
    return [-z, z].map((side) => this.rider.localToWorld(new Vector3(x - r, 0, side)))
  }

  /** Puts the car on the road, with its leaning, shaking and spinning. */
  private place(entrant: Entrant, track: Track): void {
    const { car, sinceSpin, sinceSkid, sinceBurn, depth } = entrant
    const { x, z, angle } = track.beside(car.distance, car.side)
    const fast = car.speed / RULES.topSpeed
    const wobble = Math.exp(-car.sinceBump * 4) * Math.sin(car.sinceBump * 26)
    const spin = Math.min(1, sinceSpin / SPIN.lasts)
    const slide = Math.min(1, sinceSkid / (SKID.lasts + 0.3))
    const fishtail = 0.55 * Math.sin(slide * Math.PI * 3) * (1 - slide)
    const jolt = Math.sin(car.distance * 0.9)
    const { height, tilt } = lift(entrant)
    this.lifted.position.y = height + hopping(sinceBurn)
    this.lifted.rotation.z = tilt
    this.rider.position.set(x, 0.05 - depth * DEEP + Math.abs(jolt) * 0.05 * fast + Math.sin(Math.PI * Math.min(1, spin * 2)) * 0.9, z)
    // Two whole turns, quick at first.
    this.rider.rotation.set(car.heading * 0.12 * fast + wobble * 0.12, angle + car.heading + fishtail + (1 - (1 - spin) ** 2) * Math.PI * 4, jolt * 0.008 * fast)
  }
}

/** Everything solid throws a shadow. */
function castShadows(group: Group): void {
  group.traverse((part) => {
    if (part instanceof Mesh && !part.material.transparent) part.castShadow = true
  })
}

/** Quick little hops on burning wheels, each lower than the one before. */
const hopping = (sinceBurn: number): number => {
  const part = Math.min(1, sinceBurn / BURN.lasts)
  return 0.8 * Math.abs(Math.sin(part * Math.PI * 4)) * (1 - part)
}

/** How much flatter a racer is after someone landed on its head: down at once, and then it wobbles back. */
export function ducking(sinceBonk: number): number {
  const after = Math.max(0, sinceBonk - 0.07)
  return 0.13 * ease(0, 0.07, sinceBonk) * Math.exp(-after * 6) * Math.cos(after * 18)
}

/** Dizzy stars that circle above the head. */
function ringOfStars(): Group {
  const group = new Group()
  const [shape, gold] = [new OctahedronGeometry(0.2), new MeshBasicMaterial({ color: '#ffd23c' })]
  for (let i = 0; i < 5; i++) {
    const star = new Mesh(shape, gold)
    const a = (i / 5) * Math.PI * 2
    star.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95)
    group.add(star)
  }
  group.position.set(0.9, 3.1, 0)
  return group
}
