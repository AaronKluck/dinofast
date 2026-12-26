import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, type BufferGeometry, type CanvasTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildPuddle } from '../../racers/spinosaurus/water'
import { matte } from '../../world/light'
import { rock } from '../../world/plants'
import { dice } from '../../world/random'
import { WALL, type Track } from '../track'
import { HALF, type Ford, type Water } from '../water'
import { vary } from './barriers'
import { copies } from './planting'
import { Flat } from './shape'
import { paintTexture } from './textures'
import { painted } from './trees'

/** Above the road and its marks, but below shadows and puddles. */
const HEIGHT = 0.06
/** What the river looks like from one bank to the other. The last number is how much of it shows. */
const ACROSS: [side: number, color: string, shows: number][] = [
  [-HALF - 1.3, '#4a3423', 0], [-HALF - 0.2, '#5b4530', 1], [-HALF + 0.7, '#5fb7d3', 1], [0, '#1f77b4', 1],
  [HALF - 0.7, '#5fb7d3', 1], [HALF + 0.2, '#5b4530', 1], [HALF + 1.3, '#4a3423', 0],
]
/** The pond where the river comes from is this much wider, and this long. */
const POND = { wider: 1.5, long: 16 }
/** How fast the foam moves, in pictures for each second. One picture is this long. */
const FLOW = 0.32
const PICTURE = 11
const BRIDGE = { wide: 4.6, long: HALF * 2 + 3.4, plank: 0.72 }

/** The river with stones on its banks, its bridges, and the puddles on the road. */
export function buildRiver(water: Water, track: Track, full: boolean): Group {
  const bridges = painted(full, [[mergeGeometries(water.fords.map((ford) => bridge(ford, track))), '#d9a05a'], [mergeGeometries(water.fords.map((ford) => rails(ford, track))), '#f6efdf']])
  const wood = new Mesh(bridges.shape, bridges.material)
  wood.receiveShadow = full
  return new Group().add(buildStream(water, full), buildPuddles(water, track, full), wood, buildStones(water, track, full))
}

/** Foam floats down the river by itself. */
function buildStream(water: Water, full: boolean): Mesh {
  const foam = paintFoam()
  const look = { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissiveMap: foam }
  const material = Object.assign(matte(full, '#ffffff'), look, full && { roughness: 0.4 })
  material.emissive.set('#a8dcee')
  const mesh = new Mesh(ribbon(water), material)
  mesh.receiveShadow = full
  // Over the marks on the ground, and below the shadows of trees.
  mesh.renderOrder = -0.45
  mesh.onBeforeRender = () => {
    foam.offset.x = -((performance.now() / 1000) * FLOW) % 1
  }
  return mesh
}

function ribbon({ river }: Water): BufferGeometry {
  const flat = new Flat()
  river.forEach(({ x, z }, i) => {
    const [from, to] = [river[Math.max(0, i - 1)], river[Math.min(river.length - 1, i + 1)]]
    const long = Math.hypot(to.x - from.x, to.z - from.z)
    const right = { x: -(to.z - from.z) / long, z: (to.x - from.x) / long }
    const first = flat.corners
    ACROSS.forEach(([side, color, shows], k) => {
      const out = side * widening(i)
      flat.corner(x + right.x * out, HEIGHT, z + right.z * out, i / PICTURE, k / (ACROSS.length - 1), [...new Color(color).toArray(), shows])
      if (i && k) flat.square(first - ACROSS.length + k - 1, first - ACROSS.length + k, first + k - 1, first + k)
    })
  })
  return flat.build()
}

/** The river starts as a round pond. */
function widening(distance: number): number {
  const part = distance / POND.long
  return part < 1 ? Math.sqrt(1 - (1 - part) ** 2) * (1 + POND.wider * Math.cos((part * Math.PI) / 2) ** 2) : 1
}

/** White streaks on black, along the river. */
function paintFoam(): CanvasTexture {
  const random = dice(77)
  return paintTexture(256, (c) => {
    c.fillStyle = '#000000'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 34; i++) {
      const [x, y, long] = [random() * 256, 72 + random() * 112, 10 + random() * 34]
      c.globalAlpha = 0.25 + random() * 0.5
      for (const again of [-256, 0, 256]) {
        c.beginPath()
        c.ellipse(x + again, y, long, 1.2 + random() * 1.6, 0, 0, 7)
        c.fill()
      }
    }
  })
}

const onRoad = (shape: BufferGeometry, track: Track, distance: number, side: number): BufferGeometry => {
  const { x, z, angle } = track.beside(distance, side)
  return shape.applyMatrix4(new Matrix4().makeRotationY(angle).setPosition(x, 0, z))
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

/** Along both banks, wherever there is no road. */
function buildStones({ river }: Water, track: Track, full: boolean): InstancedMesh {
  const random = dice(31)
  const gray = new Color('#8d9a98')
  const places = river.flatMap(({ x, z }) => {
    const [turn, out] = [random() * 6, HALF + 0.7 + random() * 1.1]
    const spot = { x: x + Math.cos(turn) * out, z: z + Math.sin(turn) * out }
    const inWater = river.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < HALF - 0.1)
    const { distance, away } = track.nearest(spot.x, spot.z)
    return inWater || away < WALL + 0.6 || away > 40 ? [] : [{ ...spot, distance, turn, size: 0.25 + random() * 0.6, color: vary(gray, random) }]
  })
  const stones = copies({ shape: rock(1.6, random), material: matte(full, '#ffffff') }, places)
  stones.receiveShadow = full
  return stones
}
