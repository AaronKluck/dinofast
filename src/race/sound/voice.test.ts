import { describe, expect, it } from 'vitest'
import * as CALLS from './calls'
import { RATE, voice, type Call } from './voice'

const energy = (samples: Float32Array) => samples.reduce((sum, sample) => sum + sample ** 2, 0)

/** Which part of a sound is higher than about this pitch. */
function above(samples: Float32Array, pitch: number): number {
  let low = 0
  const follow = 1 - Math.exp((-2 * Math.PI * pitch) / RATE)
  return energy(samples.map((sample) => sample - (low += (sample - low) * follow))) / energy(samples)
}

describe.each(Object.entries(CALLS))('the %s', (_, call) => {
  const samples = voice(call)

  it('is loud, but not too loud', () => {
    const most = samples.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
    expect(most).toBeGreaterThan(0.8)
    expect(most).toBeLessThanOrEqual(0.96)
  })

  it('starts and ends in silence', () => {
    expect(Math.abs(samples[0])).toBeLessThan(0.01)
    expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.01)
  })

  it('can be heard on small speakers, which leave out everything deep', () => {
    expect(above(samples, 300)).toBeGreaterThan(0.3)
  })
})

it('makes big animals sound deeper than small ones', () => {
  const [roar, snarl, screech] = [CALLS.ROAR, CALLS.SNARL, CALLS.SCREECH].map((call) => above(voice(call), 700))
  expect(roar).toBeLessThan(snarl)
  expect(snarl).toBeLessThan(screech)
})

it('repeats itself in a song, and hardly in a roar', () => {
  /** How much each swing of the vocal cords looks like the one before, up to 1. */
  const alike = (call: Partial<Call>) => {
    const samples = voice({ ...CALLS.ROAR, pitch: [110, 110], open: [0.8, 0.8], loud: [1, 1], tremble: undefined, ...call }).slice(RATE * 0.5, RATE)
    const swing = Math.round(RATE / 110)
    const later = samples.slice(swing)
    return later.reduce((sum, sample, i) => sum + sample * samples[i], 0) / energy(later)
  }
  expect(alike({ rough: 0, breath: 0 })).toBeGreaterThan(0.8)
  expect(alike({})).toBeLessThan(0.5)
})
