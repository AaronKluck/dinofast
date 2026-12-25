import { BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { matte } from '../../world/light'
import { buildBackdrop } from './backdrop'

/** Things far away fade into this: the color between the trees in the painted jungle. */
export const HAZE = '#4f8f68'

/** Everything that is too far away to reach. */
export const buildHorizon = (full: boolean): Group => new Group().add(sky(), volcano(full), buildBackdrop(full))

function sky(): Mesh {
  const dome = new SphereGeometry(420, 24, 12)
  const p = dome.getAttribute('position')
  const [low, high] = [new Color('#a9e0e6'), new Color('#1f93c9')]
  const colors = Array.from({ length: p.count }, (_, i) => low.clone().lerp(high, Math.max(0, p.getY(i) / 420) ** 0.6).toArray()).flat()
  dome.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  const mesh = new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: 1, fog: false, depthWrite: false }))
  mesh.renderOrder = -1
  return mesh
}

/** A volcano on the horizon with a glowing top. */
function volcano(full: boolean): Group {
  const group = new Group()
  const far = (shape: BufferGeometry, color: string) => {
    const material = matte(full, color)
    material.fog = false
    group.add(new Mesh(shape, material))
  }
  far(new CylinderGeometry(17, 95, 95, 14, 4).translate(0, 40, 0), '#6d8c97')
  far(new CylinderGeometry(17.2, 27, 13, 14).translate(0, 81.5, 0), '#e4683a')
  far(new ConeGeometry(70, 48, 9).translate(-105, 20, 30), '#7fa5ab')
  far(new ConeGeometry(60, 38, 9).translate(100, 16, 20), '#8ab0b4')
  // All of it is behind the painted trees, and high enough to show above them.
  group.scale.setScalar(2)
  group.position.set(30, 0, -540)
  return group
}
