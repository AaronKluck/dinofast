import page from '../../index.html?raw'
import { expect, it } from 'vitest'
import { RACERS } from '../racers'
import { COURSES } from './courses'
import { POWERS } from './powers'

it.each(RACERS.map(({ id }) => id))('%s has a power and a picture for its button', (id) => {
  expect(POWERS[id]).toBeDefined()
  expect(page).toContain(`data-power="${id}"`)
})

it.each(COURSES.map(({ id }) => id))('%s has a picture for its button', (id) => expect(page).toContain(`data-course="${id}"`))
