import { Group, type WebGLRenderer } from 'three'
import type { Course } from '../courses'
import { Lava } from '../lava'
import { Water } from '../water'
import { buildGround } from './ground'
import { buildHorizon } from './horizon'
import { buildLand } from './land'
import { buildLandmarks } from './landmarks'
import { buildLava, buildRamps } from './lava'
import { buildPlants } from './plants'
import { buildRiver } from './river'
import { buildRoad } from './road'
import { buildShade } from './shade'
import { buildBanner, buildLine } from './start'
import { buildThickets } from './thickets'

/** Everything around the cars. */
export function buildCourse(course: Course, renderer: WebGLRenderer, full: boolean): Group {
  const { id, track, hazard } = course
  const flat = new Group().add(buildLand(id, full), buildRoad(course, full), buildLine(track, full), buildGround(course, full))
  const standing = new Group().add(buildPlants(course, full), buildLandmarks(course, full), buildBanner(track, full))
  if (hazard instanceof Water) flat.add(buildRiver(hazard, track, full))
  if (hazard instanceof Lava) {
    flat.add(buildLava(hazard, track, full))
    standing.add(buildRamps(hazard, track, full))
  }
  const shade = buildShade(standing, track, renderer, full)
  return new Group().add(flat, shade, standing, buildThickets(course, full), buildHorizon(id, full))
}
