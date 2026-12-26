import { expect, it } from 'vitest'
import * as CALLS from './calls'

it.each(Object.entries(CALLS))('has the %s inside the script, so that it works offline', (_, call) => {
  expect(call).toMatch(/^data:audio\/mpeg;base64,/)
})

it('keeps the game small', () => expect(Object.values(CALLS).join('').length).toBeLessThan(300_000))
