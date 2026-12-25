/** How far from the middle of the page the cursor must be for full steering, as a part of the page's width. */
const FULL = 0.28
/** Around the middle, the car goes straight. */
const REST = 0.03

/**
 * Steering and the power, from whatever is there:
 * a mouse or touchpad (steers towards the cursor, click for the power), arrow keys and the space bar,
 * or fingers (hold the left or right half of the page, and tap the power button).
 */
export class Controls {
  private cursor = 0
  private readonly keys = new Set<string>()
  /** -1 or 1 for each finger that is down. */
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
    else this.fingers.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
  }

  private move(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') {
      if (this.fingers.has(e.pointerId)) this.fingers.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
      return
    }
    const off = e.clientX / innerWidth - 0.5
    this.cursor = Math.sign(off) * Math.min(1, Math.max(0, Math.abs(off) - REST) / (FULL - REST))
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
