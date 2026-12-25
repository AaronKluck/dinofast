import { ConeGeometry, Group, type BufferGeometry, type Object3D } from 'three'
import { type Field, type Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { addEyes } from '../parts/eyes'
import { tinted, type Plain } from '../parts/materials'
import { once } from '../parts/once'
import { aim, both, egg, horn, join, place, tint } from '../parts/shapes'
import { skin, type SkinPaint } from '../parts/skin'
import { beak, FRILL, frillEdge, H, head, HINGE, jaw, lowerBeak, onHead, SKULL } from './body'

const BONE = '#eee0bd'
const BONE_BASE = '#a98c5f'
const BEAK = '#75614a'
const NOSTRIL = '#241c18'
const TONGUE = '#d8485a'
const BROW_HORN: Point[] = [onHead(0.08, 0.2, 0.16), onHead(0.24, 0.42, 0.21), onHead(0.48, 0.6, 0.26), onHead(0.78, 0.7, 0.26)]
const NOSE_HORN: Point[] = [onHead(0.5, -0.02, 0), onHead(0.55, 0.12, 0), onHead(0.63, 0.24, 0)]
const FRILL_POINTS = 17
const EYE = { at: onHead(0.17, 0.055, 0.205), size: 0.085 * H, look: [0.5, 0.05, 1] as Point, color: '#e8842a', pupil: 0.72, lid: 0.36 }
export const HEAD = head()

/** Writes a number for a shader, where 1 has to be 1.0. */
const glsl = (n: number) => n.toFixed(3)
/** Places inside the mouth: under the snout, and on top of the jaw. */
const FLOOR = `n.y > 0.6 && p.x > ${glsl(SKULL[0] + 0.12 * H)}`
const ROOF = `n.y < -0.6 && abs(p.z) < ${glsl(0.15 * H)} && p.x > ${glsl(SKULL[0] + 0.12 * H)} && p.y < ${glsl(SKULL[1] - 0.24 * H)}`
/** Paints a bold ring around both sides of the frill, and two big eyes on its back to fool whoever is behind him. */
const FRILL_MARKS = /* glsl */ `{
  vec2 f = vec2((p.y - ${glsl(FRILL.at[1])}) / ${glsl(Math.cos(FRILL.lean) * FRILL.tall)}, p.z / ${glsl(FRILL.wide)});
  float r = length(f), on = step(p.x, ${glsl(SKULL[0] - 0.1 * H)});
  float behind = on * smoothstep(0.1, 0.3, -n.x) * smoothstep(-0.75, -0.45, f.x);
  c = mix(c, mix(uMain, uDark, 0.35 * smoothstep(0.7, 1.0, r)), behind);
  float wavy = r - 0.12 * behind + 0.05 * sin(atan(f.y, f.x) * 11.0);
  c = mix(c, uBelly, 0.85 * on * smoothstep(0.62, 0.68, wavy) * (1.0 - smoothstep(0.84, 0.9, r)));
  float eye = length((f - vec2(0.32, 0.32 * sign(f.y))) * vec2(0.85, 1.0));
  c = mix(c, uBelly, behind * (1.0 - smoothstep(0.21, 0.24, eye)));
  c = mix(c, uDark * 0.5, behind * (1.0 - smoothstep(0.11, 0.14, eye)));
}`

/** Adds the skull with everything on it, and returns the material of the eyelids. `shade` is all that blocks light. */
export function addHead(to: Object3D, paint: SkinPaint, shade: Field, full: boolean): Plain {
  const bounds = within([FRILL.at[0] - 0.85, SKULL[0] + 0.85 * H], [SKULL[1] - 0.65, FRILL.at[1] + 0.7], FRILL.wide + 0.1)
  const skull = once(`triceratops head ${full}`, () => sculpt(HEAD, bounds, full ? 0.031 : 0.078, shade))
  join(to, skin(full, paint, { mouth: ROOF, marks: FRILL_MARKS }), [skull], full)
  join(to, tinted(full, 0.34), [...horns(full), ...frillPoints(full), ...cheekPoints(full), beakShape('upper', beak(), SKULL, full), ...nostrils(full)], full)
  return addEyes(to, EYE, full)
}

/** The returned group turns around the hinge. */
export function addJaw(to: Object3D, paint: SkinPaint, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.2 * H, 0.65 * H], [-0.25 * H, 0.2 * H], 0.2 * H)
  join(group, skin(full, paint, { mouth: FLOOR, offset: HINGE }), [once(`triceratops jaw ${full}`, () => sculpt(jaw(), bounds, full ? 0.022 : 0.056))], full)
  join(group, tinted(full, 0.35), [beakShape('lower', lowerBeak(), [0, 0, 0], full), tongue(full)], full)
  return group
}

/** Darker where they grow out of the skull. */
function horns(full: boolean): BufferGeometry[] {
  const brows = [0, 1].map((side) => horn(BROW_HORN.map((p) => both(p)[side]), 0.098 * H, full))
  const fromSkull = (x: number, y: number) => Math.hypot(x - SKULL[0], y - SKULL[1]) / H
  return [...brows, horn(NOSE_HORN, 0.075 * H, full)].map((shape) => tint(shape, BONE, (x, y) => [BONE_BASE, 0.92 - 1.6 * fromSkull(x, y)]))
}

/** The small bony points all around the frill. */
function frillPoints(full: boolean): BufferGeometry[] {
  return Array.from({ length: FRILL_POINTS }, (_, i) => {
    const angle = ((i / (FRILL_POINTS - 1)) * 2 - 1) * 1.95
    const [from, to] = [frillEdge(angle, 0.012), frillEdge(angle, 0.1)]
    const size = 0.135 * H * (1 - 0.1 * Math.abs(angle))
    const point = new ConeGeometry(size * 0.55, size, full ? 14 : 6).scale(1, 1, 0.62)
    return tint(aim(point, from, [to[0] - from[0], to[1] - from[1], to[2] - from[2]]), BONE)
  })
}

const cheekPoints = (full: boolean): BufferGeometry[] =>
  both(onHead(-0.13, -0.35, 0.335)).map((at) =>
    tint(aim(new ConeGeometry(0.05 * H, 0.15 * H, full ? 12 : 6), at, [-0.35, -0.75, 0.55 * Math.sign(at[2])]), BONE),
  )

/** Beaks are sculpted like skin, but made of horn. `from` is the point that they are measured from. */
function beakShape(name: string, field: Field, [x, y]: Point, full: boolean): BufferGeometry {
  const bounds = within([x + 0.35 * H, x + 0.95 * H], [y - 0.55 * H, y + 0.15 * H], 0.16 * H)
  return once(`triceratops ${name} beak ${full}`, () => tint(sculpt(field, bounds, full ? 0.018 : 0.04), BEAK))
}

const nostrils = (full: boolean): BufferGeometry[] =>
  both(onHead(0.61, -0.13, 0.148)).map((at) =>
    tint(place(egg([0.034 * H, 0.024 * H, 0.02 * H], full), at, [0, 0.3 * Math.sign(at[2]), 0.5]), NOSTRIL),
  )

const tongue = (full: boolean): BufferGeometry =>
  tint(place(egg([0.25 * H, 0.045 * H, 0.078 * H], full), [0.31 * H, 0.018 * H, 0], [0, 0, -0.13]), TONGUE)
