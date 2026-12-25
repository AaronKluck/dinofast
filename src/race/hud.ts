const find = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!

/** The buttons and pictures on top of the race. There are no words, because the player is still learning to read. */
export const hud = {
  power: find('power'),
  again: find('again'),
  go: find('go'),

  /** `lit` lamps are on, or all green with 'go'. Nothing shows with undefined. */
  lights(lit: number | 'go' | undefined): void {
    const lamps = find('lights')
    lamps.hidden = lit === undefined
    lamps.classList.toggle('green', lit === 'go')
    ;[...lamps.children].forEach((lamp, i) => lamp.classList.toggle('on', lit === 'go' || i < (lit ?? 0)))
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

  /** `part` goes from 0 (just used) to 1 (ready). With `now`, the button jumps, because someone is close enough. */
  charge(part: number, now: boolean): void {
    this.power.classList.toggle('now', now)
    this.power.style.setProperty('--charge', `${Math.round(part * 100)}%`)
    this.power.classList.toggle('ready', part >= 1)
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
