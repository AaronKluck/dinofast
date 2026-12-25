import { BoxGeometry, Group, type BufferGeometry, type Color } from 'three'
import { box, either, type Field, type Point } from '../../sculpt/fields'
import { cylinders, engineBlock, exhaust } from '../parts/engine'
import { carMaterials, type Plain } from '../parts/materials'
import { both, coil, crossbar, egg, join, lathe, pipe, rod } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import type { Axle } from '../racer'

/** Fat wheels at the back and thin ones far out in front, like a dragster. */
export const REAR: Axle = { x: -0.98, z: 0.84, r: 0.62, w: 0.48 }
export const FRONT: Axle = { x: 1.66, z: 0.6, r: 0.27, w: 0.13 }
/** The board to stand on. `y` is its top. */
export const DECK = { x: 0.06, y: 0.8, long: 0.46, wide: 0.42 }
export const GRIP = { x: 0.8, y: 1.26, z: 0.3 }
/** Where the jumping spring hangs from, and how long it is when it is squeezed together. */
export const SPRING = { x: 0.32, y: 0.62, r: 0.17, short: 0.42 }
const ENGINE: Point = [-0.86, 0.9, 0]
const PIPE_END: Point = [-1.5, 0.86, 0.3]
export const NOZZLE: Point = [PIPE_END[0] - 0.18, PIPE_END[1] + 0.08, PIPE_END[2]]

/** What the car hides from the light, for shading the dino. */
export const carField: Field = either(
  box([DECK.x, DECK.y - 0.03, 0], [DECK.long, 0.03, DECK.wide], 0.02),
  box([ENGINE[0], ENGINE[1], 0], [0.24, 0.2, 0.2], 0.05),
)

export interface Car {
  /** Everything that jumps: the car, and the riders that go in here. */
  body: Group
  paint: { color: Color }
  /** The tires, which can glow. */
  rubber: Plain
  roll: Roll
  /** Makes the jumping spring this much longer than when it is squeezed together. */
  stretch(extra: number): void
}

export function buildCar(full: boolean): Car {
  const [body, spring, foot] = [new Group(), new Group(), new Group()]
  const use = carMaterials(full)
  join(body, use.paint, [...rails(full), nose(full), ...deckEdges()], full)
  join(body, use.steel, [...deck(), ...engineBlock(ENGINE, full), ...axles(full), springCap(full)], full)
  join(body, use.chrome, [handlebar(full), ...cylinders(ENGINE, full), ...exhausts(full)], full)
  for (const part of [spring, foot]) part.position.set(SPRING.x, SPRING.y, 0)
  join(spring, use.chrome, [coil(SPRING.r, 1, 6, 0.036, full).translate(0, -1, 0)], full)
  join(foot, use.paint, [pad(full)], full)
  body.add(spring, foot)
  const rolls = [REAR, FRONT].map((axle) => addWheels(body, axle, use, full))
  return {
    body,
    paint: use.paint,
    rubber: use.rubber,
    roll: (distance) => rolls.forEach((roll) => roll(distance)),
    stretch(extra) {
      spring.scale.y = SPRING.short + extra
      foot.position.y = SPRING.y - SPRING.short - extra
    },
  }
}

/** Two long, low rails that come together at the front, and two higher ones that hold the deck. */
function rails(full: boolean): BufferGeometry[] {
  const pair = both([0, 0, 1]).flatMap(([, , side]) => [
    pipe([[-1.32, 0.7, 0.2 * side], [REAR.x, 0.62, 0.22 * side], [0.3, 0.56, 0.26 * side], [1.1, 0.42, 0.18 * side], [1.78, 0.31, 0.09 * side]], 0.042, full),
    pipe([[-1.1, 0.7, 0.21 * side], [-0.55, 0.76, 0.3 * side], [0.5, 0.75, 0.3 * side], [1.05, 0.44, 0.18 * side]], 0.032, full),
  ])
  const ties = [[-1.3, 0.7, 0.2], [0.75, 0.5, 0.22], [1.25, 0.4, 0.16]].map(([x, y, z]) => crossbar(x, y, 0.03, z * 2, full))
  return [...pair, ...ties]
}

const nose = (full: boolean): BufferGeometry => egg([0.42, 0.1, 0.15], full).rotateZ(-0.16).translate(1.66, 0.38, 0)

/** A flat board with ridges across it. */
const deck = (): BufferGeometry[] => [
  new BoxGeometry(DECK.long * 2, 0.045, DECK.wide * 2).translate(DECK.x, DECK.y - 0.028, 0),
  ...[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((i) => new BoxGeometry(0.022, 0.014, DECK.wide * 1.85).translate(DECK.x + i * 0.104, DECK.y - 0.004, 0)),
]

/** Raised edges at the front and back. */
const deckEdges = (): BufferGeometry[] =>
  [-1, 1].map((end) => new BoxGeometry(0.05, 0.09, DECK.wide * 2 + 0.04).translate(DECK.x + end * DECK.long, DECK.y - 0.02, 0))

const axles = (full: boolean): BufferGeometry[] => [
  crossbar(REAR.x, REAR.r, 0.06, REAR.z * 2, full),
  egg([0.16, 0.16, 0.14], full).translate(REAR.x, REAR.r, 0),
  crossbar(FRONT.x, FRONT.r, 0.03, FRONT.z * 2, full),
]

/** The cup that the spring hangs from. */
const springCap = (full: boolean): BufferGeometry => rod(SPRING.r + 0.06, 0.07, full).translate(SPRING.x, SPRING.y + 0.03, 0)

/** The round foot at the end of the spring. Its top is at 0. */
const pad = (full: boolean): BufferGeometry =>
  lathe([[0.0001, -0.1], [0.24, -0.1], [0.27, -0.07], [0.27, -0.03], [0.2, 0], [0.0001, 0]], full ? 32 : 14)

/** Up from the frame, and out to both sides. */
function handlebar(full: boolean): BufferGeometry {
  const { x, y, z } = GRIP
  const half: Point[] = [[1.02, 0.46, 0.17], [0.94, 0.85, 0.14], [x + 0.03, y - 0.04, 0.17], [x, y, z - 0.06], [x - 0.02, y, z + 0.13]]
  const [left, right] = [0, 1].map((side) => half.map((p) => both(p)[side]))
  return pipe([...left.reverse(), ...right], 0.034, full, 0.4)
}

const exhausts = (full: boolean): BufferGeometry[] =>
  both(PIPE_END).flatMap((end) => {
    const side = Math.sign(end[2])
    return exhaust([[-0.8, 0.92, 0.13 * side], [-0.84, 0.88, 0.32 * side], [-1.15, 0.82, 0.34 * side], end], full)
  })
