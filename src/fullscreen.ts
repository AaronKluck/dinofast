/** The buttons that start a race. */
const STARTERS = '#go, #again, #next'

const isFull = (): boolean => document.fullscreenElement !== null

/** The game works just as well when the browser refuses. */
const fill = (): Promise<void> => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})

/**
 * Hides the bars of the browser, with a button on the start screen that turns this on and off.
 * On a touchscreen, where the bars take up much of the page, it also happens when a race starts, unless the player turned it off.
 * It cannot happen any sooner, because a browser only allows it right after a tap.
 */
export function fillScreen(): void {
  const button = document.querySelector<HTMLElement>('#full')!
  // A button on the home screen of a tablet opens the game without any bars, as app.webmanifest asks for.
  button.hidden = !document.fullscreenEnabled || matchMedia('(display-mode: fullscreen)').matches
  if (button.hidden) return
  let wanted = matchMedia('(pointer: coarse)').matches
  button.onclick = () => {
    wanted = !isFull()
    void (wanted ? fill() : document.exitFullscreen())
    // Or the space bar would press it again during the race, instead of using the power.
    button.blur()
  }
  addEventListener('click', ({ target }) => {
    if (wanted && !isFull() && target instanceof Element && target.closest(STARTERS)) void fill()
  })
  document.addEventListener('fullscreenchange', () => button.setAttribute('aria-pressed', String(isFull())))
}
