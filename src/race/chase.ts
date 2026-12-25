import { PerspectiveCamera, Vector3 } from 'three'
import { RULES, type Car } from './driving'
import { turnBetween, type Track } from './track'

const BEHIND = 9.2
const ABOVE = 4.9

/** A camera that follows a car, turning a little later than the car does. */
export class ChaseCamera {
  readonly camera = new PerspectiveCamera(58, 1, 0.3, 900)
  private angle = 0

  /** Goes straight to its place, with no swing. */
  reset(track: Track, car: Car): void {
    this.angle = track.at(car.distance).angle
  }

  /** Circles slowly in front of a car that is waiting. `height` is how far it is above the ground. */
  admire(track: Track, car: Car, height: number, aspect: number, time: number): void {
    const { x, z, angle } = track.beside(car.distance, car.side)
    const around = angle - 0.65 + Math.sin(time * 0.4) * 0.35
    const back = (7.5 + height * 1.1) * Math.max(1, 1 / aspect)
    this.camera.position.set(x + Math.cos(around) * back, 2.6 + height * 0.3, z - Math.sin(around) * back)
    // Looking a little low leaves room for the buttons below the dino. They take two rows on upright screens.
    const low = Math.max(0, 1 / aspect - 1) * 0.9
    this.camera.lookAt(x, 0.75 - low + height * 0.85, z)
    this.lens(aspect, 45)
  }

  follow(track: Track, car: Car, height: number, aspect: number, dt: number): void {
    const { x, z, angle } = track.beside(car.distance, car.side)
    this.angle += turnBetween(this.angle, angle + car.heading * 0.45) * Math.min(1, dt * 4.5)
    const forward = new Vector3(Math.cos(this.angle), 0, -Math.sin(this.angle))
    const { camera } = this
    // Narrow pages need to be further away to show the road.
    const back = BEHIND * Math.max(1, 1.15 / aspect)
    camera.position.set(x, ABOVE * Math.max(1, 1 / aspect) + height * 0.8, z).addScaledVector(forward, -back)
    camera.lookAt(new Vector3(x, 1.5 + height * 0.5, z).addScaledVector(forward, 6))
    this.lens(aspect, 56 + 9 * (car.speed / RULES.topSpeed) ** 2)
  }

  private lens(aspect: number, angle: number): void {
    this.camera.aspect = aspect
    this.camera.fov = angle
    this.camera.updateProjectionMatrix()
  }
}
