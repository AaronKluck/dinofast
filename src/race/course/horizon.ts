import { BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { matte } from '../../world/light'

/** Things far away fade into this. */
export const HAZE = '#cfe9c4'

/** Everything that is too far away to reach. */
export const buildHorizon = (full: boolean): Group => new Group().add(sky(), volcano(full))

function sky(): Mesh {
  const dome = new SphereGeometry(420, 24, 12)
  const p = dome.getAttribute('position')
  const [low, high] = [new Color(HAZE), new Color('#3fb3c4')]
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
  far(new CylinderGeometry(17, 95, 95, 14, 4).translate(0, 40, 0), '#7f9d94')
  far(new CylinderGeometry(17.2, 27, 13, 14).translate(0, 81.5, 0), '#e4683a')
  far(new ConeGeometry(70, 48, 9).translate(-105, 20, 30), '#93b3a3')
  far(new ConeGeometry(60, 38, 9).translate(100, 16, 20), '#9dbcab')
  group.position.set(30, 0, -340)
  return group
}
