import { Group } from 'three'
import type { Course } from '../courses'
import { buildGround } from './ground'
import { buildHorizon } from './horizon'
import { buildLand } from './land'
import { buildLandmarks } from './landmarks'
import { buildPlants } from './plants'
import { buildRoad } from './road'
import { buildThickets } from './thickets'

/** Everything around the cars. */
export const buildCourse = (course: Course, full: boolean): Group =>
  new Group().add(
    buildLand(course.id, full),
    buildRoad(course, full),
    buildGround(course, full),
    buildPlants(course, full),
    buildLandmarks(course, full),
    buildThickets(course, full),
    buildHorizon(course.id, full),
  )
