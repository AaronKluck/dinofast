import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, type Object3D, type Vector3 } from 'three'

/** The two ends of the thing that leaves the trail. */
export type Edge = [Vector3, Vector3]

const STEPS = 14
/** How strong the trail is at its front. */
const STRENGTH = 0.95

/** A white swoosh behind something fast. */
export class Trail {
  private readonly points = new BufferAttribute(new Float32Array((STEPS + 1) * 6), 3).setUsage(DynamicDrawUsage)
  private readonly mesh: Mesh

  constructor(to: Object3D) {
    const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, side: DoubleSide, depthWrite: false })
    this.mesh = new Mesh(ribbon(this.points), material)
    this.mesh.frustumCulled = false
    this.hide()
    to.add(this.mesh)
  }

  /** `edgeAt` says where the edge was some time ago: 0 is now, and 1 is where the trail ends. */
  show(edgeAt: (ago: number) => Edge): void {
    for (let i = 0; i <= STEPS; i++) {
      edgeAt(i / STEPS).forEach((p, side) => this.points.setXYZ(i * 2 + side, p.x, p.y, p.z))
    }
    this.points.needsUpdate = true
    this.mesh.visible = true
  }

  hide(): void {
    this.mesh.visible = false
  }
}

/** A strip that fades out towards its end and its inner side. */
function ribbon(points: BufferAttribute): BufferGeometry {
  const colors = Array.from({ length: STEPS + 1 }, (_, i) => [0.35, 1].flatMap((side) => [1, 1, 1, STRENGTH * side * (1 - i / STEPS) ** 0.7]))
  const faces = Array.from({ length: STEPS }, (_, i) => [0, 1, 2, 1, 3, 2].map((corner) => i * 2 + corner))
  return new BufferGeometry()
    .setAttribute('position', points)
    .setAttribute('color', new BufferAttribute(new Float32Array(colors.flat()), 4))
    .setIndex(faces.flat())
}
