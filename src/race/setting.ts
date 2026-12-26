import { Scene, type Group, type Vector3, type WebGLRenderer } from 'three'
import { buildCourse } from './course/course'
import { SURFACES } from './course/surfaces'
import type { Course } from './courses'
import { Daylight } from './daylight'
import { Dust } from './dust'

/** The course around the cars, with its light and its dust. */
export class Setting {
  readonly scene = new Scene()
  private readonly dust = new Dust()
  private readonly daylight: Daylight
  /** Everything that was built so far, because building takes a moment. */
  private readonly built = new Map<Course, Group>()

  constructor(
    renderer: WebGLRenderer,
    private readonly full: boolean,
  ) {
    this.daylight = new Daylight(this.scene, renderer, full)
    this.scene.add(this.dust.mesh)
  }

  /** Shows this course, and none of the others. */
  travel(course: Course): void {
    const here = this.built.get(course) ?? buildCourse(course, this.full)
    this.scene.remove(...this.built.values())
    this.scene.add(here)
    this.built.set(course, here)
    this.daylight.setHaze(SURFACES[course.id].haze)
    this.dust.setColor(SURFACES[course.id].dust)
  }

  /** `watched` is where the light has to be good, and `dusty` is where wheels throw up dirt. */
  update(watched: { x: number; z: number }, dusty: Vector3[], dt: number): void {
    this.daylight.follow(watched)
    this.dust.update(dusty, dt)
  }
}
