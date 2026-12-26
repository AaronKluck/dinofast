import { Group, type WebGLRenderer } from 'three'
import type { Course } from '../courses'
import { Giants } from '../giants'
import { Lava } from '../lava'
import { Water } from '../water'
import { buildDents, buildGiants, COLORS } from './giants'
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
import { Tail } from './tail'
import { buildThickets } from './thickets'

/** Everything around the cars, and what of it moves. */
export interface Surroundings {
  group: Group
  tails: Tail[]
}

export function buildCourse(course: Course, renderer: WebGLRenderer, full: boolean): Surroundings {
  const { id, track, hazard } = course
  const tails: Tail[] = []
  const flat = new Group().add(buildLand(id, full), buildRoad(course, full), buildLine(track, full), buildGround(course, full))
  const standing = new Group().add(buildPlants(course, full), buildLandmarks(course, full), buildBanner(track, full))
  if (hazard instanceof Water) flat.add(buildRiver(hazard, track, full))
  if (hazard instanceof Lava) {
    flat.add(buildLava(hazard, track, full))
    standing.add(buildRamps(hazard, track, full))
  }
  if (hazard instanceof Giants) {
    flat.add(buildDents(hazard, track))
    standing.add(buildGiants(hazard, track, full))
    tails.push(...hazard.all.map((giant, i) => new Tail(giant, track, COLORS[i], full)))
  }
  const shade = buildShade(standing, track, renderer, full)
  const group = new Group().add(flat, shade, standing, buildThickets(course, full), buildHorizon(id, full), ...tails.map((tail) => tail.group))
  return { group, tails }
}
