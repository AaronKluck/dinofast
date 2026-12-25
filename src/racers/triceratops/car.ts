import { Group, TorusGeometry, type BufferGeometry, type Color, type Object3D } from 'three'
import { box, either, egg as eggField, mirror, type Field, type Point } from '../../sculpt/fields'
import { cylinders, engineBlock, exhaust } from '../parts/engine'
import { carMaterials, tinted, type CarMaterials } from '../parts/materials'
import { both, coil, crossbar, egg, join, lathe, pipe, place, rod, tint } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import type { Axle } from '../racer'

export const REAR: Axle = { x: -1.05, z: 0.98, r: 0.5, w: 0.4 }
export const FRONT: Axle = { x: 0.98, z: 0.98, r: 0.44, w: 0.38 }
/** There is a round pan under each foot. `y` is its bottom, where the feet stand. */
export const PAN = { front: 0.56, back: -0.64, y: 0.97, z: 0.45, r: 0.28 }
/** The deck pitches around this point. */
const PIVOT: Point = [-0.04, PAN.y - 0.05, 0]
const ENGINE: Point = [-0.1, 0.6, 0]
const RAIL = { y: 0.42, z: 0.26 }
const LOG = { x: 1.5, y: 0.4, r: 0.125, half: 0.74 }
const SPRING = { from: 0.5, tall: PAN.y - 0.06 - 0.5 }
const PIPE_END: Point = [-1.5, 0.66, 0.33]

/** What the car hides from the light, for shading the dino. */
export const carField: Field = mirror(
  either(
    eggField([PAN.front, PAN.y - 0.05, PAN.z], PAN.r, 0.05, PAN.r),
    eggField([PAN.back, PAN.y - 0.05, PAN.z], PAN.r, 0.05, PAN.r),
    box([REAR.x, REAR.r, REAR.z], [REAR.r * 0.85, REAR.r * 0.85, REAR.w / 2], 0.1),
    box([FRONT.x, FRONT.r, FRONT.z], [FRONT.r * 0.85, FRONT.r * 0.85, FRONT.w / 2], 0.1),
  ),
)

export interface Car {
  group: Group
  /** Riders go in here, measured from the ground. It pitches with the deck. */
  seat: Group
  paint: { color: Color }
  roll: Roll
  /** Pitches the deck on its springs, front end up if positive. */
  tilt(angle: number): void
}

export function buildCar(full: boolean): Car {
  const [group, deck, seat] = [new Group(), new Group(), new Group()]
  deck.position.set(...PIVOT)
  seat.position.copy(deck.position).negate()
  group.add(deck.add(seat))
  const use = carMaterials(full)
  join(seat, use.paint, [...deckFrame(full), ...pans(panRim, full)], full)
  join(seat, use.steel, pans(panFloor, full), full)
  join(group, use.paint, chassis(full), full)
  join(group, use.steel, [...axles(full), ...engineBlock(ENGINE, full)], full)
  join(group, use.chrome, [...cylinders(ENGINE, full), ...exhausts(full), ...struts(full)], full)
  join(group, tinted(full, 0.85), log(full), full)
  const springs = [PAN.back, PAN.front].map((x) => addSprings(group, x, use, full))
  const rolls = [REAR, FRONT].map((axle) => addWheels(group, axle, use, full))
  return {
    group,
    seat,
    paint: use.paint,
    roll: (distance) => rolls.forEach((roll) => roll(distance)),
    tilt(angle) {
      deck.rotation.z = angle
      for (const { spring, x } of springs) spring.scale.y = 1 + (Math.sin(angle) * (x - PIVOT[0])) / SPRING.tall
    },
  }
}

/** Where the fire comes out during the charge, on the right side. */
export const NOZZLE: Point = [PIPE_END[0] - 0.24, PIPE_END[1] + 0.1, PIPE_END[2]]

const pans = (make: (full: boolean) => BufferGeometry, full: boolean): BufferGeometry[] =>
  [PAN.front, PAN.back].flatMap((x) => both([x, PAN.y, PAN.z]).map((at) => make(full).translate(...at)))

const panFloor = (full: boolean) =>
  lathe([[0.0001, -0.05], [PAN.r * 0.9, -0.05], [PAN.r * 0.96, 0], [0.0001, 0]], full ? 32 : 14)
const panRim = (full: boolean) =>
  lathe([[PAN.r * 0.9, -0.055], [PAN.r + 0.02, -0.03], [PAN.r + 0.03, 0.045], [PAN.r + 0.005, 0.055], [PAN.r - 0.02, 0.04], [PAN.r - 0.03, 0]], full ? 32 : 14)

/** Ties the four pans together. */
function deckFrame(full: boolean): BufferGeometry[] {
  const y = PAN.y - 0.045
  const side = (z: number) => pipe([[PAN.back, y, z], [-0.3, y - 0.03, z], [0.2, y - 0.03, z], [PAN.front, y, z]], 0.04, full)
  return [side(PAN.z), side(-PAN.z), crossbar(PAN.front, y, 0.036, PAN.z * 2, full), crossbar(PAN.back, y, 0.036, PAN.z * 2, full)]
}

/** Two rails that bend up at the front to carry the log, and the arms under the springs. */
function chassis(full: boolean): BufferGeometry[] {
  const rail = (z: number) =>
    pipe([[-1.32, RAIL.y + 0.1, z], [REAR.x, RAIL.y, z], [-0.3, RAIL.y - 0.05, z], [0.5, RAIL.y - 0.05, z], [FRONT.x, RAIL.y - 0.03, z], [LOG.x - 0.02, LOG.y, z]], 0.048, full)
  const arms = [PAN.front, PAN.back].map((x) => crossbar(x, SPRING.from - 0.06, 0.042, PAN.z * 2 + 0.18, full))
  return [rail(RAIL.z), rail(-RAIL.z), ...arms, crossbar(-1.3, RAIL.y + 0.095, 0.04, RAIL.z * 2, full)]
}

const axles = (full: boolean): BufferGeometry[] => [
  ...[REAR, FRONT].map(({ x, r, z }) => crossbar(x, r, 0.055, z * 2, full)),
  egg([0.15, 0.15, 0.13], full).translate(REAR.x, REAR.r, 0),
  ...springEnds(full),
]

const springEnds = (full: boolean): BufferGeometry[] =>
  [PAN.front, PAN.back].flatMap((x) => both([x, SPRING.from - 0.015, PAN.z]).map((at) => rod(0.13, 0.035, full).translate(...at)))

/** The shiny rod inside each spring. It slides up into the pan, so its top never shows. */
const struts = (full: boolean): BufferGeometry[] =>
  [PAN.front, PAN.back].flatMap((x) => both([x, SPRING.from + SPRING.tall * 0.4, PAN.z]).map((at) => rod(0.042, SPRING.tall * 0.8, full).translate(...at)))

function addSprings(to: Object3D, x: number, use: CarMaterials, full: boolean) {
  const pair = both([0, 0, PAN.z]).map((at) => coil(0.095, SPRING.tall, 4, 0.02, full).translate(...at))
  const spring = join(to, use.chrome, pair, full)
  spring.position.set(x, SPRING.from, 0)
  return { spring, x }
}

const exhausts = (full: boolean): BufferGeometry[] =>
  [-1, 1].flatMap((side) => exhaust([[-0.1, 0.6, 0.12 * side], [-0.25, 0.56, 0.2 * side], [-0.7, 0.6, 0.2 * side], [-1.15, 0.6, 0.3 * side], [PIPE_END[0], PIPE_END[1], PIPE_END[2] * side]], full))

/** A tree trunk as a battering ram, tied on with rope. */
function log(full: boolean): BufferGeometry[] {
  const { x, y, r, half } = LOG
  const along = (shape: BufferGeometry, z: number) => place(shape, [x, y, z], [Math.PI / 2, 0, 0])
  const bark = lathe([[r * 0.94, -half], [r * 1.06, -half * 0.6], [r * 0.95, -0.1], [r * 1.04, half * 0.5], [r * 0.96, half]], full ? 22 : 9)
  const end = () =>
    tint(rod(r * 0.93, 0.012, full), '#d9a765', (a, _, c) => ['#8a5a2e', 0.5 + 0.5 * Math.sin((Math.hypot(a, c) / r) * 19)])
  const loops = [-1, 1].flatMap((side) => [-0.035, 0, 0.035].map((by) => new TorusGeometry(r * 1.12, 0.021, full ? 8 : 3, full ? 24 : 9).translate(x, y, RAIL.z * side + by)))
  return [
    along(tint(bark, '#6b4426', (a, b, c) => ['#452a17', 0.5 + 0.5 * Math.sin(Math.atan2(a, c) * 9 + b * 5)]), 0),
    ...[-1, 1].map((side) => along(end(), (half + 0.002) * side)),
    place(tint(rod(0.04, 0.12, full), '#6b4426'), [x + 0.02, y + r + 0.03, 0.55], [0.4, 0, -0.2]),
    ...loops.map((loop) => tint(loop, '#d8bd84')),
  ]
}
