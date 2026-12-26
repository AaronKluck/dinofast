import { RACERS, type RacerInfo } from '../racers'
import { COURSES, type Course } from './courses'
import { hud } from './hud'
import { Picker, pictureOf } from './picker'

/** The rows of pictures on the start screen: who drives, and where. */
export class Menu {
  readonly dinos: Picker<RacerInfo>
  readonly courses: Picker<Course>

  constructor(pictures: string[], onDino: () => void, onCourse: () => void) {
    hud.pictures(pictures)
    this.dinos = new Picker(RACERS, { row: hud.picker, picture: (_, i) => pictureOf(pictures[i]), name: 'dino', keys: ['ArrowLeft', 'ArrowRight'] }, onDino)
    this.courses = new Picker(COURSES, { row: hud.courses, picture: ({ id }) => hud.courseIcon(id), name: 'course', keys: ['ArrowUp', 'ArrowDown'] }, onCourse)
  }
}
