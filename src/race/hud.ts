import { COUNTDOWN, LAPS, type Field } from './field'
import { pictureOf } from './picker'

const find = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!

/** The buttons and pictures on top of the race. There are no words, because the player is still learning to read. */
export const hud = {
  power: find('power'),
  again: find('again'),
  go: find('go'),
  picker: find('picker'),
  dinos: find('dinos'),
  courses: find('courses'),
  next: find('next'),

  /** The button that goes back to the picker shows a few of the dinos. */
  pictures(pictures: string[]): void {
    this.dinos.append(...pictures.slice(0, 3).map(pictureOf))
  },

  /** The buttons that go back to the start screen: one during a race, and one after it. The Esc key does the same. */
  leaving(leave: () => void): void {
    this.dinos.onclick = find('home').onclick = leave
    addEventListener('keydown', ({ key }) => {
      if (key === 'Escape' && document.body.dataset.stage !== 'start') leave()
    })
  },

  /** The button that turns sounds off and on. The M key does the same. */
  muting(speaker: { muted: boolean }): void {
    const button = find('mute')
    const show = () => button.setAttribute('aria-pressed', String(speaker.muted))
    const toggle = () => {
      speaker.muted = !speaker.muted
      show()
      // Or the space bar would press it again, instead of using the power.
      button.blur()
    }
    button.onclick = toggle
    addEventListener('keydown', ({ key, repeat }) => {
      if (key === 'm' && !repeat) toggle()
    })
    show()
  },

  /** A picture for the button of a course. */
  courseIcon(id: string): Element {
    return document.querySelector(`[data-course="${id}"]`)!.cloneNode(true) as Element
  },

  /** The button for the next race shows where that is. */
  nextCourse(id: string): void {
    find('where').replaceChildren(this.courseIcon(id))
  },

  /** Puts the power of this racer on the button. An automatic power has nothing to press, but still shows when it is ready. */
  dino(id: string, automatic: boolean): void {
    for (const icon of this.power.querySelectorAll('svg')) icon.toggleAttribute('hidden', icon.dataset.power !== id)
    this.power.toggleAttribute('disabled', automatic)
  },

  /** How the race is going for the player, `sinceGo` seconds after the lights turned green. */
  race(field: Field, lap: number, sinceGo: number, steer: number): void {
    const { player } = field
    const usable = field.canUse(player)
    this.lights(sinceGo)
    this.laps(lap, LAPS)
    this.place(field.place(player))
    this.charge(Math.min(1, player.sincePower / player.power.recharge), usable, sinceGo > 0 && usable && field.tempting(player))
    this.steer(steer)
  },

  /** Red lights come on one by one, and all turn green to go. They disappear a second later. */
  lights(sinceGo: number): void {
    const lamps = find('lights')
    const go = sinceGo >= 0
    lamps.hidden = sinceGo > 1
    lamps.classList.toggle('green', go)
    ;[...lamps.children].forEach((lamp, i) => lamp.classList.toggle('on', go || i <= sinceGo + COUNTDOWN))
  },

  /** One flag for each lap. */
  laps(done: number, all: number): void {
    const flags = find('laps')
    while (flags.children.length < all) flags.append(flags.children[0].cloneNode(true))
    ;[...flags.children].forEach((flag, i) => flag.classList.toggle('done', i < done))
  },

  /** Which place the player is in, from 1. */
  place(place: number): void {
    find('place').textContent = String(place)
    find('place').dataset.place = String(place)
  },

  medal(place: number): void {
    find('medal').dataset.place = String(place)
    find('medal').querySelector('text')!.textContent = String(place)
  },

  /** `part` goes from 0 (just used) to 1 (recharged). `usable` is whether a press would do something. With `now`, the button jumps, because someone is close enough. */
  charge(part: number, usable: boolean, now: boolean): void {
    this.power.classList.toggle('now', now)
    this.power.style.setProperty('--charge', `${Math.round(part * 100)}%`)
    this.power.classList.toggle('ready', usable)
  },

  steer(amount: number): void {
    find('left').style.opacity = String(0.25 + Math.max(0, -amount) * 0.75)
    find('right').style.opacity = String(0.25 + Math.max(0, amount) * 0.75)
  },

  /** Which buttons show: before the race, during it, or after it. */
  stage(name: 'start' | 'race' | 'finish'): void {
    document.body.dataset.stage = name
  },
}
