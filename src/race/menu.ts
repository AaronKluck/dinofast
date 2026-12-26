import type { WebGLRenderer } from 'three'
import { RACERS, type RacerInfo } from '../racers'
import { COURSES, type Course } from './courses'
import { hud } from './hud'
import { Picker, pictureOf } from './picker'
import { takePortraits } from './portraits'

/** The rows of pictures on the start screen: who drives, and where. */
export class Menu {
  readonly dinos: Picker<RacerInfo>
  readonly courses: Picker<Course>

  constructor(renderer: WebGLRenderer, full: boolean, onDino: () => void, onCourse: () => void) {
    const pictures = takePortraits(renderer, full)
    hud.pictures(pictures)
    this.dinos = new Picker(RACERS, { row: hud.picker, picture: (_, i) => pictureOf(pictures[i]), name: 'dino', keys: ['ArrowLeft', 'ArrowRight'] }, onDino)
    this.courses = new Picker(COURSES, { row: hud.courses, picture: ({ id }) => hud.courseIcon(id), name: 'course', keys: ['ArrowUp', 'ArrowDown'] }, onCourse)
  }
}
