/** The parts of the picture that can have more detail, at a price: `shadows` that move along, finely shaped shiny `racers` and `scenery`, and a `sharp` picture. */
const PARTS = ['shadows', 'racers', 'scenery', 'sharp'] as const

/** Which parts get all their detail. */
export type Detail = Record<(typeof PARTS)[number], boolean>

const pick = (wanted: (part: keyof Detail) => boolean): Detail => Object.fromEntries(PARTS.map((part) => [part, wanted(part)])) as Detail

/** Everything, or nothing. */
export const all = (full: boolean): Detail => pick(() => full)

/** What a Fire tablet draws at 60 frames per second. More scenery slows it down, and fine racers take it 20 seconds to build. */
const TABLET: Detail = { shadows: true, racers: false, scenery: false, sharp: true }

/** Computers can draw everything. `asked` is what comes after the question mark in the address: `light`, `full`, or the names of parts. */
export function chooseDetail(asked: URLSearchParams, computer: boolean): Detail {
  if (asked.has('full')) return all(true)
  if (asked.has('light')) return all(false)
  if (PARTS.some((part) => asked.has(part))) return pick((part) => asked.has(part))
  return computer ? all(true) : TABLET
}

export function nameOf(detail: Detail): string {
  const on = PARTS.filter((part) => detail[part])
  return on.length === PARTS.length ? 'full' : on.join('+') || 'light'
}
