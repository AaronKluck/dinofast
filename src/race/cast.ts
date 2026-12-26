import type { Object3D, Vector3 } from 'three'
import { RACERS, type RacerInfo } from '../racers'
import type { Detail } from '../world/detail'
import { dice } from '../world/random'
import { Actor, ducking } from './actor'
import type { Entrant, Field } from './field'
import { BURN } from './power'
import type { Track } from './track'

/** One of each racer, so that everyone in a race looks different. The player is last, and the rivals line up in a random order. */
export function lineUp(player: RacerInfo, rivals: number, seed: number): RacerInfo[] {
  const random = dice(seed)
  const others = RACERS.filter((racer) => racer !== player).map((racer) => ({ racer, order: random() }))
  return [...others.sort((a, b) => a.order - b.order).slice(0, rivals).map(({ racer }) => racer), player]
}

/** Where wheels touch the ground, and throw up dirt or water, or smoke. */
export interface Wheels {
  dry: Vector3[]
  wet: Vector3[]
  hot: Vector3[]
}

/** Seconds that a car splashes when it slips on a puddle. */
const SPLASHING = 0.35

const trail = ({ depth, sinceSkid, sinceBurn }: Entrant): keyof Wheels =>
  sinceBurn < BURN.lasts ? 'hot' : depth > 0 || sinceSkid < SPLASHING ? 'wet' : 'dry'

/** Shows everyone in the race. */
export class Cast {
  private readonly actors: Map<RacerInfo, Actor>

  constructor(scene: Object3D, detail: Detail) {
    this.actors = new Map(RACERS.map((racer) => [racer, new Actor(scene, racer, detail)]))
  }

  /** Shows the cars where they are in the field. `racers` is in the same order. */
  update(field: Field, racers: RacerInfo[], track: Track, time: number): Wheels {
    const wheels: Wheels = { dry: [], wet: [], hot: [] }
    for (const actor of this.actors.values()) actor.hide()
    const headOf = (target?: Entrant) => target && racers[field.entrants.indexOf(target)].headHeight * (1 - ducking(target.sinceBonk))
    field.entrants.forEach((entrant, i) => {
      const actor = this.actors.get(racers[i])!
      actor.jumpOn(headOf(entrant.target))
      actor.update(entrant, field.canUse(entrant), track, time)
      actor.hideUnlessNear(entrant, field.player, track)
      wheels[trail(entrant)].push(...actor.wheels(entrant))
    })
    return wheels
  }

  /** How far above the ground the camera should look for this racer. */
  height(racer: RacerInfo, entrant: Entrant): number {
    return this.actors.get(racer)!.watchedHeight(entrant)
  }

  hideAllBut(racer: RacerInfo): void {
    for (const [other, actor] of this.actors) if (other !== racer) actor.hide()
  }
}
