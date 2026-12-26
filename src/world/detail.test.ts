import { expect, it } from 'vitest'
import { chooseDetail, nameOf } from './detail'

const chosen = (asked: string, computer: boolean) => nameOf(chooseDetail(new URLSearchParams(asked), computer))

it('draws everything on computers, and what is worth it on tablets', () => {
  expect(chosen('', true)).toBe('full')
  expect(chosen('speed', false)).toBe('shadows+sharp')
})

it('does what the address asks', () => {
  expect(chosen('light', true)).toBe('light')
  expect(chosen('full', false)).toBe('full')
  expect(chosen('speed&sharp&racers', false)).toBe('racers+sharp')
  expect(chosen('racers', true)).toBe('racers')
})
