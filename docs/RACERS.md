# Making a racer

A racer is a nearly correct dinosaur, a bit cartoony, riding a homemade car that suits its body. The T. rex in `src/racers/trex/` is the example to follow.

1. Make a folder in `src/racers/` with these files:
   - `body.ts`: the dino's shape, melted together from limbs, eggs and boxes (`src/sculpt/fields.ts`), and where its joints are.
   - `car.ts`: the frame, built from `src/racers/parts/`.
   - `pose.ts`: where the joints go while it breathes and uses its power.
   - One file named after the dino that puts it all together as a `Racer` (`src/racers/racer.ts`).
2. Add it to the list in `src/racers/index.ts`. That is the only shared file it needs to touch.
3. Wrap everything that is sculpted in `once(...)`, so that a race with several of the same dino starts quickly.
4. Run `npm test`. Every racer in the list is checked for size, triangle budget, and a power that can be seen.
5. Look at it with `npm run dev`, at `/viewer.html#id`, in both the Computer and the Tablet version.

## Rules of the look

- Big heads, scaly striped skin, bright car paint. Real anatomy: correct toes, fingers, joints and posture.
- The dino stands, sits or lies on the car and holds on to it. Its own legs never become axles.
- Feet and hands stay where they are during the power. The body does the moving, so it needs a real pose and not only one moving part.
- Being hit is funny, never scary: no blood, no injuries.
- x is forward, y is up, the ground is at 0, and the car is about as long as the T. rex's.
