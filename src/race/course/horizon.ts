import { BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { matte } from '../../world/light'
import type { Biome } from '../courses'
import { buildBackdrop } from './backdrop'
import { SURFACES } from './surfaces'

/** Everything that is too far away to reach. */
export function buildHorizon(biome: Biome, full: boolean): Group {
  const { sky, trees } = SURFACES[biome]
  return new Group().add(dome(sky), volcano(biome === 'volcano', full), buildBackdrop(trees.color, trees.tall, full))
}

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

/** A volcano on the horizon with a glowing top. It can be `close`. */
function volcano(close: boolean, full: boolean): Group {
  const group = new Group()
  const far = (shape: BufferGeometry, color: string) => {
    const material = matte(full, color)
    material.fog = false
    group.add(new Mesh(shape, material))
  }
  far(new CylinderGeometry(17, 95, 95, 14, 4).translate(0, 40, 0), close ? '#4a3540' : '#6d8c97')
  far(new CylinderGeometry(17.2, 27, 13, 14).translate(0, 81.5, 0), '#e4683a')
  far(new ConeGeometry(70, 48, 9).translate(-105, 20, 30), close ? '#5c4048' : '#7fa5ab')
  far(new ConeGeometry(60, 38, 9).translate(100, 16, 20), close ? '#6a4a4e' : '#8ab0b4')
  // All of it is behind the painted trees, and high enough to show above them.
  if (close) group.scale.set(2.6, 1.55, 2.6)
  else group.scale.setScalar(2)
  group.position.set(30, 0, close ? -610 : -540)
  return group
}
