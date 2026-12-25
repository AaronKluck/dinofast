import { Group, Mesh, PlaneGeometry, type CanvasTexture } from 'three'
import { matte } from '../../world/light'
import type { Track } from '../track'
import { buildHorizon } from './horizon'
import { buildPlants } from './plants'
import { buildRoad } from './road'
import { paintTexture, speckle } from './textures'

/** Everything around the cars. */
export function buildCourse(track: Track, full: boolean): Group {
  const grass = new Mesh(new PlaneGeometry(700, 700).rotateX(-Math.PI / 2).translate(10, 0, -60), matte(full, '#ffffff', grassTexture()))
  grass.receiveShadow = full
  return new Group().add(grass, buildRoad(track, full), buildPlants(track, full), buildHorizon(full))
}

function grassTexture(): CanvasTexture {
  const texture = paintTexture(512, (c) => {
    c.fillStyle = '#6fa436'
    c.fillRect(0, 0, 512, 512)
    speckle(c, 700, ['#8cc04a', '#558a2a', '#a4cf5c', '#5f9a2c'], 11)
  })
  texture.repeat.set(58, 58)
  return texture
}
