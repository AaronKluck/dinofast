import type { Object3D, Vector3 } from 'three'
import { RACERS, type RacerInfo } from '../racers'
import { dice } from '../world/random'
import { Actor, ducking } from './actor'
import type { Entrant, Field } from './field'
import type { Track } from './track'

/** One of each racer, so that everyone in a race looks different. The player is last, and the rivals line up in a random order. */
export function lineUp(player: RacerInfo, rivals: number, seed: number): RacerInfo[] {
  const random = dice(seed)
  const others = RACERS.filter((racer) => racer !== player).map((racer) => ({ racer, order: random() }))
  return [...others.sort((a, b) => a.order - b.order).slice(0, rivals).map(({ racer }) => racer), player]
}

/** Shows everyone in the race. */
export class Cast {
  private readonly actors: Map<RacerInfo, Actor>

  constructor(scene: Object3D, full: boolean) {
    this.actors = new Map(RACERS.map((racer) => [racer, new Actor(scene, racer, full)]))
  }

  /** Shows the cars where they are in the field. `racers` is in the same order. Returns where wheels throw up dirt. */
  update(field: Field, racers: RacerInfo[], track: Track, time: number): Vector3[] {
    for (const actor of this.actors.values()) actor.hide()
    const headOf = (target?: Entrant) => target && racers[field.entrants.indexOf(target)].headHeight * (1 - ducking(target.sinceBonk))
    return field.entrants.flatMap((entrant, i) => {
      const actor = this.actors.get(racers[i])!
      actor.jumpOn(headOf(entrant.target))
      actor.update(entrant, field.canUse(entrant), track, time)
      actor.hideUnlessNear(entrant, field.player, track.length)
      return actor.dustPlaces(entrant)
    })
  }

  /** How far this racer is above the ground. */
  height(racer: RacerInfo, entrant: Entrant): number {
    return this.actors.get(racer)!.height(entrant)
  }

  hideAllBut(racer: RacerInfo): void {
    for (const [other, actor] of this.actors) if (other !== racer) actor.hide()
  }
}
