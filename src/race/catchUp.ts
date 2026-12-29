/** How much faster a car can get, and how far behind the leader it is then. */
const CATCH_UP = { most: 0.15, far: 100 }

/** How many times faster a car drives because it is behind. The leader gets 1, and it grows with the distance to the leader. */
export const catchUp = (behind: number): number => 1 + CATCH_UP.most * Math.min(1, behind / CATCH_UP.far)
