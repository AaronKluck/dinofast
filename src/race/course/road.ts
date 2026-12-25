import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh, PlaneGeometry, type CanvasTexture, type Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { ROAD, type Track } from '../track'
import { paintTexture, speckle, stretched } from './textures'

/** The dirt road with its curbs, and the start line. */
export function buildRoad(track: Track, full: boolean): Group {
  const group = new Group()
  const dirt = new Mesh(ribbon(track, -ROAD, ROAD, 0.03), matte(full, '#ffffff', roadTexture()))
  const stripes = curbMaterial(full)
  const curbs = [-1, 1].map((side) => new Mesh(curb(track, side), stripes))
  for (const mesh of [dirt, ...curbs]) mesh.receiveShadow = full
  return group.add(dirt, ...curbs, startLine(track, full))
}

/** A strip along the whole track, from one side to another. */
function ribbon(track: Track, left: number, right: number, height: number): BufferGeometry {
  const rows = Math.round(track.length / 1.5)
  const [position, uv, index]: number[][] = [[], [], []]
  for (let i = 0; i <= rows; i++) {
    const distance = (i / rows) * track.length
    for (const [side, u] of [[left, 0], [right, 1]]) {
      const { x, z } = track.beside(distance, side)
      position.push(x, height, z)
      uv.push((i / rows) * Math.round(track.length / 12), u)
    }
    if (i < rows) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  shape.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

const curb = (track: Track, side: number): BufferGeometry =>
  side < 0 ? ribbon(track, -ROAD - 0.35, -ROAD + 0.25, 0.07) : ribbon(track, ROAD - 0.25, ROAD + 0.35, 0.07)

function curbMaterial(full: boolean): Material {
  return matte(full, '#ffffff', paintTexture(64, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#d5402b' : '#f6efdf'
      c.fillRect(i * 8, 0, 8, 64)
    }
  }))
}

/** A checkered line, and a banner to drive under. */
function startLine(track: Track, full: boolean): Group {
  const group = new Group()
  const { x, z, angle } = track.at(0)
  group.position.set(x, 0, z)
  group.rotation.y = angle
  const checks = paintTexture(128, (c) => {
    c.fillStyle = '#f6efdf'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#22262b'
    for (let i = 0; i < 64; i++) if ((i + Math.floor(i / 8)) % 2) c.fillRect((i % 8) * 16, Math.floor(i / 8) * 16, 16, 16)
  })
  const line = new Mesh(new PlaneGeometry(3, ROAD * 2).rotateX(-Math.PI / 2).translate(0, 0.05, 0), matte(full, '#ffffff', stretched(checks, 1, 4)))
  const banner = new Mesh(new BoxGeometry(0.3, 1.7, ROAD * 2 + 3).translate(0, 6.6, 0), matte(full, '#ffffff', stretched(checks, 8, 1)))
  const posts = [-1, 1].map((side) => new CylinderGeometry(0.28, 0.36, 7.6, 10).translate(0, 3.8, (ROAD + 1.4) * side))
  const wood = new Mesh(mergeGeometries(posts), matte(full, '#8a5a33'))
  for (const mesh of [banner, wood]) mesh.castShadow = full
  return group.add(line, banner, wood)
}

/** Dirt, with darker marks where wheels have been. */
const roadTexture = (): CanvasTexture =>
  paintTexture(512, (c) => {
    c.fillStyle = '#bd8650'
    c.fillRect(0, 0, 512, 512)
    speckle(c, 600, ['#d9a56a', '#a06d3c', '#8b5c33', '#e2b67d'], 9)
    c.fillStyle = 'rgba(109, 69, 38, 0.2)'
    for (const y of [150, 330]) {
      c.fillRect(0, y, 512, 30)
      for (let x = 0; x < 512; x += 16) c.fillRect(x, y + 3, 8, 24)
    }
  })
