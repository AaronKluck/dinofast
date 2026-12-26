import { Scene, type Group, type WebGLRenderer } from 'three'
import type { Wheels } from './cast'
import { buildCourse } from './course/course'
import { SURFACES } from './course/surfaces'
import type { Course } from './courses'
import { Daylight } from './daylight'
import { DIRT, Dust, SMOKE, SPRAY } from './dust'

/** The course around the cars, with its light and its dust. */
export class Setting {
  readonly scene = new Scene()
  private readonly dust = { dry: new Dust(DIRT), wet: new Dust(SPRAY), hot: new Dust(SMOKE) }
  private readonly daylight: Daylight
  /** Everything that was built so far, because building takes a moment. */
  private readonly built = new Map<Course, Group>()

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly full: boolean,
  ) {
    this.daylight = new Daylight(this.scene, renderer, full)
    for (const { mesh } of Object.values(this.dust)) this.scene.add(mesh)
  }

  /** Shows this course, and none of the others. */
  travel(course: Course): void {
    const here = this.built.get(course) ?? buildCourse(course, this.renderer, this.full)
    this.scene.remove(...this.built.values())
    this.scene.add(here)
    this.built.set(course, here)
    this.daylight.setHaze(SURFACES[course.id].haze)
    this.dust.dry.setColor(SURFACES[course.id].dust)
  }

  /** `watched` is where the light has to be good. */
  update(watched: { x: number; z: number }, wheels: Wheels, dt: number): void {
    this.daylight.follow(watched)
    for (const kind of ['dry', 'wet', 'hot'] as const) this.dust[kind].update(wheels[kind], dt)
  }
}
