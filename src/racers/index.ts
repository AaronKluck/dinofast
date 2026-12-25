import { buildPteranodon } from './pteranodon/pteranodon'
import type { Colors, Racer } from './racer'
import { buildSpinosaurus } from './spinosaurus/spinosaurus'
import { buildStegosaurus } from './stegosaurus/stegosaurus'
import { buildTrex } from './trex/trex'
import { buildTriceratops } from './triceratops/triceratops'
import { buildVelociraptor } from './velociraptor/velociraptor'

/** Where the top of every head is, ahead of the middle of the car. */
export const HEAD_X = 1.2

export interface RacerInfo {
  id: string
  name: string
  colors: Colors
  /** How high the top of the head is above the ground, at `HEAD_X`. Others can bounce off it. */
  headHeight: number
  /** `full` is the detailed version for computers. The other is for tablets. */
  build(full: boolean): Racer
}

export const RACERS: RacerInfo[] = [
  { id: 'trex', name: 'T. rex', colors: { main: '#4c9a2a', dark: '#1f5a2c', belly: '#f0dc9c', car: '#e2481c' }, headHeight: 2.55, build: buildTrex },
  { id: 'triceratops', name: 'Triceratops', colors: { main: '#2f86c9', dark: '#173f86', belly: '#f3e3b4', car: '#f5a81c' }, headHeight: 2.63, build: buildTriceratops },
  { id: 'stegosaurus', name: 'Stegosaurus', colors: { main: '#e08a2c', dark: '#7a3414', belly: '#f8e8ba', car: '#12a08f' }, headHeight: 2.13, build: buildStegosaurus },
  { id: 'pteranodon', name: 'Pteranodon', colors: { main: '#cf3b30', dark: '#5e1626', belly: '#f8dfae', car: '#2f5fd0' }, headHeight: 2.73, build: buildPteranodon },
  { id: 'velociraptor', name: 'Velociraptor', colors: { main: '#8a4fc9', dark: '#35195f', belly: '#f3dcc6', car: '#b4e02a' }, headHeight: 2.54, build: buildVelociraptor },
  { id: 'spinosaurus', name: 'Spinosaurus', colors: { main: '#74889a', dark: '#26323f', belly: '#ece2c8', car: '#ff7420' }, headHeight: 2.64, build: buildSpinosaurus },
]
