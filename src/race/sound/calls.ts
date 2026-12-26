import type { Call } from './voice'

/** A huge roar that opens wide, and dies away in a growl. */
export const ROAR: Call = {
  lasts: 1.7, pitch: [62, 118, 132, 104, 58], loud: [0.25, 1, 1, 0.75, 0], open: [0.15, 0.9, 1, 0.7, 0.2],
  size: 1.9, rough: 0.95, breath: 0.55, tremble: [27, 0.35], force: 5,
}

/** Like a bull and an elephant at once. */
export const BELLOW: Call = {
  lasts: 1.35, pitch: [88, 150, 176, 140, 84], loud: [0.3, 1, 1, 0.8, 0], open: [0, 0.5, 0.75, 0.4, 0],
  size: 1.75, rough: 0.5, breath: 0.25, tremble: [15, 0.2], force: 4,
}

/** Air through big wet nostrils. */
export const SNORT: Call = {
  lasts: 0.32, pitch: [70, 55], loud: [0.6, 1, 0], open: [0.3, 0.1], size: 1.5, rough: 1, breath: 2.4, tremble: [34, 0.6], force: 3,
}

/** A deep, grumpy groan. */
export const GROAN: Call = {
  lasts: 0.85, pitch: [74, 108, 92, 56], loud: [0.4, 1, 0.8, 0], open: [0.2, 1, 0.7, 0.1], size: 1.65, rough: 0.75, breath: 0.4, tremble: [21, 0.3], force: 4.5,
}

/** Like a hawk, but as big as a car. */
export const SCREECH: Call = {
  lasts: 1.05, pitch: [760, 1240, 1180, 960, 620], loud: [0.3, 1, 0.9, 0.7, 0], open: [0.4, 1, 1, 0.8, 0.4],
  size: 0.85, rough: 0.42, breath: 0.6, tremble: [46, 0.35], force: 3.5,
}

/** A short, hoarse bark. */
export const BARK: Call = {
  lasts: 0.2, pitch: [330, 520, 280], loud: [0.7, 1, 0], open: [0.2, 1, 0.3], size: 1.15, rough: 0.75, breath: 0.7, force: 4.5,
}

/** An angry shriek with a hiss in it. */
export const SNARL: Call = {
  lasts: 0.8, pitch: [300, 610, 720, 380], loud: [0.4, 1, 0.8, 0], open: [0.2, 1, 0.9, 0.3], size: 1.1, rough: 0.8, breath: 1, tremble: [38, 0.4], force: 4,
}

/** Like a crocodile in a river: more a shaking than a voice. */
export const RUMBLE: Call = {
  lasts: 1.25, pitch: [44, 66, 74, 60, 42], loud: [0.3, 1, 1, 0.8, 0], open: [0.2, 0.7, 1, 0.6, 0.1],
  size: 1.45, rough: 0.85, breath: 0.5, tremble: [18, 0.65], force: 6,
}
