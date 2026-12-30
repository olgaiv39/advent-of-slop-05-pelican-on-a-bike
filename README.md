# The Mechanical Pelican

*An Illustrated Study of Improbable Engineering*

An interactive manuscript plate of a pelican riding a brass and olive bicycle. The drivetrain and rider are drawn in SVG. Pedal position drives the rider’s legs through two-bone inverse kinematics, while the selected gear sets road speed and wheel rotation.

[Open the live study](https://olgaiv39.github.io/advent-of-slop-05-pelican-on-a-bike/)

[![The pelican riding a brass and olive bicycle](screenshots/illustration.jpg)](https://olgaiv39.github.io/advent-of-slop-05-pelican-on-a-bike/)

[Engineering view](screenshots/engineering.jpg) · [Exploded view](screenshots/exploded.jpg) · [Mobile layout](screenshots/mobile.jpg)

## Controls

- **Ride / Pause / Resume** starts and stops the rider. The Pedalling slider sets crank cadence.
- **I, II, III** select 42:28, 42:21 and 42:14. The readouts show speed, cadence and accumulated distance.
- **Engineering** reveals axes, joints and the active ratio. Select a numbered component below the drawing to inspect it.
- **Exploded view** separates the major assemblies. Select Ride or Engineering to reassemble.
- **+, −, ↺** zoom and reset the drawing. Drag to pan after zooming, use a pinch gesture to refine the zoom, or focus the plate and use the arrow keys, +, − and 0.
- **Download plate** saves the current pose and view as a 3300 × 1680 PNG, with an optional strip showing controls and readouts.

The plate starts paused. The reduced-motion preference also removes the assembly transition.

## How it was made

The rider, bicycle and paper texture are drawn in the browser with SVG and TypeScript. The illustration and field notes were created for this project. The animation uses the crank angle to position each foot and solves for the knee position on every frame.

Built with OpenAI GPT-6 in Codex. The original session did not report token usage.

## Local development

Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Use `pnpm build` to type-check and build the static site in `dist/`.

Run `pnpm test` for the numerical checks. The [mechanics notes](docs/mechanics.md) describe the model and its tolerances.

GitHub Actions publishes the site on pushes to `main`.

[Advent of AI Slop · Day 5 · Pelican on a Bike](https://advent-of-slop.quesma.com/day/5/)

## Docker

Run `docker compose up --build` to serve the production build locally. See the [Docker guide](docs/docker.md) for the port, development and validation commands.
