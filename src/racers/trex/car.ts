import { BoxGeometry, Group, type BufferGeometry, type Color } from 'three'
import { box, either, mirror, type Field, type Point } from '../../sculpt/fields'
import { cylinders, engineBlock, exhaust } from '../parts/engine'
import { carMaterials, type Plain } from '../parts/materials'
import { aim, both, crossbar, egg, join, pipe, rod } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import type { Axle } from '../racer'

export const REAR: Axle = { x: -0.74, z: 1.0, r: 0.74, w: 0.42 }
export const FRONT: Axle = { x: 1.02, z: 0.72, r: 0.35, w: 0.24 }
/** The two plates above the rear axle. `y` is the top, where the feet go. */
export const PLATE = { x: -0.22, y: 0.97, z: 0.5, long: 0.44, wide: 0.19 }
/** The front axle arches up to here, where the hands go. */
export const GRIP = { x: 0.86, y: 1.06, z: 0.33 }
const ENGINE: Point = [0.12, 0.76, 0]
const RAIL_Z = 0.2

/** What the car hides from the light, for shading the dino. */
export const carField: Field = mirror(
  either(
    box([REAR.x, REAR.r, REAR.z], [REAR.r * 0.85, REAR.r * 0.85, REAR.w / 2], 0.1),
    box([PLATE.x, PLATE.y - 0.04, PLATE.z], [PLATE.long, 0.04, PLATE.wide], 0.02),
  ),
)

export interface Car {
  group: Group
  /** Turning this around z lifts the front wheels, because its middle is the rear axle. */
  wheelie: Group
  /** The part of the wheelie that riders go in, measured from the ground again. */
  seat: Group
  paint: { color: Color }
  /** The tires, which can glow. */
  rubber: Plain
  roll: Roll
}

export function buildCar(full: boolean): Car {
  const [group, wheelie, seat] = [new Group(), new Group(), new Group()]
  wheelie.position.set(REAR.x, REAR.r, 0)
  seat.position.copy(wheelie.position).negate()
  group.add(wheelie.add(seat))
  const use = carMaterials(full)
  join(seat, use.paint, [...rails(full), ...plateEdges()], full)
  join(seat, use.steel, [...rearAxle(full), ...plates(full), ...engineBlock(ENGINE, full)], full)
  join(seat, use.chrome, [frontAxle(full), ...cylinders(ENGINE, full), ...exhausts(full)], full)
  const rolls = [addWheels(group, REAR, use, full), addWheels(seat, FRONT, use, full)]
  return { group, wheelie, seat, paint: use.paint, rubber: use.rubber, roll: (distance) => rolls.forEach((roll) => roll(distance)) }
}

/** Two long rails from behind the rear axle up to the front one, tied together, with arms that hold the plates. */
function rails(full: boolean): BufferGeometry[] {
  const under = PLATE.y - 0.06
  const pair = (side: number) => [
    pipe([[-1.2, 0.86, RAIL_Z * side], [REAR.x, 0.73, RAIL_Z * side], [0.2, 0.62, RAIL_Z * side], [0.66, 0.74, 0.18 * side], [GRIP.x, GRIP.y - 0.02, 0.16 * side]], 0.045, full),
    pipe([[0.12, 0.63, RAIL_Z * side], [0.14, 0.76, 0.4 * side], [0.1, under, PLATE.z * side]], 0.034, full),
    pipe([[-1.1, 0.82, RAIL_Z * side], [-0.95, 0.86, 0.38 * side], [-0.6, under, PLATE.z * side]], 0.034, full),
  ]
  const ties = [[-1.18, 0.855], [0.2, 0.62], [0.65, 0.735]].map(([x, y]) => crossbar(x, y, 0.035, RAIL_Z * 2, full))
  return [...pair(-1), ...pair(1), ...ties]
}

/** Raised edges at the front and back of each plate. */
const plateEdges = (): BufferGeometry[] =>
  both([PLATE.x, PLATE.y, PLATE.z]).flatMap(([x, y, z]) => [
    new BoxGeometry(0.05, 0.1, PLATE.wide * 2 + 0.04).translate(x + PLATE.long, y - 0.018, z),
    new BoxGeometry(0.05, 0.07, PLATE.wide * 2 + 0.04).translate(x - PLATE.long, y - 0.03, z),
  ])

const rearAxle = (full: boolean): BufferGeometry[] => [
  crossbar(REAR.x, REAR.r, 0.062, REAR.z * 2, full),
  egg([0.17, 0.17, 0.136], full).translate(REAR.x, REAR.r, 0),
]

const plates = (full: boolean): BufferGeometry[] => both([PLATE.x, PLATE.y, PLATE.z]).flatMap((at) => plate(at, full))

/** A flat plate with ridges across it, on two posts that lean forward from the axle. */
function plate([x, y, z]: Point, full: boolean): BufferGeometry[] {
  const ridge = (i: number) => new BoxGeometry(0.022, 0.014, PLATE.wide * 1.75).translate(x - PLATE.long + 0.1 + i * 0.095, y - 0.004, z)
  const rise = y - REAR.r
  const post = (across: number) =>
    aim(rod(0.036, Math.hypot(0.2, rise), full), [REAR.x + 0.1, REAR.r + rise / 2 - 0.03, z + across], [0.2, rise, 0])
  return [new BoxGeometry(PLATE.long * 2, 0.045, PLATE.wide * 2).translate(x, y - 0.03, z), ...Array.from({ length: 8 }, (_, i) => ridge(i)), post(-0.1), post(0.1)]
}

/** Up from each front wheel and across, like handlebars. */
function frontAxle(full: boolean): BufferGeometry {
  const half: Point[] = [[FRONT.x, FRONT.r, FRONT.z - FRONT.w * 0.3], [FRONT.x, FRONT.r + 0.02, 0.55], [0.97, 0.66, 0.5], [GRIP.x + 0.01, GRIP.y - 0.05, 0.47], [GRIP.x, GRIP.y, 0.38]]
  const left = half.map((p) => both(p)[0])
  return pipe([...left, [GRIP.x, GRIP.y, 0], ...half.reverse()], 0.042, full, 0.4)
}

const exhausts = (full: boolean): BufferGeometry[] =>
  [-1, 1].flatMap((side) => exhaust([[0.12, 0.76, 0.12 * side], [0.02, 0.62, 0.27 * side], [-0.35, 0.52, 0.32 * side], [-0.95, 0.5, 0.33 * side], [-1.42, 0.68, 0.36 * side]], full))
