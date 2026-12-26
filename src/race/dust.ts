import { InstancedMesh, IcosahedronGeometry, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three'

const COUNT = 240
const LIFE = 0.55

interface Look {
  color: string
  opacity: number
  /** How high the puffs fly, how big they get, and how far from the wheel they start. */
  high: number
  size: number
  wide: number
  /** How many at once. */
  each: number
}

export const DIRT: Look = { color: '#e3bd8a', opacity: 0.28, high: 0.8, size: 1, wide: 0.6, each: 1 }
export const SMOKE: Look = { color: '#2c2226', opacity: 0.42, high: 2.4, size: 1.2, wide: 0.7, each: 1 }
export const SPRAY: Look = { color: '#d8f1fb', opacity: 0.6, high: 1.6, size: 0.42, wide: 1.5, each: 3 }

/** Puffs of dirt or smoke, or drops of water, behind the wheels. */
export class Dust {
  readonly mesh: InstancedMesh<IcosahedronGeometry, MeshBasicMaterial>
  private readonly puffs = Array.from({ length: COUNT }, () => ({ at: new Vector3(), age: LIFE }))
  private next = 0
  private wait = 0

  constructor(private readonly look: Look) {
    const { color, opacity } = look
    this.mesh = new InstancedMesh(new IcosahedronGeometry(0.3, 1), new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }), COUNT)
    this.mesh.frustumCulled = false
  }

  setColor(color: string): void {
    this.mesh.material.color.set(color)
  }

  /** `places` is where wheels are throwing it up. */
  update(places: Vector3[], dt: number): void {
    const { high, size: most, each } = this.look
    this.wait -= dt
    if (this.wait < 0) {
      this.wait = 0.03
      for (const at of places) for (let i = 0; i < each; i++) this.puff(at)
    }
    for (const p of this.puffs) p.age += dt
    const seen = this.puffs.filter(({ age }) => age < LIFE)
    this.mesh.count = seen.length
    seen.forEach((p, i) => {
      const u = p.age / LIFE
      const size = Math.sin(Math.PI * Math.sqrt(u)) * (0.6 + u) * most
      this.mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(0, u * high, 0).add(p.at), new Quaternion(), new Vector3(size, size, size)))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }

  private puff(at: Vector3): void {
    const p = this.puffs[this.next++ % COUNT]
    p.age = 0
    p.at.copy(at).add(new Vector3(Math.random() - 0.5, 0.1, Math.random() - 0.5).multiplyScalar(this.look.wide))
  }
}
