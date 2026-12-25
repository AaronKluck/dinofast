import { BufferAttribute, CircleGeometry, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { plain } from '../parts/materials'

const COLOR = '#3f9fe0'
const COUNT = 44
/** Where the water leaves the boat. */
const FROM = new Vector3(-1.45, 1.05, 0)
const GRAVITY = 14
/** When the first and the last drops leave, in seconds since the power was used. */
const [FIRST, SPREAD] = [0.38, 0.26]
/** When all of them have landed. */
const LAST = 1.7
/** When and where most of it lands, behind the middle of the car. */
export const LANDS = { when: 0.95, x: -3.9 }

/** Shows the flying water at a moment since the power was used. */
export type Splash = (since: number) => void

/** Adds blobs of water that fly out behind the boat. */
export function addSplash(to: Object3D, full: boolean): Splash {
  const drops = new InstancedMesh(new IcosahedronGeometry(1, full ? 2 : 1), plain(full, COLOR, 0.08), COUNT)
  drops.frustumCulled = false
  const place = (since: number) => {
    for (let i = 0; i < COUNT; i++) drops.setMatrixAt(i, drop(i, since))
    drops.instanceMatrix.needsUpdate = true
  }
  place(0)
  to.add(drops)
  return (since) => {
    drops.visible = since > FIRST && since < LAST
    if (drops.visible) place(since)
  }
}

/** Every drop has its own size, direction and moment to leave, always the same ones. */
function drop(i: number, since: number): Matrix4 {
  const luck = (n: number) => (Math.abs(Math.sin((i + 1) * n)) * 4375.85) % 1
  const t = since - FIRST - SPREAD * luck(12.9)
  const speed = new Vector3(-1.6 - 4.6 * luck(78.2), 1.6 + 3.8 * luck(37.7), (luck(51.3) - 0.5) * 3)
  const at = new Vector3(0, (-GRAVITY * t ** 2) / 2, (luck(23.1) - 0.5) * 0.8).add(FROM).addScaledVector(speed, t)
  if (t < 0 || at.y < 0) return new Matrix4().makeScale(0, 0, 0).setPosition(FROM)
  // Stretched along the way it flies.
  const way = speed.setY(speed.y - GRAVITY * t).normalize()
  const size = 0.045 + 0.14 * luck(91.7) ** 2
  return new Matrix4().compose(at, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way), new Vector3(size, size * 1.7, size))
}

/** What is left on the road: a flat puddle with a few drops around it, about 3 long and 2.4 wide. */
export function buildPuddle(full: boolean): Mesh {
  const parts = [puddle(1.2, 0, 0), puddle(0.2, 1.45, 0.75), puddle(0.15, -1.4, -0.85), puddle(0.13, 0.9, -1.15), puddle(0.17, -1.0, 1.1)]
  const material = plain(full, '#ffffff', 0.05)
  Object.assign(material, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })
  const mesh = new Mesh(mergeGeometries(parts), material)
  mesh.receiveShadow = full
  return mesh
}

/** A wobbly round shape, dark in the middle with a light edge. */
function puddle(size: number, x: number, z: number): BufferGeometry {
  const sides = size > 0.5 ? 48 : 12
  const shape = new CircleGeometry(size, sides).rotateX(-Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const out = 1 + 0.1 * Math.sin(a * 3 + x) + 0.07 * Math.sin(a * 5 + 1)
    p.setXYZ(i, p.getX(i) * out * 1.15, 0, p.getZ(i) * out * 0.92)
  }
  const colors = Array.from({ length: p.count }, (_, i) => (i ? [0.3, 0.68, 0.95, 0.8] : [0.05, 0.3, 0.62, 0.95]))
  shape.setAttribute('color', new BufferAttribute(new Float32Array(colors.flat()), 4))
  return shape.translate(x, 0.02, z)
}
