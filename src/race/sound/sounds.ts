import { ON_HEAD } from '../pounce'
import { PUDDLE } from '../splash'
import { BARK, BELLOW, GROAN, ROAR, RUMBLE, SCREECH, SNARL, SNORT } from './calls'
import type { Moment } from './ears'
import type { Part, Sound } from './synth'

/** Rows of the same short sound. */
const often = (times: number[], part: Part): Part[] => times.map((at) => ({ ...part, at }))
/** Notes one after another. */
const tune = (notes: [at: number, pitch: number, lasts: number][], loud = 0.3): Part[] =>
  notes.flatMap(([at, pitch, lasts]): Part[] => [
    { wave: 'triangle', pitch: [pitch], lasts, loud, at },
    { wave: 'square', pitch: [pitch], lasts, loud: loud * 0.22, at, dull: 2400 },
  ])

const SPLASH: Part[] = [
  { wave: 'noise', pitch: [2600, 500], lasts: 0.5, loud: 0.8, narrow: 0.6 },
  { wave: 'noise', pitch: [700, 240], lasts: 0.32, loud: 0.7 },
  ...often([0.12, 0.2, 0.31], { wave: 'sine', pitch: [420, 980], lasts: 0.07, loud: 0.13 }),
]

/** What each dino's power sounds like, by the `id` of the racer. The moments match the animations. */
const POWERS: Record<string, Sound> = {
  /** A roar, and jaws that snap in the middle of it. */
  trex: [
    { call: ROAR, loud: 1 },
    { wave: 'noise', pitch: [2600, 900], lasts: 0.09, loud: 1.1, at: 0.52 },
    { wave: 'square', pitch: [240, 90], lasts: 0.1, loud: 0.45, at: 0.52, dull: 1500 },
  ],
  /** Then hooves. */
  triceratops: [
    { call: SNORT, loud: 0.8 },
    { call: BELLOW, loud: 0.9, at: 0.26 },
    ...often([0.55, 0.71, 0.85, 1.0, 1.14, 1.3, 1.45, 1.6, 1.76, 1.92], { wave: 'triangle', pitch: [190, 75], lasts: 0.1, loud: 0.42 }),
  ],
  /** The tail swishes through the air. */
  stegosaurus: [
    { call: GROAN, loud: 0.85 },
    { wave: 'noise', pitch: [350, 2300, 600], lasts: 0.42, loud: 1.2, swell: 0.18, narrow: 1.8 },
  ],
  /** Then wings. */
  pteranodon: [
    { call: SCREECH, loud: 1.1 },
    ...often([0.45, 0.95, 1.5, 2.1], { wave: 'noise', pitch: [320, 950, 300], lasts: 0.34, loud: 1, swell: 0.14, narrow: 1.4 }),
  ],
  /** He barks as he gets ready, and shrieks as he jumps off a head. */
  velociraptor: [
    { call: BARK, loud: 0.7 },
    { call: BARK, loud: 0.8, at: 0.21 },
    { call: SNARL, loud: 0.8, at: ON_HEAD[1] - 0.1 },
  ],
  /** He takes water in, and then it lands. */
  spinosaurus: [
    { call: RUMBLE, loud: 1 },
    { wave: 'noise', pitch: [500, 1900], lasts: 0.5, loud: 0.5, at: 0.38, swell: 0.15 },
    ...SPLASH.map((part) => ({ ...part, at: (part.at ?? 0) + PUDDLE.when })),
  ],
}

type Other = 'light' | 'go' | 'win' | 'finish' | 'click'

const SOUNDS: Record<Exclude<Moment, 'power'> | Other, Part[]> = {
  ready: tune([[0, 880, 0.12], [0.09, 1320, 0.22]], 0.16),
  /** A whistle that goes round and round, and down. */
  hit: [
    { wave: 'triangle', pitch: [300, 110], lasts: 0.16, loud: 0.6 },
    { wave: 'noise', pitch: [1400, 500], lasts: 0.12, loud: 0.6 },
    { wave: 'sine', pitch: [1150, 380], lasts: 1, loud: 0.26, at: 0.05, wobble: [7, 130] },
  ],
  /** Boing. */
  bonk: [
    { wave: 'triangle', pitch: [170, 420, 260], lasts: 0.5, loud: 0.5, wobble: [19, 55] },
    { wave: 'sine', pitch: [340, 820, 520], lasts: 0.42, loud: 0.2, wobble: [19, 90] },
  ],
  /** Water, and tires that squeal. */
  skid: [...SPLASH, { wave: 'sawtooth', pitch: [980, 1180, 820], lasts: 0.6, loud: 0.11, at: 0.08, swell: 0.06, wobble: [31, 45], dull: 3000 }],
  splash: SPLASH,
  jump: [
    { wave: 'sine', pitch: [330, 1000], lasts: 0.5, loud: 0.28, swell: 0.04 },
    { wave: 'noise', pitch: [500, 1700], lasts: 0.55, loud: 0.3, swell: 0.12 },
  ],
  land: [
    { wave: 'triangle', pitch: [210, 70], lasts: 0.2, loud: 0.7 },
    { wave: 'noise', pitch: [500, 180], lasts: 0.22, loud: 0.6 },
  ],
  /** It sizzles, and every hop hurts a little. */
  burn: [
    { wave: 'noise', pitch: [5200, 3000], lasts: 1, loud: 0.4, narrow: 0.8 },
    ...often([0.02, 0.27, 0.52], { wave: 'triangle', pitch: [620, 1250, 900], lasts: 0.15, loud: 0.3 }),
  ],
  /** Leaves. */
  bump: [
    { wave: 'noise', pitch: [3200, 1400], lasts: 0.3, loud: 0.45, growl: 22 },
    { wave: 'triangle', pitch: [160, 70], lasts: 0.14, loud: 0.5 },
  ],
  light: tune([[0, 440, 0.22]]),
  go: tune([[0, 880, 0.6]], 0.36),
  win: tune([[0, 523, 0.16], [0.14, 659, 0.16], [0.28, 784, 0.16], [0.42, 1047, 0.34], [0.72, 784, 0.16], [0.86, 1047, 0.8], [0.86, 1319, 0.8], [0.86, 659, 0.8]], 0.22),
  finish: tune([[0, 523, 0.2], [0.18, 659, 0.2], [0.36, 784, 0.55], [0.36, 523, 0.55]], 0.26),
  click: [{ wave: 'triangle', pitch: [520, 780], lasts: 0.07, loud: 0.25 }],
}

/** `racer` is who uses the power, for the sound of that. */
export const soundOf = (name: keyof typeof SOUNDS | 'power', racer = ''): Sound => (name === 'power' ? POWERS[racer] : SOUNDS[name])
export type SoundName = Parameters<typeof soundOf>[0]
