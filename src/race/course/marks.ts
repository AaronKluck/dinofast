import type { Biome } from '../courses'
import type { Stamp } from './stamps'

/** Something that lies on the ground here and there. */
export interface Mark {
  stamp: Stamp
  color: string
  /** How much of it shows, from 0 to 1. */
  strength: number
  /** How many there are for every 100 units of road. */
  often: number
  size: [from: number, to: number]
  /** How many times longer than wide. */
  long?: number
  /** Anywhere on the road, over its edge, or on the land beside it. */
  where: 'road' | 'edge' | 'land'
}

/** Footprints of someone who walked by before the race. */
export interface Walker {
  stamp: 'claw' | 'round' | 'raptor'
  size: number
  step: number
  /** Between the left and the right feet. */
  wide: number
}

const REX: Walker = { stamp: 'claw', size: 2, step: 3.1, wide: 1.5 }
const GIANT: Walker = { stamp: 'round', size: 2.9, step: 3.6, wide: 3 }
const RAPTOR: Walker = { stamp: 'raptor', size: 0.95, step: 1.7, wide: 0.8 }

interface Marks {
  scattered: Mark[]
  walkers: Walker[]
  prints: string
  /** The color of tire marks, and of what grows over the edge of the road, if anything does. */
  rubber: string
  fringe?: string
}

export const MARKS: Record<Biome, Marks> = {
  jungle: {
    scattered: [
      { stamp: 'blotch', color: '#6d4526', strength: 0.6, often: 5, size: [4, 9], long: 1.5, where: 'road' },
      { stamp: 'blotch', color: '#efc58c', strength: 0.5, often: 3, size: [4, 8], long: 1.6, where: 'road' },
      { stamp: 'blotch', color: '#5f8f35', strength: 0.75, often: 6, size: [3, 6], long: 1.7, where: 'edge' },
      { stamp: 'leaves', color: '#8aa63a', strength: 1, often: 5, size: [2, 3.6], where: 'road' },
      { stamp: 'leaves', color: '#d98a2f', strength: 1, often: 3, size: [1.8, 3], where: 'road' },
      { stamp: 'sticks', color: '#5a3b22', strength: 1, often: 2.5, size: [2, 3.2], where: 'road' },
      { stamp: 'pebbles', color: '#c9b79a', strength: 1, often: 2.5, size: [1.8, 3], where: 'edge' },
      { stamp: 'leaves', color: '#a9c24a', strength: 1, often: 7, size: [2.5, 4], where: 'land' },
    ],
    walkers: [REX, RAPTOR, GIANT],
    prints: '#6b4325',
    rubber: '#3b2a20',
    fringe: '#5c9a35',
  },
  river: {
    scattered: [
      { stamp: 'blotch', color: '#3b2719', strength: 0.75, often: 6, size: [4, 9], long: 1.6, where: 'road' },
      { stamp: 'blotch', color: '#a98a5e', strength: 0.55, often: 4, size: [4, 9], long: 2, where: 'road' },
      { stamp: 'pebbles', color: '#cfd9da', strength: 1, often: 8, size: [2.2, 4.5], where: 'road' },
      { stamp: 'pebbles', color: '#b7c4c4', strength: 1, often: 6, size: [2.5, 4.5], where: 'edge' },
      { stamp: 'blotch', color: '#4f8f55', strength: 0.8, often: 6, size: [3, 6], long: 1.8, where: 'edge' },
      { stamp: 'waves', color: '#8f7350', strength: 0.55, often: 3, size: [4, 7], where: 'road' },
      { stamp: 'sticks', color: '#b59a78', strength: 1, often: 3, size: [2.2, 3.8], where: 'road' },
      { stamp: 'shell', color: '#d9c3a0', strength: 0.95, often: 1, size: [1, 1.7], where: 'road' },
      { stamp: 'pebbles', color: '#aebcba', strength: 1, often: 7, size: [3, 5], where: 'land' },
    ],
    walkers: [RAPTOR, GIANT, RAPTOR],
    prints: '#2f1e13',
    rubber: '#1f1510',
    fringe: '#4a9a5a',
  },
  meadow: {
    scattered: [
      { stamp: 'blotch', color: '#f6dba2', strength: 0.95, often: 8, size: [5, 12], long: 1.7, where: 'road' },
      { stamp: 'blotch', color: '#9c6b38', strength: 0.55, often: 5, size: [4, 9], long: 1.4, where: 'road' },
      { stamp: 'waves', color: '#a87a44', strength: 0.6, often: 4, size: [4, 8], where: 'road' },
      { stamp: 'crack', color: '#5f3b1c', strength: 0.9, often: 2, size: [4, 8], where: 'road' },
      { stamp: 'shell', color: '#efe0c2', strength: 0.95, often: 1.2, size: [1.2, 2.4], where: 'road' },
      { stamp: 'bones', color: '#fbf3de', strength: 1, often: 1, size: [2.4, 4], where: 'road' },
      { stamp: 'blotch', color: '#c2a040', strength: 0.8, often: 6, size: [3, 7], long: 1.7, where: 'edge' },
      { stamp: 'pebbles', color: '#d9b98a', strength: 1, often: 3, size: [2, 3.4], where: 'edge' },
      { stamp: 'bones', color: '#fbf3de', strength: 1, often: 1.5, size: [3, 5], where: 'land' },
      { stamp: 'blotch', color: '#7d7a34', strength: 0.7, often: 6, size: [6, 11], where: 'land' },
    ],
    walkers: [GIANT, REX, GIANT],
    prints: '#8f5f30',
    rubber: '#5a3d28',
    fringe: '#d3b04a',
  },
  volcano: {
    scattered: [
      { stamp: 'blotch', color: '#a39a98', strength: 0.7, often: 8, size: [5, 11], long: 1.8, where: 'road' },
      { stamp: 'blotch', color: '#120d10', strength: 0.8, often: 7, size: [4, 9], long: 1.3, where: 'road' },
      { stamp: 'waves', color: '#b3aaa6', strength: 0.5, often: 3, size: [4, 8], where: 'road' },
      { stamp: 'spatter', color: '#15100f', strength: 0.9, often: 4, size: [3, 6], where: 'road' },
      { stamp: 'crack', color: '#0d090b', strength: 1, often: 4, size: [5, 9], where: 'road' },
      { stamp: 'pebbles', color: '#8d7f80', strength: 1, often: 6, size: [2, 4], where: 'edge' },
      { stamp: 'blotch', color: '#8d5136', strength: 0.55, often: 4, size: [4, 9], long: 1.6, where: 'edge' },
      { stamp: 'blotch', color: '#9a8f8c', strength: 0.7, often: 7, size: [6, 12], where: 'land' },
    ],
    walkers: [REX, REX, RAPTOR],
    prints: '#0c080b',
    rubber: '#08060a',
  },
}
