import { dice } from '../../world/random'

type Rgb = [number, number, number]

/** One dot of a pattern of cells. */
export interface Dot {
  /** 0 on the line between two cells, and about 1 in the middle of one. */
  inside: number
  /** How far the middle of its cell is, in cells. */
  away: number
  /** Another number from 0 to 1 for every cell, and for every line between two cells. */
  luck: number
  line: number
}

/** Paints a pattern of random cells, such as stones or cracked earth, that repeats without a seam. `color` may leave a dot as it is. */
export function paintCells(c: CanvasRenderingContext2D, across: number, seed: number, color: (dot: Dot) => [...Rgb, alpha: number]): void {
  const size = c.canvas.width
  const middles = scatter(across, seed)
  const picture = c.getImageData(0, 0, size, size)
  for (let i = 0; i < size * size; i++) {
    const [r, g, b, alpha] = color(dotAt((i % size) / size, Math.floor(i / size) / size, across, middles))
    ;[r, g, b].forEach((value, k) => (picture.data[i * 4 + k] += (value - picture.data[i * 4 + k]) * alpha))
  }
  c.putImageData(picture, 0, 0)
}

interface Middle {
  x: number
  y: number
  luck: number
}

/** One middle somewhere in each square of a grid. */
function scatter(across: number, seed: number): Middle[] {
  const random = dice(seed)
  return Array.from({ length: across * across }, () => ({ x: 0.1 + random() * 0.8, y: 0.1 + random() * 0.8, luck: random() }))
}

/** Compares the distances to the two nearest middles. On a line, they are the same. */
function dotAt(u: number, v: number, across: number, middles: Middle[]): Dot {
  const [x, y] = [u * across, v * across]
  let [first, second, luck, other] = [9, 9, 0, 0]
  for (let row = Math.floor(y) - 1; row <= y + 1; row++) {
    for (let column = Math.floor(x) - 1; column <= x + 1; column++) {
      const middle = middles[((row + across) % across) * across + ((column + across) % across)]
      const away = Math.sqrt((column + middle.x - x) ** 2 + (row + middle.y - y) ** 2)
      if (away < first) [second, first, other, luck] = [first, away, luck, middle.luck]
      else if (away < second) [second, other] = [away, middle.luck]
    }
  }
  return { inside: Math.min(1, (second - first) * 1.6), away: first, luck, line: (luck + other) % 1 }
}
