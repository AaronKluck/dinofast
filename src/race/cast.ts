import type { Object3D, Vector3 } from 'three'
import { RACERS, type RacerInfo } from '../racers'
import type { Colors } from '../racers/racer'
import { Actor } from './actor'
import type { Field } from './field'
import type { Track } from './track'

const RIVAL_COLORS: Colors[] = [
  { main: '#c93a20', dark: '#6e1720', belly: '#f7cf8a', car: '#f0a81a' },
  { main: '#dd5f98', dark: '#8a2457', belly: '#fbe1e6', car: '#3aa7cf' },
  { main: '#7d46b8', dark: '#43207a', belly: '#f3cfe0', car: '#5fb52e' },
  { main: '#c98a2c', dark: '#5f3413', belly: '#f6e6bb', car: '#1f8f9c' },
]

/** Rivals take turns through the racers. Their colors tell them apart from the player. */
export const RIVALS: RacerInfo[] = RIVAL_COLORS.map((colors, i) => ({ ...RACERS[(i + 1) % RACERS.length], colors }))

/** Everyone who can be seen in the race. */
export class Cast {
  private readonly rivals: Actor[]
  /** One for each racer that the player can pick, by `id`. */
  private readonly players: Map<string, Actor>

  constructor(scene: Object3D, full: boolean) {
    const cast = (info: RacerInfo) => new Actor(scene, info, full)
    this.rivals = RIVALS.map(cast)
    this.players = new Map(RACERS.map((info) => [info.id, cast(info)]))
  }

  /** Shows the cars where they are in the field, with the player as the racer with this `id`. Returns where wheels throw up dirt. */
  update(field: Field, id: string, track: Track, time: number): Vector3[] {
    for (const player of this.players.values()) player.hide()
    const actors = [...this.rivals, this.players.get(id)!]
    return actors.flatMap((actor, i) => {
      actor.update(field.entrants[i], track, time)
      actor.hideUnlessNear(field.entrants[i], field.player, track.length)
      return actor.dustPlaces(field.entrants[i])
    })
  }

  /** How far the player is above the ground. */
  height(field: Field, id: string): number {
    return this.players.get(id)!.height(field.player)
  }

  hideRivals(): void {
    for (const rival of this.rivals) rival.hide()
  }
}
