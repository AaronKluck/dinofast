import { buildPteranodon } from './pteranodon/pteranodon'
import type { Colors, Racer } from './racer'
import { buildSpinosaurus } from './spinosaurus/spinosaurus'
import { buildStegosaurus } from './stegosaurus/stegosaurus'
import { buildTrex } from './trex/trex'
import { buildTriceratops } from './triceratops/triceratops'
import { buildVelociraptor } from './velociraptor/velociraptor'

export interface RacerInfo {
  id: string
  name: string
  colors: Colors
  /** `full` is the detailed version for computers. The other is for tablets. */
  build(full: boolean): Racer
}

export const RACERS: RacerInfo[] = [
  { id: 'trex', name: 'T. rex', colors: { main: '#4c9a2a', dark: '#1f5a2c', belly: '#f0dc9c', car: '#e2481c' }, build: buildTrex },
  { id: 'triceratops', name: 'Triceratops', colors: { main: '#2f86c9', dark: '#173f86', belly: '#f3e3b4', car: '#f5a81c' }, build: buildTriceratops },
  { id: 'stegosaurus', name: 'Stegosaurus', colors: { main: '#e08a2c', dark: '#7a3414', belly: '#f8e8ba', car: '#12a08f' }, build: buildStegosaurus },
  { id: 'pteranodon', name: 'Pteranodon', colors: { main: '#cf3b30', dark: '#5e1626', belly: '#f8dfae', car: '#2f5fd0' }, build: buildPteranodon },
  { id: 'velociraptor', name: 'Velociraptor', colors: { main: '#8a4fc9', dark: '#35195f', belly: '#f3dcc6', car: '#b4e02a' }, build: buildVelociraptor },
  { id: 'spinosaurus', name: 'Spinosaurus', colors: { main: '#74889a', dark: '#26323f', belly: '#ece2c8', car: '#ff7420' }, build: buildSpinosaurus },
]
