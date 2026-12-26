import { fillScreen } from './fullscreen'
import { hatch, paint } from './loading'
import { takePortraits } from './race/portraits'
import { Race } from './race/race'
import { makeRenderer } from './race/renderer'
import { SpeedMeter } from './speed'
import { chooseDetail, nameOf } from './world/detail'

/** Add ?light, ?full or the names of parts, such as ?shadows&sharp, to the address to choose how much detail to draw, and ?speed to see how fast it runs. */
const asked = new URLSearchParams(location.search)
const detail = chooseDetail(asked, !/Android|Silk/.test(navigator.userAgent))
const renderer = makeRenderer(document.querySelector<HTMLCanvasElement>('#stage')!, detail)

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, detail.sharp ? 2 : 1.25))
  renderer.setSize(innerWidth, innerHeight, false)
}

/** Building the racers takes most of the time, so the loading screen shows them one by one. */
async function load(): Promise<Race> {
  await paint()
  const pictures = await takePortraits(renderer, detail.racers, hatch)
  addEventListener('resize', resize)
  resize()
  return new Race(renderer, detail, pictures)
}

async function start(): Promise<void> {
  const race = await load()
  const step = (dt: number) => race.step(dt, innerWidth / innerHeight)
  const meter = asked.has('speed') ? new SpeedMeter(race, renderer, nameOf(detail)) : undefined
  // The first time is slow, and should be over before the loading screen goes away.
  step(0)
  await paint()
  run(step, meter)
  fillScreen()
  document.body.classList.add('ready')
  /** For looking around from the console, where an unattended page hardly draws by itself. */
  Object.assign(window, { game: { race, step, renderer, meter } })
}

function run(step: (dt: number) => void, meter?: SpeedMeter): void {
  let last = performance.now()
  renderer.setAnimationLoop((time) => {
    const [gap, began] = [time - last, performance.now()]
    step(Math.min(0.1, Math.max(0, gap / 1000)))
    meter?.frame(gap, performance.now() - began)
    last = time
  })
}

void start()
