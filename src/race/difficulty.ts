const KEY = 'dinorace-losses'
/** How fast each rival is, compared with the player's best. A clean race wins, and a messy one does not. */
const PACES = [0.945, 0.925, 0.9, 0.87]
/** After every race that was not won, rivals get slower by this much, up to `most` times. */
const EASIER = { step: 0.025, most: 4 }

export const paces = (losses: number): number[] => PACES.map((p) => p - EASIER.step * Math.min(losses, EASIER.most))

/** Races in a row that were not won. Some browsers do not let a page remember things, and then it is always 0. */
export function losses(): number {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export function remember(place: number): void {
  try {
    localStorage.setItem(KEY, String(place === 1 ? 0 : losses() + 1))
  } catch {
    // Nothing to do: the next race is just as hard.
  }
}
