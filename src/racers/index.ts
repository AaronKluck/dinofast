import type { Colors, Racer } from './racer'
import { buildTrex } from './trex/trex'

export interface RacerInfo {
  id: string
  name: string
  colors: Colors
  /** `full` is the detailed version for computers. The other is for tablets. */
  build(full: boolean): Racer
}

export const RACERS: RacerInfo[] = [
  { id: 'trex', name: 'T. rex', colors: { main: '#4c9a2a', dark: '#1f5a2c', belly: '#f0dc9c', car: '#e2481c' }, build: buildTrex },
]
