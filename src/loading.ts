import { pictureOf } from './race/picker'

const nest = document.querySelector<HTMLElement>('#loading')!

/** Lets the browser show what changed, before slow work keeps it busy again. A hidden page never draws, so it does not wait for that. */
export const paint = (): Promise<void> =>
  new Promise((done) => {
    requestAnimationFrame(() => setTimeout(done))
    setTimeout(done, 100)
  })

/** Out of the egg comes the picture of a racer, and the next egg begins to wobble. After the last one, all of them hop until the race is ready. */
export async function hatch(picture: string, index: number): Promise<void> {
  const [egg, next] = [nest.children[index], nest.children[index + 1]]
  const image = pictureOf(picture)
  await image.decode()
  egg.replaceChildren(image)
  egg.className = 'hatched'
  if (next) next.className = 'next'
  else nest.className = 'done'
  await paint()
}
