import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, Vector3, type Object3D } from 'three'
import { plain, type Plain } from '../parts/materials'
import { SIDES, type Joints, type Side } from '../parts/rig'
import type { SkinPaint } from '../parts/skin'
import { ease } from '../racer'
import { CHAIN, type Joint } from './pose'

/** How far the skin hangs down from the long finger when the wing is folded. */
const HANG = 0.4
/** Dark along the arm, at the tip and at the back edge, with pale bands across that can glow. `vWing` goes from the body to the tip, and from front to back. */
const PATTERN = /* glsl */ `float lit;
{
  float s = vWing.x, v = vWing.y;
  vec3 c = mix(uMain, uDark, 0.75 * max(1.0 - smoothstep(0.0, 0.3, v), smoothstep(0.62, 0.95, s)));
  float band = smoothstep(0.35, 0.6, sin(s * 36.0 - v * 2.2 + 0.5 * sin(v * 9.0)));
  lit = band * smoothstep(0.25, 0.45, v) * (1.0 - smoothstep(0.82, 0.92, s));
  c = mix(c, uBelly, 0.75 * lit);
  c = mix(c, uDark * 0.6, smoothstep(0.93, 0.96, v));
  // Light on a pale band would turn it white, like a hole. Darker, it takes on the color of the light.
  c *= 1.0 - 0.85 * lit * min(1.0, 2.5 * emissive.b);
  diffuseColor.rgb = c * (0.9 + 0.1 * sin(s * 230.0));
}`

/** The skin of both wings, stretched between the arms and the legs. It is worked out anew for every pose. */
export class Wings {
  readonly material: Plain
  private readonly shape = new BufferGeometry()
  private readonly points: BufferAttribute
  /** Lines of points from the arm to the back edge for each wing, and points in each line. */
  private readonly lines: number
  private readonly perLine: number

  constructor(to: Object3D, paint: SkinPaint, full: boolean) {
    ;[this.lines, this.perLine] = full ? [31, 10] : [11, 5]
    this.points = new BufferAttribute(new Float32Array(SIDES.length * this.lines * this.perLine * 3), 3).setUsage(DynamicDrawUsage)
    this.shape.setAttribute('position', this.points)
    this.shape.setAttribute('wing', new BufferAttribute(new Float32Array(this.places()), 2))
    this.shape.setIndex(SIDES.flatMap((side, wing) => this.faces(side, wing * this.lines * this.perLine)))
    this.material = wingSkin(paint, full)
    const mesh = new Mesh(this.shape, this.material)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = full
    to.add(mesh)
  }

  stretch(joints: Joints<Joint>, open: number): void {
    let n = 0
    for (const side of SIDES) {
      for (let line = 0; line < this.lines; line++) {
        const at = across(joints, side, line / (this.lines - 1), open)
        for (let i = 0; i < this.perLine; i++) this.points.setXYZ(n++, ...at(i / (this.perLine - 1)).toArray())
      }
    }
    this.points.needsUpdate = true
    this.shape.computeVertexNormals()
  }

  /** How far along the wing, and how far back, each point is. */
  private places(): number[] {
    const { lines, perLine } = this
    return Array.from({ length: SIDES.length * lines * perLine }, (_, n) => [(Math.floor(n / perLine) % lines) / (lines - 1), (n % perLine) / (perLine - 1)]).flat()
  }

  /** Two triangles for every patch of a wing, whose first point is `first`. */
  private faces(side: Side, first: number): number[] {
    const { lines, perLine } = this
    const patches = Array.from({ length: (lines - 1) * perLine }, (_, n) => n).filter((n) => (n + 1) % perLine)
    return patches.flatMap((n) => {
      const [a, b, c, d] = [n, n + 1, n + perLine, n + perLine + 1].map((point) => first + point)
      return side === 'right' ? [a, c, b, b, c, d] : [a, b, c, b, d, c]
    })
  }
}

/** The line from the arm to the back edge of a wing, at `s` from the body (0) to the tip (1). It goes from 0 to 1 as well. */
function across(joints: Joints<Joint>, side: Side, s: number, open: number): (v: number) => Vector3 {
  const arm = CHAIN.map((name) => joints[`${side}-${name}`])
  const part = Math.min(arm.length - 2, Math.floor(s * (arm.length - 1)))
  const front = arm[part].clone().lerp(arm[part + 1], s * (arm.length - 1) - part)
  // Spread, the back edge goes from the knee to the tip, curving in a bit.
  const edge = joints[`${side}-knee`].clone().lerp(arm[arm.length - 1], s ** 0.8).lerp(front, 0.14 * Math.sin(Math.PI * s))
  const back = front.clone().add(hanging(s, side)).lerp(edge, open)
  return (v) => {
    const [puff, pleats] = [0.13 * open * Math.sin(Math.PI * v) * (1 - s), 0.03 * (1 - open) * v * Math.sin(s * 70)]
    return front.clone().lerp(back, v).add(new Vector3(0, puff, pleats))
  }
}

/** From the arm to the hem of a folded wing: like a cape from the long finger, and close to the rest of the arm. */
function hanging(s: number, side: Side): Vector3 {
  const down = 0.04 + HANG * ease(0.56, 0.75, s) * (1 - 0.8 * ease(0.75, 1, s))
  return new Vector3(-0.1 * down, -down, (side === 'right' ? -0.25 : 0.25) * down)
}

function wingSkin(paint: SkinPaint, full: boolean): Plain {
  const material = plain(full, '#ffffff', 0.6)
  material.side = DoubleSide
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paint.uniforms)
    shader.vertexShader = `attribute vec2 wing; varying vec2 vWing;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWing = wing;')
    shader.fragmentShader = `varying vec2 vWing; uniform vec3 uMain, uDark, uBelly;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', PATTERN)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= lit;')
  }
  return material
}
