import { Scene, type WebGLRenderer } from 'three'
import type { Detail } from '../world/detail'
import type { Wheels } from './cast'
import { buildCourse, type Surroundings } from './course/course'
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
  private readonly built = new Map<Course, Surroundings>()
  private here?: Surroundings
  private course?: Course

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly detail: Detail,
  ) {
    this.daylight = new Daylight(this.scene, renderer, detail)
    for (const { mesh } of Object.values(this.dust)) this.scene.add(mesh)
    renderer.domElement.addEventListener('webglcontextrestored', () => this.repaint())
  }

  /** Shows this course, and none of the others. */
  travel(course: Course): void {
    if (this.here) this.scene.remove(this.here.group)
    this.here = this.built.get(course) ?? buildCourse(course, this.renderer, this.detail.scenery)
    this.scene.add(this.here.group)
    this.built.set(course, this.here)
    this.course = course
    this.daylight.setHaze(SURFACES[course.id].haze)
    this.dust.dry.setColor(SURFACES[course.id].dust)
  }

  /** `watched` is where the light has to be good, and `time` is the one of the race. */
  update(watched: { x: number; z: number }, wheels: Wheels, time: number, dt: number): void {
    for (const tail of this.here?.tails ?? []) {
      tail.update(time)
      wheels.dry.push(...tail.dust(time))
    }
    this.daylight.follow(watched)
    for (const kind of ['dry', 'wet', 'hot'] as const) this.dust[kind].update(wheels[kind], dt)
  }

  /** Shadows on the ground and reflections are painted by the graphics card, and gone after it restarts. */
  private repaint(): void {
    this.built.clear()
    this.daylight.repaint()
    if (this.course) this.travel(this.course)
  }
}
