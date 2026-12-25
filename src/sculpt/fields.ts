/**
 * Sculpting with distances. A Field says how far a point is from a surface: negative inside, positive outside.
 * Fields can be melted together, which is how the dinos get smooth necks and hips without any model files.
 */
export type Field = (x: number, y: number, z: number) => number
export type Point = readonly [number, number, number]

/** A limb that gets thicker or thinner from a to b. With a = b it is a ball. */
export function limb(a: Point, b: Point, ra: number, rb = ra): Field {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const length2 = dx * dx + dy * dy + dz * dz || 1
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]
    const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / length2))
    return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t)
  }
}

export const ball = (at: Point, r: number): Field => limb(at, at, r)

export function egg(at: Point, rx: number, ry: number, rz: number): Field {
  const least = Math.min(rx, ry, rz)
  return (x, y, z) => (Math.hypot((x - at[0]) / rx, (y - at[1]) / ry, (z - at[2]) / rz) - 1) * least
}

/** A box with rounded edges. `half` is its half size, edges included. */
export function box(at: Point, half: Point, round: number): Field {
  return (x, y, z) => {
    const qx = Math.abs(x - at[0]) - half[0] + round
    const qy = Math.abs(y - at[1]) - half[1] + round
    const qz = Math.abs(z - at[2]) - half[2] + round
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round
  }
}

/** A round plate that stands across x, such as a frill. It is `tall` and `wide` from the middle to the edge. */
export function disc(at: Point, thick: number, tall: number, wide: number): Field {
  const least = Math.min(tall, wide)
  return (x, y, z) => {
    const rim = (Math.hypot((y - at[1]) / tall, (z - at[2]) / wide) - 1) * least + thick
    const face = Math.abs(x - at[0])
    return Math.hypot(Math.max(rim, 0), face) - thick
  }
}

/** Turns a shape up (or down, if negative) around the sideways axis through `at`. */
export function turned(angle: number, at: Point, field: Field): Field {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return (x, y, z) => {
    const [dx, dy] = [x - at[0], y - at[1]]
    return field(at[0] + dx * cos + dy * sin, at[1] - dx * sin + dy * cos, z)
  }
}

/** Joins shapes, melting them into each other over a distance of about `soft`. */
export function melt(soft: number, ...fields: Field[]): Field {
  return (x, y, z) => {
    let d = fields[0](x, y, z)
    for (let i = 1; i < fields.length; i++) d = softMin(d, fields[i](x, y, z), soft)
    return d
  }
}

/** Presses the shape b into a, leaving a dent with soft edges. */
export const dent = (soft: number, a: Field, b: Field): Field => (x, y, z) => -softMin(-a(x, y, z), b(x, y, z), soft)

function softMin(a: number, b: number, soft: number): number {
  const h = Math.max(soft - Math.abs(a - b), 0) / soft
  return Math.min(a, b) - h * h * soft * 0.25
}

export const either = (...fields: Field[]): Field => (x, y, z) => Math.min(...fields.map((f) => f(x, y, z)))

/** The same on the left and the right. */
export const mirror = (f: Field): Field => (x, y, z) => f(x, y, Math.abs(z))

/** The height of the shape's top at x, searching down from `from`. */
export function topOf(field: Field, x: number, from: number): number {
  let y = from
  while (y > from - 2 && field(x, y, 0) > 0) y -= 0.005
  return y
}
