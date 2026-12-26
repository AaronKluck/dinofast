import { memory } from './memory'

interface Item {
  id: string
  name: string
}

/** How a picker looks, and what it is called when it is remembered. The keys for the previous and the next one work while the buttons show. */
interface Look<T> {
  row: HTMLElement
  picture(item: T, index: number): Element
  name: string
  keys: [previous: string, next: string]
}

/** A row of buttons with pictures, to choose one of a few things. */
export class Picker<T extends Item> {
  private readonly buttons: HTMLButtonElement[]
  private index: number

  constructor(
    private readonly items: T[],
    private readonly look: Look<T>,
    private readonly onPick: () => void,
  ) {
    const { row, picture, name, keys } = look
    this.index = Math.max(0, items.findIndex(({ id }) => id === memory.read(name)))
    this.buttons = items.map((item, i) => pictureButton(item.name, picture(item, i), () => this.pick(i)))
    row.append(...this.buttons)
    addEventListener('keydown', ({ key }) => {
      if (keys.includes(key) && row.checkVisibility()) this.pick(this.index + (key === keys[0] ? -1 : 1))
    })
    this.mark()
  }

  get chosen(): T {
    return this.items[this.index]
  }

  /** The one after the chosen one. After the last comes the first. */
  get next(): T {
    return this.items[(this.index + 1) % this.items.length]
  }

  pickNext(): void {
    this.pick(this.index + 1)
  }

  private pick(index: number): void {
    this.index = (index + this.items.length) % this.items.length
    memory.write(this.look.name, this.chosen.id)
    this.mark()
    this.onPick()
  }

  private mark(): void {
    this.buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === this.index)))
  }
}

function pictureButton(name: string, picture: Element, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.setAttribute('aria-label', name)
  button.append(picture)
  button.onclick = onClick
  return button
}

/** The button already says what it is, so the picture has no text of its own. */
export function pictureOf(picture: string): HTMLImageElement {
  const image = new Image()
  image.src = picture
  image.alt = ''
  image.draggable = false
  return image
}
