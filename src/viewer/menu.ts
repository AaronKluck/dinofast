import { RACERS, type RacerInfo } from '../racers'
import type { Colors } from '../racers/racer'

export interface Choice {
  racer: RacerInfo
  full: boolean
  colors: Colors
}

/** Every racer can be tried in every racer's colors, plus a few more. */
const PAINTS: [string, Colors][] = [
  ...RACERS.map((r): [string, Colors] => [r.name, r.colors]),
  ['Red', { main: '#c93a20', dark: '#6e1720', belly: '#f7cf8a', car: '#f0a81a' }],
  ['Blue', { main: '#1f78c8', dark: '#123f86', belly: '#cfeaf0', car: '#f28a13' }],
  ['Brown', { main: '#a8743c', dark: '#523019', belly: '#efd9a8', car: '#1f8f9c' }],
]
const swatches = document.querySelector<HTMLElement>('#swatches')!
const names = document.querySelector<HTMLElement>('#names')!

/** Fills in the page's buttons, and calls `show` now and after every change. The address can name the racer, such as #trex. */
export function buildMenu(show: (choice: Choice) => void): void {
  const racer = RACERS.find((r) => `#${r.id}` === location.hash) ?? RACERS[0]
  const choice: Choice = { racer, full: true, colors: racer.colors }
  const update = (change: Partial<Choice>) => {
    Object.assign(choice, change)
    document.querySelector('h1')!.textContent = choice.racer.name
    PAINTS.forEach(([, colors], i) => (swatches.children[i].ariaPressed = String(colors === choice.colors)))
    show(choice)
  }
  addNames(racer, update)
  addSwatches(update)
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name=detail]')) {
    input.checked = input.value === 'computer'
    input.onchange = () => update({ full: input.value === 'computer' })
  }
  update({})
}

function addNames(first: RacerInfo, update: (change: Partial<Choice>) => void): void {
  names.hidden = RACERS.length < 2
  for (const racer of RACERS) {
    const label = document.createElement('label')
    label.innerHTML = `<input type="radio" name="racer" id="racer-${racer.id}"><span>${racer.name}</span>`
    const input = label.querySelector('input')!
    input.checked = racer === first
    input.onchange = () => {
      history.replaceState(null, '', `#${racer.id}`)
      update({ racer, colors: racer.colors })
    }
    names.append(label)
  }
}

function addSwatches(update: (change: Partial<Choice>) => void): void {
  for (const [name, colors] of PAINTS) {
    const button = document.createElement('button')
    button.ariaLabel = name
    button.style.setProperty('--paint', colors.main)
    button.onclick = () => update({ colors })
    swatches.append(button)
  }
}
