import type { Entrant, Field } from '../field'
import { during, JUMP } from '../power'

/** Things that happen to a car and can be heard. */
export type Moment = 'power' | 'ready' | 'hit' | 'bonk' | 'skid' | 'splash' | 'jump' | 'land' | 'burn' | 'bump'

export interface Heard {
  moment: Moment
  entrant: Entrant
}

/** What is remembered about a car, to notice what has changed. */
type Before = Pick<Entrant, 'sincePower' | 'sinceSpin' | 'sinceBonk' | 'sinceSkid' | 'sinceJump' | 'sinceBurn' | 'depth'> & { sinceBump: number }

const look = ({ sincePower, sinceSpin, sinceBonk, sinceSkid, sinceJump, sinceBurn, depth, car }: Entrant): Before =>
  ({ sincePower, sinceSpin, sinceBonk, sinceSkid, sinceJump, sinceBurn, depth, sinceBump: car.sinceBump })

/** When each of these starts again from 0, something has just happened. */
const STARTS: [keyof Before, Moment][] = [
  ['sincePower', 'power'], ['sinceSpin', 'hit'], ['sinceBonk', 'bonk'], ['sinceSkid', 'skid'], ['sinceJump', 'jump'], ['sinceBurn', 'burn'], ['sinceBump', 'bump'],
]

/** Notices what has happened in a race since the last time it listened. */
export class Ears {
  private readonly known = new WeakMap<Entrant, Before>()

  listen({ entrants }: Field): Heard[] {
    return entrants.flatMap((entrant) => {
      const now = look(entrant)
      const before = this.known.get(entrant)
      this.known.set(entrant, now)
      return moments(before, now, entrant.power.recharge).map((moment) => ({ moment, entrant }))
    })
  }
}

/** A car that was not seen before may just have used its power, on the start screen. */
function moments(before: Before | undefined, now: Before, recharge: number): Moment[] {
  if (!before) return now.sincePower < 1 ? ['power'] : []
  const passed = (since: 'sincePower' | 'sinceJump', time: number) => during([before[since], now[since]], time)
  const found = STARTS.filter(([since]) => now[since] < before[since]).map(([, moment]) => moment)
  if (passed('sincePower', recharge)) found.push('ready')
  if (passed('sinceJump', JUMP.lasts)) found.push('land')
  if (now.depth > 0 && before.depth === 0) found.push('splash')
  return found
}
