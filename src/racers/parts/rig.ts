import {
  Bone,
  BufferAttribute,
  Group,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { limb, type Field, type Point } from '../../sculpt/fields'
import { both } from './shapes'

export type Joints<Name extends string> = Record<Name, Vector3>

/** A bone goes from one joint to another. The thicker it is, the more of the body around it follows it. */
export type BoneSpec<Name extends string> = [from: Name, to: Name, thick: number]

interface RigBone<Name> {
  from: Name
  to: Name
  bone: Bone
  /** Which way it points when standing still. */
  rest: Vector3
  /** 1 on the surface of the bone, and less further away. */
  pull: Field
}

/** A skeleton that is posed by saying where its joints are. */
export class Rig<Name extends string> {
  private readonly bones: RigBone<Name>[]
  private readonly skeleton: Skeleton

  constructor(
    private readonly to: Object3D,
    readonly rest: Joints<Name>,
    specs: BoneSpec<Name>[],
  ) {
    this.bones = specs.map((spec) => this.makeBone(spec))
    const undo = this.bones.map(({ bone }) => new Matrix4().setPosition(bone.position.clone().negate()))
    this.skeleton = new Skeleton(this.bones.map((b) => b.bone), undo)
  }

  /** Moves every bone to go between its joints. */
  pose(joints: Joints<Name>): void {
    for (const { from, to, bone, rest } of this.bones) {
      bone.position.copy(joints[from])
      bone.quaternion.setFromUnitVectors(rest, joints[to].clone().sub(joints[from]).normalize())
    }
  }

  /** Adds something soft, which bends with all the bones near it. The shape must have been through `attach`. */
  addSoft(material: Material, shape: BufferGeometry, shadows: boolean): void {
    const mesh = new SkinnedMesh(shape, material)
    mesh.castShadow = mesh.receiveShadow = shadows
    // Its outline changes with the pose, so three.js cannot tell when it is out of view.
    mesh.frustumCulled = false
    this.to.add(mesh)
    mesh.bind(this.skeleton, new Matrix4())
  }

  /** Works out which four bones move each point, and how much. Only bones that `may` move it are used. */
  attach(shape: BufferGeometry, may: (from: Name, to: Name) => boolean = () => true): BufferGeometry {
    const bones = this.bones.map((bone, n) => ({ ...bone, n })).filter((bone) => may(bone.from, bone.to))
    const p = shape.getAttribute('position')
    const [index, weight] = [new Uint16Array(p.count * 4), new Float32Array(p.count * 4)]
    for (let i = 0; i < p.count; i++) {
      const pulls = bones.map((b) => ({ n: b.n, pull: b.pull(p.getX(i), p.getY(i), p.getZ(i)) }))
      const best = pulls.sort((a, b) => b.pull - a.pull).slice(0, 4)
      const total = best.reduce((sum, b) => sum + b.pull, 0)
      best.forEach((b, n) => ([index[i * 4 + n], weight[i * 4 + n]] = [b.n, b.pull / total]))
    }
    shape.setAttribute('skinIndex', new BufferAttribute(index, 4))
    return shape.setAttribute('skinWeight', new BufferAttribute(weight, 4))
  }

  /** A group for hard things that follow one bone, such as teeth. Place them where they go when standing still. */
  holder(from: Name, to: Name): Group {
    const { bone } = this.bones.find((b) => b.from === from && b.to === to)!
    const group = new Group()
    group.position.copy(this.rest[from]).negate()
    bone.add(group)
    return group
  }

  private makeBone([from, to, thick]: BoneSpec<Name>): RigBone<Name> {
    const [a, b] = [this.rest[from], this.rest[to]]
    const distance = limb(a.toArray(), b.toArray(), 0)
    const bone = new Bone()
    bone.position.copy(a)
    this.to.add(bone)
    return { from, to, bone, rest: b.clone().sub(a).normalize(), pull: (x, y, z) => (thick / (distance(x, y, z) + 0.01)) ** 6 }
  }
}

export const toVector = (p: Point): Vector3 => new Vector3(...p)

/** `v` turned up (or down, if negative) around the sideways axis. */
export const pitched = (v: Vector3, angle: number): Vector3 => v.clone().applyAxisAngle(new Vector3(0, 0, 1), angle)

export const SIDES = ['left', 'right'] as const
export type Side = (typeof SIDES)[number]

/** `v` turned around the upright axis. Something that points back turns to the right if `angle` is positive. */
export const yawed = (v: Vector3, angle: number): Vector3 => v.clone().applyAxisAngle(new Vector3(0, 1, 0), angle)

/** All joints when standing still: the ones in the middle, and a left and a right one for each in `paired`, such as `left-knee`. */
export const restingAt = <Middle extends string, Paired extends string>(middle: Record<Middle, Point>, paired: Record<Paired, Point>) =>
  Object.fromEntries([
    ...Object.entries<Point>(middle).map(([name, at]) => [name, toVector(at)]),
    ...Object.entries<Point>(paired).flatMap(([name, at]) => both(at).map((p, i) => [`${SIDES[i]}-${name}`, toVector(p)])),
  ]) as Joints<Middle | `${Side}-${Paired}`>

/** Where a point goes that is fixed to the bone between two joints. */
export function carried<Name extends string>(rest: Joints<Name>, joints: Joints<Name>, point: Vector3, from: Name, to: Name): Vector3 {
  const direction = (at: Joints<Name>) => at[to].clone().sub(at[from]).normalize()
  const turn = new Quaternion().setFromUnitVectors(direction(rest), direction(joints))
  return point.clone().sub(rest[from]).applyQuaternion(turn).add(joints[from])
}

/** Where the elbow or knee goes when the ends of a limb are at `a` and `b`. `rest` has the limb's three joints when standing still. */
export function middleJoint(a: Vector3, b: Vector3, rest: [Vector3, Vector3, Vector3]): Vector3 {
  const [upper, lower] = [rest[0].distanceTo(rest[1]), rest[1].distanceTo(rest[2])]
  const far = Math.min(a.distanceTo(b), (upper + lower) * 0.999)
  const along = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far)
  const line = b.clone().sub(a).normalize()
  const out = rest[1].clone().sub(rest[0].clone().add(rest[2]).multiplyScalar(0.5))
  out.addScaledVector(line, -out.dot(line)).normalize()
  return a.clone().addScaledVector(line, along).addScaledVector(out, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)))
}
