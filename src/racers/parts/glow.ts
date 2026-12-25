import { BufferAttribute, Color, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, type BufferGeometry, type Object3D } from 'three'
import type { Axle } from '../racer'
import type { Plain } from './materials'

/** The same for every racer, so that it always means the same. Nothing on the track has this color. */
const COLOR = new Color('#19e6ff')
/** How strong the light on the ground is, from the inside of the ring to the outside. A full oval would look like a puddle. */
const FADE = [0, 0.12, 0.4, 1, 0]
/** Where the ring starts, if its outside is at 1. */
const INSIDE = 0.5
/** How far the light reaches past the wheels. */
const REACH = 0.75
/** How long it takes to come on or go off, and how long the flash at the start lasts, in seconds. */
const [SWITCH, FLASH] = [0.2, 0.5]

/** Shows that the power is ready: light on the ground around the car, and on the parts that do the power. */
export class Glow {
  private readonly light: Mesh<BufferGeometry, MeshBasicMaterial>
  private ready = false
  private on = 0
  private flash = 0
  private last = 0
  /** The colors of the pale parts when they do not glow. */
  private readonly plain: Color[]

  /** Light turns pale parts white, so they take on its color as well. Do not change their colors after this. */
  constructor(
    to: Object3D,
    axles: Axle[],
    private readonly pale: Plain[],
    private readonly dark: Plain[] = [],
  ) {
    this.plain = pale.map((part) => part.color.clone())
    for (const part of [...pale, ...dark]) part.emissive.copy(COLOR)
    this.light = groundLight(axles)
    to.add(this.light)
    this.live(0)
  }

  setReady(ready: boolean): void {
    if (ready && !this.ready) this.flash = 1
    this.ready = ready
  }

  live(time: number): void {
    const passed = MathUtils.clamp(time - this.last, 0, 0.1)
    this.last = time
    this.on = MathUtils.clamp(this.on + (this.ready ? passed : -passed) / SWITCH, 0, 1)
    this.flash = Math.max(0, this.flash - passed / FLASH)
    this.show(this.on * (0.75 + 0.25 * Math.sin(time * 5)), this.on * this.flash)
  }

  private show(steady: number, flash: number): void {
    for (const part of [...this.pale, ...this.dark]) part.emissiveIntensity = 0.5 * steady + flash
    this.pale.forEach((part, i) => part.color.copy(this.plain[i]).lerp(COLOR, 0.75 * steady))
    this.light.visible = this.on > 0
    // Shrunk to almost nothing when off, so that it does not count as part of the car.
    this.light.scale.setScalar(Math.max(0.001, this.on * (0.94 + 0.06 * steady + 0.25 * flash)))
    this.light.material.opacity = Math.min(1, 0.55 + 0.35 * steady + flash)
  }
}

/** An oval ring of light around the car. */
function groundLight(axles: Axle[]): Mesh<BufferGeometry, MeshBasicMaterial> {
  const [back, front] = [Math.min(...axles.map((a) => a.x - a.r)), Math.max(...axles.map((a) => a.x + a.r))]
  const wide = Math.max(...axles.map((a) => a.z + a.w / 2))
  const shape = ring().scale((front - back) / 2 + REACH, 1, wide + REACH)
  const look = { color: COLOR, vertexColors: true, transparent: true, toneMapped: false }
  const onGround = { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }
  const mesh = new Mesh(shape, new MeshBasicMaterial({ ...look, ...onGround }))
  mesh.position.set((front + back) / 2, 0.012, 0)
  return mesh
}

function ring(): BufferGeometry {
  const [sides, steps] = [28, FADE.length - 1]
  const shape = new RingGeometry(INSIDE, 1, sides, steps).rotateX(-Math.PI / 2)
  // Its points go around once for every step from the inside to the outside.
  const colors = FADE.flatMap((strength) => Array.from({ length: sides + 1 }, () => [1, 1, 1, strength]))
  return shape.setAttribute('color', new BufferAttribute(new Float32Array(colors.flat()), 4))
}
