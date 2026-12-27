import { BufferAttribute, Color, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three'
import type { Biome } from '../courses'
import { buildBackdrop } from './backdrop'
import { SURFACES } from './surfaces'

/** Everything that is too far away to reach. */
export const buildHorizon = (biome: Biome, full: boolean): Group => new Group().add(dome(SURFACES[biome].sky), buildBackdrop(biome, full))

function dome([near, up]: [string, string]): Mesh {
  const dome = new SphereGeometry(420, 24, 12)
  const p = dome.getAttribute('position')
  const [low, high] = [new Color(near), new Color(up)]
  const colors = Array.from({ length: p.count }, (_, i) => low.clone().lerp(high, Math.max(0, p.getY(i) / 420) ** 0.6).toArray()).flat()
  dome.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  const mesh = new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: 1, fog: false, depthWrite: false }))
  mesh.renderOrder = -1
  return mesh
}
