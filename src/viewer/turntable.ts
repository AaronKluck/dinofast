import { PerspectiveCamera, Vector3 } from 'three'

const TARGET = new Vector3(0.15, 1.25, 0)
/** Half the width and height that must fit in the picture. */
const FIT = { wide: 3.1, tall: 1.95 }

const between = (low: number, high: number, value: number) => Math.max(low, Math.min(high, value))

/** Turns the camera around the racer: drag, pinch, scroll or arrow keys. Sways by itself until touched. */
export class Turntable {
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 60)
  private yaw = -0.62
  private pitch = 0.27
  private zoom = 1
  private readonly fingers = new Map<number, { x: number; y: number }>()

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private touched: boolean,
  ) {
    canvas.addEventListener('pointerdown', (e) => this.press(e))
    canvas.addEventListener('pointermove', (e) => this.move(e))
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      canvas.addEventListener(end, (e) => this.fingers.delete(e.pointerId))
    }
    canvas.addEventListener('wheel', (e) => this.scroll(e), { passive: false })
    addEventListener('keydown', (e) => this.key(e))
  }

  turn(yaw: number, pitch = 0.27, zoom = 1): void {
    this.touched = true
    Object.assign(this, { yaw, pitch, zoom })
  }

  /** Fits the racer into `picture`, a part of the page, `height` above the ground. Zoomed in, it may reach further out. */
  update(time: number, height: number, picture: DOMRect, page: DOMRect): void {
    if (!this.touched) this.yaw = -0.62 + Math.sin(time * 0.35) * 0.55
    const { camera, yaw, pitch } = this
    camera.aspect = picture.width / picture.height
    const fit = Math.tan((camera.fov * Math.PI) / 360)
    const far = Math.max(FIT.wide / (fit * camera.aspect), FIT.tall / fit) / this.zoom + height * 1.3
    const target = TARGET.clone().setY(TARGET.y + height * 0.6)
    camera.position.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)).multiplyScalar(far).add(target)
    camera.lookAt(target)
    camera.setViewOffset(picture.width, picture.height, page.left - picture.left, page.top - picture.top, page.width, page.height)
  }

  private press(e: PointerEvent): void {
    this.touched = true
    this.canvas.setPointerCapture(e.pointerId)
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }

  private move(e: PointerEvent): void {
    const was = this.fingers.get(e.pointerId)
    if (!was) return
    const other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      this.zoomBy(Math.hypot(e.clientX - other.x, e.clientY - other.y) / (Math.hypot(was.x - other.x, was.y - other.y) || 1))
    } else {
      this.yaw -= (e.clientX - was.x) * 0.009
      this.pitch = between(0.02, 1.35, this.pitch + (e.clientY - was.y) * 0.006)
    }
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }

  private scroll(e: WheelEvent): void {
    e.preventDefault()
    this.zoomBy(Math.exp(-e.deltaY * 0.0025))
  }

  private key(e: KeyboardEvent): void {
    // Inside the choices, arrow keys pick the next choice.
    const turn = { ArrowLeft: 0.15, ArrowRight: -0.15 }[e.key]
    if (turn && !(e.target instanceof HTMLInputElement)) this.turn(this.yaw + turn, this.pitch, this.zoom)
  }

  private zoomBy(by: number): void {
    this.zoom = between(0.8, 3, this.zoom * by)
  }
}
