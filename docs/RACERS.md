# Making a racer

A racer is a nearly correct dinosaur, a bit cartoony, riding a homemade car that suits its body. The T. rex in `src/racers/trex/` is the example to follow, and `src/racers/triceratops/` is one with four legs. `parts/twoLegs.ts` and `parts/fourLegs.ts` keep the feet in place.

1. Make a folder in `src/racers/` with these files:
   - `body.ts`: the dino's shape, melted together from limbs, eggs and boxes (`src/sculpt/fields.ts`), and where its joints are.
   - `car.ts`: the frame, built from `src/racers/parts/`.
   - `pose.ts`: where the joints go while it breathes and uses its power.
   - `head.ts`, if there is a lot on the head.
   - One file named after the dino that puts it all together as a `Racer` (`src/racers/racer.ts`).
2. Add it to the list in `src/racers/index.ts`. That is the only shared file it needs to touch.
3. Wrap everything that is sculpted in `once(...)`, so that a race with several of the same dino starts quickly.
4. Run `npm test`. Every racer in the list is checked for size, triangle budget, and a power that can be seen.
5. Look at it with `npm run dev`, at `/viewer.html#id`, in both the Computer and the Tablet version.

## Rules of the look

- Big heads, scaly striped skin, bright car paint. Real anatomy: correct toes, fingers, joints and posture.
- The dino stands, sits or lies on the car and holds on to it. Its own legs never become axles.
- Feet and hands stay where they are on the car during the power. The body does the moving, so it needs a real pose and not only one moving part.
- Being hit is funny, never scary: no blood, no injuries.
- x is forward, y is up, the ground is at 0, and the car is about as long as the T. rex's.
- Players mostly see racers from behind, so the back needs something to look at too.

## Showing that the power is ready

Every racer makes a `Glow` (`src/racers/parts/glow.ts`) and calls it from `setReady` and `live`. The tires glow in the same color on all of them. Give it the parts that do the power as well. In the viewer, the glow comes back four seconds after Power! is pressed.

## Leaving something on the road

The Spinosaurus's splash leaves a puddle. It must stay where it fell while the car drives on, so it is not part of `group`. Instead, `leaves` says how to build it, and when and where it lands. The race and the viewer put it on the road.

## Jumping on others

The Velociraptor bounces off the head of the racer ahead. The race tells it with `setPrey` how high that head is. With
nobody ahead, it does a single jump instead. Every racer says in `index.ts` how high its head is (`headHeight`), at
`HEAD_X` ahead of the middle of its car. In the viewer, each press of the power sends another racer by to jump on,
and then nobody.

## Flying

The Pteranodon and the Velociraptor leave the ground. Their `live` lifts everything inside `group`, but never `group` itself, so shadows can stay on the ground. Their `height(sincePower)` says how high they are, for the viewer's camera and the race.

## Looking closely

In the viewer's console, `viewer.hold()` stops time, `viewer.step(0.1)` moves it on by a tenth of a second, and `viewer.turn(yaw, pitch, zoom)` moves the camera. Every press of Power! picks the next target, for racers that aim: right, behind, left.

## Keeping it fast

Five racers are on screen at once on a slow tablet, so every mesh counts.

- `tint` gives a shape its own color, so shapes of many colors can be joined into one mesh with the `tinted` material.
- Both wheels of an axle turn as one mesh for each material.
- Skin that is thinner than about two steps of `sculpt` gets holes in the tablet version.
- Sculpt a big hard part, such as a skull with a frill, apart from the body and put it in a `holder`. Bones near it would bend it otherwise.
