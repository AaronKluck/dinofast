import { InstancedMesh, IcosahedronGeometry, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three'

const COUNT = 160
const LIFE = 0.55

/** Puffs of dirt behind the wheels. */
export class Dust {
  readonly mesh = new InstancedMesh(new IcosahedronGeometry(0.3, 2), new MeshBasicMaterial({ color: '#e3bd8a', transparent: true, opacity: 0.28, depthWrite: false }), COUNT)
  private readonly puffs = Array.from({ length: COUNT }, () => ({ at: new Vector3(), age: LIFE }))
  private next = 0
  private wait = 0

  constructor() {
    this.mesh.frustumCulled = false
  }

  setColor(color: string): void {
    this.mesh.material.color.set(color)
  }

  /** `places` is where wheels are throwing up dirt. */
  update(places: Vector3[], dt: number): void {
    this.wait -= dt
    if (this.wait < 0) {
      this.wait = 0.03
      for (const at of places) this.puff(at)
    }
    this.puffs.forEach((p, i) => {
      p.age += dt
      const u = Math.min(1, p.age / LIFE)
      const size = Math.sin(Math.PI * Math.sqrt(u)) * (0.6 + u)
      this.mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(0, u * 0.8, 0).add(p.at), new Quaternion(), new Vector3(size, size, size)))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }

  private puff(at: Vector3): void {
    const p = this.puffs[this.next++ % COUNT]
    p.age = 0
    p.at.copy(at).add(new Vector3(Math.random() - 0.5, 0.1, Math.random() - 0.5).multiplyScalar(0.6))
  }
}
