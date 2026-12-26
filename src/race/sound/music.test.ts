import { describe, expect, it } from 'vitest'
import { COURSES } from '../courses'
import { Field, LAPS } from '../field'
import { nextBeat, TUNES } from './music'
import { tuneFor } from './soundtrack'

describe('the tune', () => {
  const [{ track }] = COURSES
  const field = new Field(track, [])
  const at = (laps: number, sinceGo = 9) => {
    field.player.car.distance = laps * track.length
    return tuneFor({ field, stage: 'race', sinceGo })
  }

  it('waits for the green light', () => {
    expect(at(0, -0.1)).toBeUndefined()
    expect(at(0, 0)).toBe('race')
  })
  it('is faster in the last lap', () => {
    expect(at(LAPS - 1.01)).toBe('race')
    expect(at(LAPS - 1)).toBe('final')
  })
  it('stops before and after a race', () => {
    expect(tuneFor({ field, stage: 'start', sinceGo: Infinity })).toBeUndefined()
    expect(tuneFor({ field, stage: 'finish', sinceGo: Infinity })).toBeUndefined()
  })
})

describe('the next beat', () => {
  const { beat } = TUNES.race
  const playing = { tune: 'race', since: 10, from: 0 } as const

  it('is the first one until it was played', () => expect(nextBeat(9, playing)).toEqual({ at: 10, beat: 0 }))
  it('comes less than one beat later, on the grid', () => {
    const next = nextBeat(10 + 6.5 * beat, playing)
    expect(next.beat).toBe(7)
    expect(next.at).toBeCloseTo(10 + 7 * beat)
  })
  it('starts over at the end of the tune', () => expect(nextBeat(10 + 199.5 * beat, playing).beat).toBe(0))
  it('counts from the beat that it took over with', () => expect(nextBeat(10 + 0.5 * beat, { ...playing, from: 40 }).beat).toBe(41))
})

it.each(Object.entries(TUNES))('the recording for "%s" is as long as 200 beats and what it has too much', (_, { recording, beat }) => {
  const bytes = atob(recording.slice(recording.indexOf(',') + 1)).length
  expect((bytes * 8) / 64_000).toBeCloseTo(200 * beat + 0.5, 0)
})
