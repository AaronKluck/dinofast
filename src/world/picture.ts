import { CanvasTexture } from 'three'

/** A texture of what was painted. Browsers empty every canvas when the graphics restart, such as after a tablet was asleep, but this copy stays. */
export const textureOf = (c: CanvasRenderingContext2D): CanvasTexture<ImageData> => new CanvasTexture(c.getImageData(0, 0, c.canvas.width, c.canvas.height))
