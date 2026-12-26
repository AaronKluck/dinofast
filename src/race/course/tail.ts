import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, Vector3, type CanvasTexture } from 'three'
import { ease } from '../../racers/racer'
import { matte } from '../../world/light'
import { sinceSlap, SLAP, type Giant } from '../giants'
import type { Track } from '../track'
import { dent, RUMP, stripes, turnOf, type Colors } from './giants'
import { paintTexture } from './textures'

/** How long it is, and how thick at its tip. */
const LONG = 21.1
const TIP_THICK = 0.5
/** Seconds that the tip is behind the start of the tail. */
const LATE = 0.13
/** The part of the tail that is bright, so that it can be seen from far away. */
const BRIGHT = { from: 0.84, color: '#ff8a3c' }
/** For how many seconds it throws up dust. */
const DUSTY = 0.16

/** How far down the tail is, from 0 to 1, for a part of it: 0 is its start, and 1 its tip. */
function down(since: number, part: number): number {
  const own = since + LATE * (1 - part)
  if (own >= SLAP.every || own < SLAP.lies) return 1
  return own > SLAP.falls ? ((own - SLAP.falls) / (SLAP.every - SLAP.falls)) ** 2 : 1 - ease(SLAP.lies, SLAP.up, own)
}

/** Which way each part of the tail points: 0 is level, and more is up. It lies flat after it gets to the ground. */
const slopes = {
  down: (part: number) => -1.02 * (1 - ease(0.32, 0.62, part)) * ease(-0.14, 0.2, part),
  up: (part: number) => 0.16 + 0.55 * Math.sin(part * 2.6) - 0.5 * part,
  windUp: (part: number) => 0.3 + 1.25 * part,
}

/** Which way a part of the tail points up or down, and how far it swings sideways. */
function aim(since: number, time: number, part: number): { slope: number; sway: number } {
  const [low, windUp] = [down(since, part), ease(SLAP.windsUp, SLAP.falls, since)]
  const high = slopes.up(part) + (slopes.windUp(part) - slopes.up(part)) * windUp
  return {
    slope: high + (slopes.down(part) - high) * low,
    sway: (1 - low) * (0.2 * part * Math.sin(time * 1.4 - part * 2.2) + 0.03 * windUp * Math.sin(time * 42)),
  }
}

/** It bounces a bit after it lands, most of all at the tip. */
const bounce = (since: number, part: number): number => (since < SLAP.lies ? part * 0.7 * Math.exp(-since * 9) * Math.abs(Math.sin(since * 20)) : 0)

/** The middle of the tail in this many places. x is how far it is from the middle of the road, y is up, and z is along the road. */
export function tailAt(since: number, time: number, count: number): Vector3[] {
  const step = LONG / (count - 1)
  const at = new Vector3(RUMP.out, RUMP.high, 0)
  const points = [at.clone()]
  for (let i = 1; i < count; i++) {
    const part = (i - 0.5) / (count - 1)
    const { slope, sway } = aim(since, time, part)
    at.add(new Vector3(-Math.cos(slope) * Math.cos(sway), Math.sin(slope), Math.cos(slope) * Math.sin(sway)).multiplyScalar(step))
    at.y = Math.max(at.y, thick(part) * 0.85)
    points.push(at.clone().setY(at.y + bounce(since, part)))
  }
  return points
}

let softSpot: CanvasTexture | undefined
/** White in the middle, and black at the edges. */
const soft = (): CanvasTexture =>
  (softSpot ??= paintTexture(64, (c) => {
    const spot = c.createRadialGradient(32, 32, 8, 32, 32, 32)
    spot.addColorStop(0, '#ffffff')
    spot.addColorStop(1, '#000000')
    c.fillStyle = spot
    c.fillRect(0, 0, 64, 64)
  }))

const thick = (part: number): number => TIP_THICK + (RUMP.thick - TIP_THICK) * (1 - part) ** 1.15

/** The tail of a giant, with its shadow on the road, which gets darker as it comes down. */
export class Tail {
  readonly group = new Group()
  private readonly rings: number
  private readonly sides: number
  private readonly skin: Mesh<BufferGeometry>
  private readonly shadow: Mesh<BufferGeometry, MeshBasicMaterial>

  constructor(
    readonly giant: Giant,
    track: Track,
    colors: Colors,
    full: boolean,
  ) {
    ;[this.rings, this.sides] = full ? [30, 14] : [16, 8]
    const { x, z, angle } = track.at(giant.distance)
    this.group.position.set(x, 0, z)
    this.group.rotation.y = angle + turnOf(giant)
    const material = matte(full, '#ffffff')
    material.vertexColors = true
    this.skin = new Mesh(this.buildSkin(colors), material)
    this.skin.frustumCulled = false
    this.skin.receiveShadow = true
    this.shadow = new Mesh(dent().translate(0, 0.012, 0), new MeshBasicMaterial({ color: '#140c1c', alphaMap: soft(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }))
    this.shadow.renderOrder = -0.38
    this.group.add(this.skin, this.shadow)
  }

  update(time: number): void {
    const since = sinceSlap(this.giant, time)
    this.bend(tailAt(since, time, this.rings))
    this.shadow.material.opacity = 0.3 + 0.55 * down(since, 0.8)
  }

  /** Places where the ground throws up dust, just after the tail has landed. */
  dust(time: number): Vector3[] {
    if (sinceSlap(this.giant, time) > DUSTY) return []
    this.group.updateMatrixWorld()
    return [-1, 1].flatMap((side) => [0, 1.6, 3.2, 4.8, 6.4].map((x) => this.group.localToWorld(new Vector3(x, 0.1, side * 1.1))))
  }

  /** Puts a ring of corners around each point. */
  private bend(points: Vector3[]): void {
    const last = points.length - 1
    points.forEach((at, i) => {
      const ahead = points[Math.min(i + 1, last)].clone().sub(points[Math.max(i - 1, 0)]).normalize()
      this.putRing(i, at, ahead, i < last ? thick(i / last) : 0.12)
    })
    for (const name of ['position', 'normal']) this.skin.geometry.getAttribute(name).needsUpdate = true
  }

  private putRing(i: number, at: Vector3, ahead: Vector3, wide: number): void {
    const { position, normal } = this.skin.geometry.attributes
    const side = new Vector3(0, 0, 1).addScaledVector(ahead, -ahead.z).normalize()
    const up = side.clone().cross(ahead).normalize()
    for (let k = 0; k <= this.sides; k++) {
      const [a, corner] = [(k / this.sides) * Math.PI * 2, i * (this.sides + 1) + k]
      const out = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
      normal.setXYZ(corner, out.x, out.y, out.z)
      out.multiplyScalar(wide).add(at)
      position.setXYZ(corner, out.x, out.y, out.z)
    }
  }

  private buildSkin(colors: Colors): BufferGeometry {
    const [rings, row] = [this.rings, this.sides + 1]
    const shape = new BufferGeometry()
    for (const name of ['position', 'normal']) shape.setAttribute(name, new BufferAttribute(new Float32Array(rings * row * 3), 3))
    shape.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: rings * row }, (_, i) => this.colorAt(colors, Math.floor(i / row) / (rings - 1), (i % row) / this.sides)).flat()), 3))
    const squares = Array.from({ length: (rings - 1) * row }, (_, i) => i).filter((i) => i % row < this.sides)
    return shape.setIndex(squares.flatMap((i) => [i, i + row, i + 1, i + 1, i + row, i + row + 1]))
  }

  /** `around` goes from 0 on top to 0.5 below, and back. */
  private colorAt({ skin, stripe, belly }: Colors, part: number, around: number): number[] {
    if (part > BRIGHT.from) return new Color(BRIGHT.color).toArray()
    const up = Math.cos(around * Math.PI * 2)
    return new Color(skin).lerp(new Color(stripe), stripes(RUMP.out - part * LONG + RUMP.high * 0.6, up + 0.1)).lerp(new Color(belly), Math.max(0, Math.min(1, -up * 2.2))).toArray()
  }
}
