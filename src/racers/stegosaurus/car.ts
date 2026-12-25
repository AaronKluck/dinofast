import { BoxGeometry, Group, type BufferGeometry, type Color, type Object3D } from 'three'
import { egg as eggField, type Field, type Point } from '../../sculpt/fields'
import { cylinders, engineBlock, exhaust } from '../parts/engine'
import { carMaterials, tinted, type Plain } from '../parts/materials'
import { both, crossbar, egg, join, lathe, pipe, rod, tint } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import { log, rope } from '../parts/wood'
import type { Axle } from '../racer'

export const REAR: Axle = { x: -1.1, z: 0.98, r: 0.48, w: 0.44 }
export const FRONT: Axle = { x: 1.12, z: 0.95, r: 0.41, w: 0.36 }
/** The round floor that the dino stands on. It turns around its middle, which is at x = 0. `y` is the top. */
export const TABLE = { y: 0.98, r: 0.92 }
/** The outline of the ring around it, as [distance from its edge, height above the top]. */
const HOOP = [[-0.03, -0.075], [0.025, -0.07], [0.035, 0.03], [0.01, 0.045], [-0.025, 0.03], [-0.03, -0.075]]
const PLANKS = 11
const PLANK_COLORS = ['#b98046', '#a56d38', '#c48d52']
/** The big gear under the floor, and the small one that the engine turns it with. */
const GEAR = { y: 0.875, r: 0.5, teeth: 30 }
const PINION = { r: 0.11, teeth: 8 }
const ENGINE: Point = [0.68, 0.53, 0]
const BEAM = { y: 0.42, z: 0.34, r: 0.1, half: 1.42 }
/** Where the short tree trunks cross under the long ones. */
const CROSSINGS = [-1.24, 1.26]

/** What the car hides from the light, for shading the dino. */
export const carField: Field = eggField([0, TABLE.y - 0.06, 0], TABLE.r, 0.06, TABLE.r)

export interface Car {
  group: Group
  /** Riders go in here, measured from the ground. It turns with the floor. */
  seat: Group
  paint: { color: Color }
  /** The tires, which can glow. */
  rubber: Plain
  roll: Roll
  /** Turns the floor. The back of it goes to the right if the angle is positive. */
  turn(angle: number): void
}

export function buildCar(full: boolean): Car {
  const [group, seat, pinion] = [new Group(), new Group(), new Group()]
  pinion.position.set(GEAR.r + PINION.r, 0, 0)
  group.add(seat, pinion)
  const use = carMaterials(full)
  join(seat, tinted(full, 0.8), [...planks(), underfloor(full)], full)
  join(seat, use.paint, [hoop(full)], full)
  join(seat, use.steel, gear(GEAR.r, GEAR.teeth, full), full)
  join(pinion, use.steel, gear(PINION.r, PINION.teeth, full), full)
  addChassis(group, use, full)
  const rolls = [REAR, FRONT].map((axle) => addWheels(group, axle, use, full))
  return {
    group,
    seat,
    paint: use.paint,
    rubber: use.rubber,
    roll: (distance) => rolls.forEach((roll) => roll(distance)),
    turn(angle) {
      seat.rotation.y = angle
      pinion.rotation.y = (-angle * GEAR.r) / PINION.r
    },
  }
}

/** Boards across the floor, each as long as the circle is wide there. */
function planks(): BufferGeometry[] {
  const wide = (TABLE.r * 2) / PLANKS
  return Array.from({ length: PLANKS }, (_, i) => {
    const z = (i - (PLANKS - 1) / 2) * wide
    const long = 2 * Math.sqrt(TABLE.r ** 2 - (Math.abs(z) + wide * 0.46) ** 2)
    const board = new BoxGeometry(long, 0.05, wide * 0.93).translate(0, TABLE.y - 0.025, z)
    return tint(board, PLANK_COLORS[i % PLANK_COLORS.length])
  })
}

/** Fills the gaps at the ends of the boards. */
const underfloor = (full: boolean) => tint(rod(TABLE.r - 0.01, 0.03, full, full ? 72 : 26), PLANK_COLORS[1]).translate(0, TABLE.y - 0.03, 0)

/** The painted ring around the floor. */
const hoop = (full: boolean): BufferGeometry =>
  lathe(HOOP.map(([out, up]) => [TABLE.r + out, TABLE.y + up]), full ? 72 : 26)

function gear(r: number, teeth: number, full: boolean): BufferGeometry[] {
  const tooth = (i: number) => new BoxGeometry(0.07, 0.055, ((Math.PI * 2 * r) / teeth) * 0.5).translate(r, 0, 0).rotateY((i / teeth) * Math.PI * 2)
  return [rod(r, 0.05, full), ...Array.from({ length: teeth }, (_, i) => tooth(i))].map((part) => part.translate(0, GEAR.y, 0))
}

function addChassis(to: Object3D, use: ReturnType<typeof carMaterials>, full: boolean): void {
  join(to, tinted(full, 0.85), raft(full), full)
  join(to, use.paint, braces(full), full)
  join(to, use.steel, [...axles(full), ...post(full), ...engineBlock(ENGINE, full)], full)
  join(to, use.chrome, [...cylinders(ENGINE, full), ...exhausts(full)], full)
}

/** Two long tree trunks on top of two short ones, tied together with rope. */
function raft(full: boolean): BufferGeometry[] {
  const { y, z, r, half } = BEAM
  const long = both([0, y, z]).flatMap((at) => log(r, half, full).map((part) => part.rotateY(Math.PI / 2).translate(...at)))
  const crossed = CROSSINGS.flatMap((x) => log(r * 0.9, 0.62, full).map((part) => part.translate(x, y - r * 1.7, 0)))
  const knots = CROSSINGS.flatMap((x) => both([x, y - r * 0.85, z]))
  const ropes = knots.flatMap((at) => rope(r * 1.95, full).map((loop) => loop.scale(0.62, 1, 1).rotateY(Math.PI / 2).translate(...at)))
  return [...long, ...crossed, ...ropes]
}

/** Four legs that hold up the middle of the floor. */
const braces = (full: boolean): BufferGeometry[] =>
  [-1, 1].flatMap((end) => [-1, 1].map((side) =>
    pipe([[0.55 * end, BEAM.y + 0.06, BEAM.z * side], [0.34 * end, 0.68, 0.255 * side], [0.12 * end, 0.8, 0.085 * side]], 0.036, full)))

const post = (full: boolean): BufferGeometry[] => [rod(0.13, 0.2, full).translate(0, 0.77, 0), rod(0.2, 0.05, full).translate(0, 0.7, 0)]

const axles = (full: boolean): BufferGeometry[] => [
  ...[REAR, FRONT].map(({ x, r, z }) => crossbar(x, r, 0.055, z * 2, full)),
  egg([0.14, 0.14, 0.13], full).translate(REAR.x, REAR.r, 0),
  rod(0.03, GEAR.y - ENGINE[1], full).translate(GEAR.r + PINION.r, (GEAR.y + ENGINE[1]) / 2, 0),
]

const exhausts = (full: boolean): BufferGeometry[] =>
  [-1, 1].flatMap((side) => exhaust([[0.68, 0.56, 0.12 * side], [0.6, 0.6, 0.35 * side], [0.42, 0.6, 0.56 * side], [0, 0.58, 0.6 * side], [-0.42, 0.62, 0.62 * side]], full))
