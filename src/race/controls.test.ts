import { expect, it } from 'vitest'
import { sideOf } from './controls'

/** The page on the tablet, in the browser of a child. */
const TABLET = [1006, 401] as const
const MIDDLE = 503

it('steers towards the side where the finger is', () => {
  expect(sideOf(100, ...TABLET)).toBe(-1)
  expect(sideOf(900, ...TABLET)).toBe(1)
})

it('goes straight while a finger wobbles on the racer', () => {
  for (let x = MIDDLE - 25; x <= MIDDLE + 25; x++) expect(sideOf(x, ...TABLET)).toBe(0)
})

it('steers again at the wheels', () => {
  expect(sideOf(MIDDLE - 35, ...TABLET)).toBe(-1)
  expect(sideOf(MIDDLE + 35, ...TABLET)).toBe(1)
})

it('leaves most of an upright page for steering', () => {
  expect(sideOf(165, 400, 900)).toBe(-1)
  expect(sideOf(200, 400, 900)).toBe(0)
  expect(sideOf(235, 400, 900)).toBe(1)
})
