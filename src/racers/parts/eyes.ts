import { Matrix4, Quaternion, SphereGeometry, Vector3, type BufferGeometry, type Object3D } from 'three'
import type { Point } from '../../sculpt/fields'
import { plain, tinted, type Plain } from './materials'
import { both, join, tint } from './shapes'

export interface EyeSpec {
  at: Point
  size: number
  /** Which way the right eye looks. The left one mirrors it. */
  look: Point
  color: string
  /** 1 for a round pupil, less for a narrow one. */
  pupil: number
  /** How much of the eye the lid covers, from 0 to 1. Lower lids look friendlier. */
  lid: number
}

/** Adds a pair of eyes, and returns the material of the lids so that they can match the skin. */
export function addEyes(to: Object3D, spec: EyeSpec, full: boolean): Plain {
  const frames = both(spec.at).map((at) => eyeFrame(at, spec.look, Math.sign(at[2])))
  const lids = plain(full, '#ffffff', 0.7)
  const pair = (make: (side: number) => BufferGeometry) =>
    frames.map((frame, i) => make(i ? 1 : -1).scale(spec.size, spec.size, spec.size).applyMatrix4(frame))
  const iris = pair(() => tint(round(1, full), spec.color))
  const pupil = pair(() => tint(round(0.68, full).scale(spec.pupil, 1, 1).translate(0, 0, 0.4), '#0b0b0d'))
  const glint = pair(() => tint(new SphereGeometry(0.13, 8, 6).translate(0.24, 0.32, 1.03), '#ffffff'))
  join(to, tinted(full, 0.1), [...iris, ...pupil, ...glint], full)
  join(to, lids, pair((side) => lid(spec.lid, full).rotateX(-0.1).rotateZ(-0.26 * side)), full)
  return lids
}

function eyeFrame(at: Point, look: Point, side: number): Matrix4 {
  const facing = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(look[0], look[1], look[2] * side).normalize())
  return new Matrix4().compose(new Vector3(...at), facing, new Vector3(1, 1, 1))
}

const round = (size: number, full: boolean) => new SphereGeometry(size, full ? 28 : 16, full ? 18 : 10)
const lid = (cover: number, full: boolean) => new SphereGeometry(1.15, full ? 28 : 16, full ? 14 : 7, 0, Math.PI * 2, 0, Math.PI * cover)
