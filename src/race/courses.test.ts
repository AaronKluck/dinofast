import { describe, expect, it } from 'vitest'
import { THROUGH } from './course/landmarks'
import { COURSES } from './courses'
import { WALL } from './track'

describe.each(COURSES.map(({ id, track }) => [id, track] as const))('the %s track', (id, track) => {
  const lap = Array.from({ length: Math.floor(track.length) }, (_, i) => i)

  it('takes about half a minute for a lap', () => {
    expect(track.length / 23).toBeGreaterThan(25)
    expect(track.length / 23).toBeLessThan(36)
  })

  it('has no bends that are too sharp', () => {
    for (const at of lap) expect(Math.abs(track.at(at).bend)).toBeLessThan(0.08)
  })

  it('is almost straight where the cars line up', () => {
    for (let at = -22; at < 25; at++) expect(Math.abs(track.at(at).bend)).toBeLessThan(0.008)
  })

  it('goes straight through its arches, so that they do not stand on the road', () => {
    for (const [part] of THROUGH[id]) {
      for (let d = -12; d <= 12; d++) expect(Math.abs(track.at(part * track.length + d).bend)).toBeLessThan(0.026)
    }
  })

  it('has room between its parts for bushes and trees', () => {
    const spots = lap.filter((at) => at % 4 === 0).map((at) => ({ at, ...track.at(at) }))
    for (const a of spots) {
      for (const b of spots) {
        const apart = Math.min(Math.abs(a.at - b.at), track.length - Math.abs(a.at - b.at))
        if (apart > 75) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(WALL * 2 + 17)
      }
    }
  })
})
