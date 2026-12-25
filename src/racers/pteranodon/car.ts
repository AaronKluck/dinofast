import { BoxGeometry, Group, type BufferGeometry, type Color } from 'three'
import { either, egg as eggField, limb, type Field, type Point } from '../../sculpt/fields'
import { cylinders, engineBlock } from '../parts/engine'
import { carMaterials, tinted, type Plain } from '../parts/materials'
import { both, crossbar, egg, join, lathe, pipe, place, rod, tint } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import type { Axle } from '../racer'

export const REAR: Axle = { x: -0.72, z: 0.84, r: 0.42, w: 0.32 }
/** Two small wheels close together, like the nose wheels of a plane. */
export const FRONT: Axle = { x: 0.92, z: 0.17, r: 0.33, w: 0.2 }
/** The bar that the feet hold, and the one for the hands. */
export const PERCH = { x: -0.25, y: 1.3, half: 0.46, r: 0.038 }
export const GRIP = { x: 0.58, y: 1.36, z: 0.34, r: 0.034 }
const BARREL = { x: -0.08, y: 0.78, r: 0.37, half: 0.8 }
const ENGINE: Point = [-1.0, 0.76, 0]
const PROPELLER = { x: -1.36, y: 0.78, r: 0.44 }
/** The tail of the plane: two long arms with fins, and a board between them. */
const TAIL = { x: -1.95, y: 0.98, z: 0.56 }
const [WOOD, WOOD_GAP, WOOD_END] = ['#b67c43', '#5f3b1d', '#c99757']

/** What the car hides from the light, for shading the dino. */
export const carField: Field = either(
  eggField([BARREL.x, BARREL.y, 0], BARREL.half, BARREL.r, BARREL.r),
  limb([PERCH.x, PERCH.y, -PERCH.half], [PERCH.x, PERCH.y, PERCH.half], PERCH.r),
)

export interface Car {
  /** Everything that flies: the car, and the riders that go in here. */
  body: Group
  paint: { color: Color }
  /** The tires, which can glow. */
  rubber: Plain
  roll: Roll
  /** Turns the propeller. */
  spin(angle: number): void
}

export function buildCar(full: boolean): Car {
  const [body, propeller] = [new Group(), new Group()]
  const use = carMaterials(full)
  join(body, tinted(full, 0.7), barrel(full), full)
  join(body, use.paint, [...hoops(full), nose(full), ...tail(full)], full)
  join(body, use.steel, [...engineBlock(ENGINE, full), ...landingGear(full), perch(full), ...posts(full)], full)
  join(body, use.chrome, [...cylinders(ENGINE, full), handlebar(full), spinner(full)], full)
  propeller.position.set(PROPELLER.x, PROPELLER.y, 0)
  join(propeller, tinted(full, 0.5), blades(full), full)
  body.add(propeller)
  const rolls = [REAR, FRONT].map((axle) => addWheels(body, axle, use, full))
  return {
    body,
    paint: use.paint,
    rubber: use.rubber,
    roll: (distance) => rolls.forEach((roll) => roll(distance)),
    spin: (angle) => void (propeller.rotation.x = angle),
  }
}

/** Lays a shape that stands along y down, so that its top points forward. */
const lying = (shape: BufferGeometry, x: number, y: number): BufferGeometry => place(shape, [x, y, 0], [0, 0, -Math.PI / 2])

/** How far the barrel's wood is from its middle: `u` is -1 at the back and 1 at the front. */
const bulge = (u: number) => BARREL.r * (1 - 0.2 * u * u)

function barrel(full: boolean): BufferGeometry[] {
  const steps = full ? 14 : 6
  const outline = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 2 - 1).map((u) => [bulge(u), u * BARREL.half])
  // Twice as many sides as gaps, or the gaps would be lost between the corners.
  const staves = tint(lathe(outline, full ? 64 : 32), WOOD, (x, _, z) => [WOOD_GAP, Math.abs(Math.sin(Math.atan2(x, z) * 8)) < 0.2 ? 0.8 : 0])
  const lid = tint(rod(bulge(1) - 0.01, BARREL.half * 2 - 0.08, full), WOOD_END)
  return [staves, lid].map((part) => lying(part, BARREL.x, BARREL.y))
}

const hoops = (full: boolean): BufferGeometry[] =>
  [-0.86, -0.4, 0.4, 0.86].map((u) => {
    const r = bulge(u)
    const band = lathe([[r - 0.01, -0.035], [r + 0.022, -0.03], [r + 0.022, 0.03], [r - 0.01, 0.035]], full ? 40 : 16)
    return lying(band, BARREL.x + u * BARREL.half, BARREL.y)
  })

/** A round cap on the front. */
const nose = (full: boolean): BufferGeometry =>
  lying(lathe([[0.3, 0], [0.29, 0.06], [0.22, 0.2], [0.12, 0.29], [0.0001, 0.32]], full ? 32 : 14), BARREL.x + BARREL.half - 0.01, BARREL.y)

function tail(full: boolean): BufferGeometry[] {
  const { x, y, z } = TAIL
  const arms = both([0, 0, z]).map(([, , side]) =>
    pipe([[BARREL.x + 0.1, BARREL.y + 0.12, side * 0.52], [-0.55, y - 0.08, side], [-1.2, y - 0.03, side], [x, y, side]], 0.036, full))
  const fins = both([x - 0.02, y + 0.12, z]).map((at) => place(new BoxGeometry(0.34, 0.42, 0.045), at, [0, 0, 0.16]))
  return [...arms, ...fins, new BoxGeometry(0.3, 0.04, z * 2 + 0.44).translate(x, y, 0)]
}

/** Legs from the barrel to the wheels. */
function landingGear(full: boolean): BufferGeometry[] {
  const back = both([REAR.x, REAR.r, REAR.z - 0.1]).flatMap((wheel) => [
    pipe([[-0.35, 0.62, wheel[2] * 0.3], [-0.55, 0.52, wheel[2] * 0.65], wheel], 0.04, full),
    pipe([[-0.8, 0.66, wheel[2] * 0.3], [-0.76, 0.54, wheel[2] * 0.65], wheel], 0.034, full),
  ])
  const fork = pipe([[0.62, 0.62, 0], [0.8, 0.5, 0], [FRONT.x, FRONT.r, 0]], 0.045, full)
  return [...back, fork, ...[REAR, FRONT].map(({ x, r, z }) => crossbar(x, r, 0.04, z * 2, full))]
}

const perch = (full: boolean): BufferGeometry => crossbar(PERCH.x, PERCH.y, PERCH.r, PERCH.half * 2, full)

const posts = (full: boolean): BufferGeometry[] =>
  both([PERCH.x, 0, 0.13]).map(([x, , z]) => rod(0.04, PERCH.y - 1.08, full).translate(x, (PERCH.y + 1.08) / 2, z))

/** Up out of the barrel, and to both sides. */
function handlebar(full: boolean): BufferGeometry {
  const { x, y, z } = GRIP
  return pipe([[x - 0.02, y, -z - 0.12], [x, y, -z + 0.08], [x + 0.06, y - 0.1, -0.1], [x + 0.06, y - 0.14, 0], [x + 0.06, y - 0.1, 0.1], [x, y, z - 0.08], [x - 0.02, y, z + 0.12]], GRIP.r, full)
}

/** The round cap in the middle of the propeller, and its shaft. */
const spinner = (full: boolean): BufferGeometry => egg([0.17, 0.075, 0.075], full).translate(PROPELLER.x, PROPELLER.y, 0)

/** Two wooden blades with painted tips, each turned a bit to push the air back. */
const blades = (full: boolean): BufferGeometry[] =>
  [0, Math.PI].map((turn) => {
    const blade = egg([0.022, PROPELLER.r / 2, 0.075], full).rotateY(0.5).translate(0, PROPELLER.r / 2, 0)
    return tint(blade, WOOD, (_, y) => ['#f3ead6', y > PROPELLER.r * 0.8 ? 1 : 0]).rotateX(turn)
  })

