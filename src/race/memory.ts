/** Remembers small things between visits. Some browsers do not let a page do that, and then nothing is ever found. */
export const memory = {
  read(name: string): string | null {
    try {
      return localStorage.getItem(`dinorace-${name}`)
    } catch {
      return null
    }
  },

  write(name: string, value: string): void {
    try {
      localStorage.setItem(`dinorace-${name}`, value)
    } catch {
      // The game works without it.
    }
  },
}
