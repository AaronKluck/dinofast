import {
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../../sculpt/fields'

/** Joins parts that share a material into one mesh, which is much faster to draw than many. */
export function join(to: Object3D, material: Material, parts: BufferGeometry[], shadows: boolean): Mesh {
  const mesh = new Mesh(mergeGeometries(parts), material)
  mesh.castShadow = mesh.receiveShadow = shadows
  to.add(mesh)
  return mesh
}

/** Moves a shape into position, so that it can be joined with others. */
export function place(shape: BufferGeometry, at: Point, turn: Point = [0, 0, 0], size: Point = [1, 1, 1]): BufferGeometry {
  const spin = new Quaternion().setFromEuler(new Euler(...turn))
  return shape.applyMatrix4(new Matrix4().compose(new Vector3(...at), spin, new Vector3(...size)))
}

/** Points a shape that stands along y in another direction. */
export function aim(shape: BufferGeometry, at: Point, towards: Point): BufferGeometry {
  const spin = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...towards).normalize())
  return shape.applyQuaternion(spin).translate(...at)
}

/** The same point on the left and on the right. */
export const both = (at: Point): [Point, Point] => [[at[0], at[1], -at[2]], at]

export const egg = (size: Point, full: boolean): BufferGeometry => new SphereGeometry(1, full ? 24 : 10, full ? 14 : 6).scale(...size)

/** A straight rod along y. */
export const rod = (thick: number, long: number, full: boolean): BufferGeometry => new CylinderGeometry(thick, thick, long, full ? 18 : 8)

/** A rod from side to side. */
export const crossbar = (x: number, y: number, thick: number, long: number, full: boolean): BufferGeometry =>
  place(rod(thick, long, full), [x, y, 0], [Math.PI / 2, 0, 0])

/** A bent pipe through some points. */
export function pipe(points: Point[], thick: number, full: boolean, bend = 0.5): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', bend)
  return new TubeGeometry(curve, (points.length - 1) * (full ? 14 : 5), thick, full ? 14 : 6)
}

/** Spins an outline of [distance from the middle, height] points around y. */
export const lathe = (outline: number[][], sides: number): BufferGeometry => new LatheGeometry(outline.map(([a, b]) => new Vector2(a, b)), sides)
