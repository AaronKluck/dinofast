import { BoxGeometry, CylinderGeometry, Group, Mesh, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildPuddle } from '../../racers/spinosaurus/water'
import { matte } from '../../world/light'
import { dice } from '../../world/random'
import { HALF } from '../stream'
import type { Track } from '../track'
import type { Ford, Water } from '../water'
import { buildFlow, buildStones, paintFloating, type Across } from './flow'
import { onRoad } from './planting'
import { painted } from './trees'

/** Above the road and its marks, but below shadows and puddles. */
const HEIGHT = 0.06
const ACROSS: Across = [
  [-HALF - 1.3, '#4a3423', 0], [-HALF - 0.2, '#5b4530', 1], [-HALF + 0.7, '#5fb7d3', 1], [0, '#1f77b4', 1],
  [HALF - 0.7, '#5fb7d3', 1], [HALF + 0.2, '#5b4530', 1], [HALF + 1.3, '#4a3423', 0],
]
const BRIDGE = { wide: 4.6, long: HALF * 2 + 3.4, plank: 0.72 }

/** The river with stones on its banks, its bridges, and the puddles on the road. */
export function buildRiver(water: Water, track: Track, full: boolean): Group {
  const bridges = painted(full, [[mergeGeometries(water.fords.map((ford) => bridge(ford, track))), '#d9a05a'], [mergeGeometries(water.fords.map((ford) => rails(ford, track))), '#f6efdf']])
  const wood = new Mesh(bridges.shape, bridges.material)
  wood.receiveShadow = true
  return new Group().add(buildWater(water, full), buildPuddles(water, track, full), wood, buildStones(water.stream, track, '#8d9a98', full))
}

/** Blue, with foam that floats down the river. */
function buildWater({ stream }: Water, full: boolean): Mesh {
  const foam = paintFloating(34, ['#000000', '#ffffff'], [1.2, 2.8], 34)
  const material = Object.assign(matte(full, '#ffffff'), { emissiveMap: foam }, full && { roughness: 0.4 })
  material.emissive.set('#a8dcee')
  const mesh = buildFlow(stream, ACROSS, HEIGHT, material, foam, 0.32)
  mesh.receiveShadow = true
  // Over the marks on the ground, and below the shadows of trees.
  mesh.renderOrder = -0.45
  return mesh
}

/** Planks across the way, none quite straight. */
function bridge(ford: Ford, track: Track): BufferGeometry {
  const random = dice(Math.round(ford.distance))
  const count = Math.round(BRIDGE.long / BRIDGE.plank)
  const planks = Array.from({ length: count }, (_, i) =>
    new BoxGeometry(BRIDGE.plank * 0.86, 0.1, BRIDGE.wide * (0.94 + random() * 0.1)).rotateY((random() - 0.5) * 0.07).translate((i - (count - 1) / 2) * BRIDGE.plank, 0.09 + random() * 0.025, 0))
  return onRoad(mergeGeometries(planks), track, ford.distance, ford.bridge)
}

/** Light logs along both sides, to see the bridge from far away. */
function rails(ford: Ford, track: Track): BufferGeometry {
  const logs = [-1, 1].map((side) => new CylinderGeometry(0.17, 0.17, BRIDGE.long + 0.5, 8).rotateZ(Math.PI / 2).translate(0, 0.24, (side * BRIDGE.wide) / 2))
  return onRoad(mergeGeometries(logs), track, ford.distance, ford.bridge)
}

/** They look like the puddle of the Spinosaurus, because they do the same. */
function buildPuddles({ puddles }: Water, track: Track, full: boolean): Mesh {
  const mesh = buildPuddle(full)
  const { geometry } = mesh
  mesh.geometry = mergeGeometries(puddles.map(({ distance, side, size }) => onRoad(geometry.clone().rotateY(distance).scale(size / 1.25, 1, size / 1.25), track, distance, side)))
  mesh.position.y = 0.05
  return mesh
}
