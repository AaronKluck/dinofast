/** How far from the middle of the page the cursor must be for full steering, as a part of the page's width. */
const FULL = 0.28
/** Around the middle, the car goes straight. */
const REST = 0.03
/** How far a finger can be from the middle and still go straight, as a part of the page's shorter side. That is about the body of the racer, without the wheels. */
const RACER = 0.07

/** Where a finger steers: -1 (left), 1 (right), or 0 on the racer, which is always in the middle of the page. */
export function sideOf(x: number, width: number, height: number): number {
  const off = x - width / 2
  return Math.abs(off) <= RACER * Math.min(width, height) ? 0 : Math.sign(off)
}

/**
 * Steering and the power, from whatever is there:
 * a mouse or touchpad (steers towards the cursor, click for the power), arrow keys and the space bar,
 * or fingers (hold the page to the left or right of the racer, and tap the power button).
 */
export class Controls {
  private cursor = 0
  private readonly keys = new Set<string>()
  /** Where each finger that is down steers. */
  private readonly fingers = new Map<number, number>()

  constructor(
    page: HTMLElement,
    button: HTMLElement,
    private readonly usePower: () => void,
  ) {
    page.addEventListener('pointerdown', (e) => this.press(e))
    page.addEventListener('pointermove', (e) => this.move(e))
    page.addEventListener('contextmenu', (e) => e.preventDefault())
    for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => this.fingers.delete(e.pointerId))
    button.addEventListener('pointerdown', () => usePower())
    addEventListener('keydown', (e) => this.key(e))
    addEventListener('keyup', (e) => this.keys.delete(e.key))
    addEventListener('blur', () => this.release())
  }

  /** From -1 (left) to 1 (right). Fingers and keys count before the cursor. */
  get steer(): number {
    const held = [...this.fingers.values()].at(-1)
    const keyed = Number(this.keys.has('ArrowRight') || this.keys.has('d')) - Number(this.keys.has('ArrowLeft') || this.keys.has('a'))
    return held ?? (keyed || this.cursor)
  }

  private press(e: PointerEvent): void {
    if (e.pointerType === 'mouse') this.usePower()
    else this.touch(e)
  }

  private move(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') {
      if (this.fingers.has(e.pointerId)) this.touch(e)
      return
    }
    const off = e.clientX / innerWidth - 0.5
    this.cursor = Math.sign(off) * Math.min(1, Math.max(0, Math.abs(off) - REST) / (FULL - REST))
  }

  private touch(e: PointerEvent): void {
    this.fingers.set(e.pointerId, sideOf(e.clientX, innerWidth, innerHeight))
  }

  private key(e: KeyboardEvent): void {
    // The arrow keys take over until the cursor moves again.
    if (e.key.startsWith('Arrow')) this.cursor = 0
    this.keys.add(e.key)
    if (e.key === ' ' && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.usePower()
  }

  private release(): void {
    this.keys.clear()
    this.fingers.clear()
  }
}
