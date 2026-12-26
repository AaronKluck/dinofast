import type { RacerInfo } from '../../racers'
import { COUNTDOWN, LAPS, type Entrant, type Field } from '../field'
import { Giants, sinceSlap, SLAP } from '../giants'
import { Ears, type Heard } from './ears'
import type { Tune } from './music'
import { Speaker } from './speaker'

/** Other cars are half as loud from this far away, and silent from further than they can be heard. */
const HALF_AS_LOUD = 9
const HEARD = 60
/** After the finish, the engines should not drown out the last sounds. */
const CALM = 0.35
/** Rivals make enough noise already, so only the player is told about these. */
const PRIVATE = new Set(['ready', 'bump', 'land'])

/** What there is to hear at this moment. `racers` drive the cars in the field, in the same order. */
export interface Scene {
  field: Field
  racers: RacerInfo[]
  stage: 'start' | 'race' | 'finish'
  /** Seconds since the lights turned green. */
  sinceGo: number
}

/** Finds the sounds that go with a race. */
export class Soundtrack {
  readonly speaker = new Speaker()
  private readonly ears = new Ears()
  private stage: Scene['stage'] = 'start'
  /** How many lights are on. One more than there are means go. */
  private lights = 0
  /** The time of the race when it listened last. */
  private before = 0

  constructor() {
    addEventListener('click', ({ target }) => {
      if (target instanceof Element && target.closest('button')) this.speaker.play('click')
    })
  }

  update(scene: Scene): void {
    for (const heard of this.ears.listen(scene.field)) this.playMoment(scene, heard)
    this.playGiants(scene.field)
    this.playLights(scene)
    this.playFinish(scene)
    this.runEngines(scene)
    this.speaker.music?.play(tuneFor(scene))
  }

  private playMoment({ field, racers, stage }: Scene, { moment, entrant }: Heard): void {
    const own = entrant === field.player
    if (!own && PRIVATE.has(moment)) return
    if (stage === 'start' && moment === 'ready') return
    const { loud, aside } = placeOf(entrant, field)
    if (loud > 0) this.speaker.play(moment, { racer: racers[field.entrants.indexOf(entrant)].id, loud, aside })
  }

  /** Giants groan before they slap, which is a warning. */
  private playGiants(field: Field): void {
    const [before, now] = [this.before, field.time]
    this.before = now
    if (!(field.hazard instanceof Giants) || now <= before) return
    for (const giant of field.hazard.all) {
      const [since, passed] = [sinceSlap(giant, now), now - before]
      const { loud, aside } = placeOf({ car: { distance: giant.distance, side: giant.right * 4 } }, field)
      if (!loud) continue
      if (since < passed) this.speaker.play('slap', { loud, aside })
      if (since >= SLAP.windsUp && since - passed < SLAP.windsUp) this.speaker.play('heave', { loud, aside })
    }
  }

  private playLights({ stage, sinceGo }: Scene): void {
    const lights = stage === 'race' ? Math.min(COUNTDOWN, Math.floor(sinceGo + COUNTDOWN)) + 1 : 0
    if (lights > this.lights) this.speaker.play(lights > COUNTDOWN ? 'go' : 'light')
    this.lights = lights
  }

  private playFinish({ stage, field }: Scene): void {
    if (stage === 'finish' && this.stage !== stage) this.speaker.play(field.player.finished === 1 ? 'win' : 'finish')
    this.stage = stage
  }

  private runEngines({ field, stage }: Scene): void {
    const { engines } = this.speaker
    if (!engines) return
    if (stage === 'start') return void [engines.own, engines.other].forEach((engine) => engine.silence())
    const calm = stage === 'finish' ? CALM : 1
    const [nearest] = field.entrants
      .filter((entrant) => entrant !== field.player)
      .map((entrant) => ({ entrant, ...placeOf(entrant, field) }))
      .sort((a, b) => b.loud - a.loud)
    engines.own.update(field.player, calm)
    engines.other.update(nearest.entrant, nearest.loud * calm * 0.6, nearest.aside)
  }
}

/** The music starts when the lights turn green, and is faster in the last lap. The finish has its own sounds. */
export function tuneFor({ field, stage, sinceGo }: Pick<Scene, 'field' | 'stage' | 'sinceGo'>): Tune | undefined {
  if (stage !== 'race' || sinceGo < 0) return undefined
  return field.player.car.distance < (LAPS - 1) * field.track.length ? 'race' : 'final'
}

/** How loud a car is for the player, and on which side. */
export function placeOf({ car }: { car: Pick<Entrant['car'], 'distance' | 'side'> }, { player, track }: Field): { loud: number; aside: number } {
  const [ahead, side] = [track.between(player.car.distance, car.distance), car.side - player.car.side]
  const away = Math.hypot(ahead, side)
  return { loud: away > HEARD ? 0 : 1 / (1 + (away / HALF_AS_LOUD) ** 2), aside: Math.max(-0.8, Math.min(0.8, side / 8)) }
}
