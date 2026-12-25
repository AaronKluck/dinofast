import { BoxGeometry, DoubleSide, Group, Mesh, PlaneGeometry, TorusGeometry, type BufferGeometry, type Color } from 'three'
import { box, type Field, type Point } from '../../sculpt/fields'
import { carMaterials, plain, tinted, type Plain } from '../parts/materials'
import { both, crossbar, egg, join, pipe, place, rod, tint } from '../parts/shapes'
import { addWheels, type Roll } from '../parts/wheels'
import type { Axle } from '../racer'

export const REAR: Axle = { x: -0.82, z: 0.88, r: 0.5, w: 0.36 }
export const FRONT: Axle = { x: 1.12, z: 0.8, r: 0.4, w: 0.28 }
/** The board across the boat to stand on. `y` is its top. */
export const BENCH = { x: 0.04, y: 1.06, long: 0.3, wide: 0.46 }
/** The ship's wheel that the hands hold, one on each side. */
export const HELM = { x: 0.92, y: 1.5, r: 0.25 }
/** The top of the outboard motor. */
const MOTOR: Point = [-1.6, 0.88, 0]
const PROPELLER: Point = [-1.72, 0.42, 0]
/** The boat goes from its flat back end to its pointed front. */
const [STERN, BOW] = [-1.4, 1.85]
const [WOOD, GAP, DARK_WOOD] = ['#b9793f', '#5d3819', '#8a5226']
const WATER = '#2583c9'
const WATER_LEVEL = 0.86

/** What the boat hides from the light, for shading the dino. */
export const boatField: Field = box([BENCH.x, BENCH.y - 0.03, 0], [BENCH.long, 0.03, BENCH.wide], 0.02)

export interface Boat {
  group: Group
  /** Turning this around z lifts the front wheels, because its middle is the rear axle. */
  wheelie: Group
  /** The part of the wheelie that riders go in, measured from the ground again. */
  seat: Group
  paint: { color: Color }
  /** The tires and the water, which can glow. */
  rubber: Plain
  water: Plain
  roll: Roll
  /** Turns the propeller. */
  spin(angle: number): void
  /** Lowers the water by `gone` (0 to 1) of what can be spilled, and tips it. */
  slosh(gone: number, tip: number): void
}

export function buildBoat(full: boolean): Boat {
  const [group, wheelie, seat, propeller] = [new Group(), new Group(), new Group(), new Group()]
  wheelie.position.set(REAR.x, REAR.r, 0)
  seat.position.copy(wheelie.position).negate()
  group.add(wheelie.add(seat))
  const use = carMaterials(full)
  const wood = tinted(full, 0.65)
  wood.side = DoubleSide
  join(seat, wood, [hull(full), stern(full), bench(), ...helm(full)], full)
  join(seat, use.paint, [...rim(full), egg([0.19, 0.13, 0.14], full).translate(...MOTOR)], full)
  join(seat, use.steel, [...frame(full), ...motor(full)], full)
  const pool = new Mesh(surface(full), plain(full, WATER, 0.08))
  pool.receiveShadow = full
  pool.position.x = STERN
  seat.add(pool, propeller)
  propeller.position.set(...PROPELLER)
  join(propeller, use.chrome, blades(full), full)
  const rolls = [addWheels(group, REAR, use, full), addWheels(seat, FRONT, use, full)]
  return {
    group,
    wheelie,
    seat,
    paint: use.paint,
    rubber: use.rubber,
    water: pool.material,
    roll: (distance) => rolls.forEach((roll) => roll(distance)),
    spin: (angle) => void (propeller.rotation.x = angle),
    slosh(gone, tip) {
      pool.position.y = WATER_LEVEL - 0.16 * gone
      pool.rotation.z = tip
    },
  }
}

/** Half the width of the boat, the height of its bottom, and the height of its edge, from the back (0) to the front (1). */
const wide = (u: number) => 0.52 * (1 - u ** 3.4) ** 0.75 * (0.86 + 0.14 * Math.min(1, u * 3))
const bottom = (u: number) => 0.4 + 0.5 * Math.max(0, (u - 0.5) / 0.5) ** 2.2
const edge = (u: number) => 1.0 + 0.32 * u ** 3 + 0.05 * (1 - u) ** 2
const along = (u: number) => STERN + (BOW - STERN) * u

/** A point on the outside of the boat. `t` goes from the left edge (-1) past the bottom to the right edge (1). */
function onHull(u: number, t: number): Point {
  const a = (t * Math.PI) / 2
  const z = wide(u) * Math.sign(t) * Math.abs(Math.sin(a)) ** 0.6
  return [along(u), edge(u) - (edge(u) - bottom(u)) * Math.cos(a) ** 0.75, z]
}

/** Bends a sheet that was 1 by 1 around the middle. `to` gets places on it, from 0 to 1 both ways. */
function bend(shape: BufferGeometry, to: (a: number, b: number) => Point): BufferGeometry {
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...to(p.getX(i) + 0.5, p.getY(i) + 0.5))
  shape.computeVertexNormals()
  return shape
}

/** Planks along the boat, with dark gaps between them. They are painted while they are still flat. */
function hull(full: boolean): BufferGeometry {
  const planks = 10
  const flat = new PlaneGeometry(1, 1, full ? 28 : 12, planks * (full ? 4 : 2))
  const painted = tint(flat, WOOD, (_, y) => [GAP, Math.abs((((y + 0.5) * planks) % 1) - 0.5) > 0.4 ? 0.75 : 0])
  return bend(painted, (a, b) => onHull(a, b * 2 - 1))
}

const stern = (full: boolean): BufferGeometry =>
  bend(tint(new PlaneGeometry(1, 1, full ? 20 : 10), DARK_WOOD), (a, b) => {
    const [x, y, z] = onHull(0, a * 2 - 1)
    return [x, y + (edge(0) - y) * b, z]
  })

/** The water inside, from the back of the boat, at y = 0. It fits even when it is low and tipped, so it never gets through the wood. */
const surface = (full: boolean): BufferGeometry =>
  bend(new PlaneGeometry(1, 1, full ? 24 : 10, 2), (a, b) => {
    const u = 0.01 + 0.7 * a
    const deep = (edge(u) - (0.7 - 0.2 * a)) / (edge(u) - bottom(u))
    const inside = Math.sin(Math.acos(Math.min(1, deep) ** (1 / 0.75))) ** 0.6
    return [along(u) - STERN, 0, (1 - b * 2) * wide(u) * inside * 0.97]
  })

const bench = (): BufferGeometry =>
  tint(new BoxGeometry(BENCH.long * 2, 0.06, BENCH.wide * 2).translate(BENCH.x, BENCH.y - 0.03, 0), WOOD, (x) => [GAP, Math.abs(((x - BENCH.x) * 5) % 1) < 0.02 ? 0.5 : 0])

/** A wooden wheel with handles, on a post, leaning back a bit. */
function helm(full: boolean): BufferGeometry[] {
  const { x, y, r } = HELM
  const ring = new TorusGeometry(r, 0.028, full ? 10 : 5, full ? 36 : 14).rotateY(Math.PI / 2)
  const spokes = [0, 1, 2, 3].map((i) => rod(0.02, r * 2 + 0.2, full).rotateX((i * Math.PI) / 4))
  const hub = place(rod(0.07, 0.1, full), [0, 0, 0], [0, 0, Math.PI / 2])
  const wheel = [ring, ...spokes, hub].map((part) => tint(part.translate(x, y, 0), DARK_WOOD))
  return [...wheel, tint(new BoxGeometry(0.1, y - 0.7, 0.14).translate(x + 0.1, (y + 0.7) / 2 - 0.02, 0), WOOD)]
}

/** A painted edge all the way around the top. */
function rim(full: boolean): BufferGeometry[] {
  const side = (t: number) => Array.from({ length: 9 }, (_, i) => onHull(i / 8, t))
  const around = [...side(-1), ...side(1).reverse().slice(1)]
  return [pipe(around, 0.045, full), crossbar(STERN, edge(0), 0.045, wide(0) * 2, full)]
}

const frame = (full: boolean): BufferGeometry[] => [
  ...[REAR, FRONT].map(({ x, r, z }) => crossbar(x, r, 0.05, z * 2, full)),
  ...both([0, 0, 0.2]).map(([, , z]) => pipe([[FRONT.x - 0.3, 0.62, z], [FRONT.x - 0.1, 0.48, z], [FRONT.x, FRONT.r, z]], 0.035, full)),
]

/** An outboard motor hanging off the back. */
const motor = (full: boolean): BufferGeometry[] => [
  rod(0.05, MOTOR[1] - PROPELLER[1], full).translate(MOTOR[0], (MOTOR[1] + PROPELLER[1]) / 2, 0),
  egg([0.17, 0.06, 0.06], full).translate(PROPELLER[0] + 0.1, PROPELLER[1], 0),
  new BoxGeometry(0.2, 0.12, 0.2).translate(MOTOR[0] + 0.14, MOTOR[1] - 0.08, 0),
]

const blades = (full: boolean): BufferGeometry[] =>
  [0, 1, 2].map((i) => egg([0.015, 0.085, 0.05], full).rotateY(0.5).translate(0, 0.085, 0).rotateX((i / 3) * Math.PI * 2))
