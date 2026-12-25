import { RACERS, type RacerInfo } from '../racers'
import { memory } from './memory'

/** A button with a picture for each dino. The left and right arrow keys work too, while the buttons show. */
export class Picker {
  private readonly buttons: HTMLButtonElement[]
  private index: number

  constructor(
    row: HTMLElement,
    pictures: string[],
    private readonly onPick: () => void,
  ) {
    this.index = Math.max(0, RACERS.findIndex(({ id }) => id === memory.read('dino')))
    this.buttons = RACERS.map(({ name }, i) => pictureButton(name, pictures[i], () => this.pick(i)))
    row.append(...this.buttons)
    addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (step && row.checkVisibility()) this.pick((this.index + step + RACERS.length) % RACERS.length)
    })
    this.mark()
  }

  get chosen(): RacerInfo {
    return RACERS[this.index]
  }

  private pick(index: number): void {
    this.index = index
    memory.write('dino', this.chosen.id)
    this.mark()
    this.onPick()
  }

  private mark(): void {
    this.buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === this.index)))
  }
}

function pictureButton(name: string, picture: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.setAttribute('aria-label', name)
  button.append(pictureOf(picture))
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
