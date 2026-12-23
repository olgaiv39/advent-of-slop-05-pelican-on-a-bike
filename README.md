# The Mechanical Pelican

*An Illustrated Study of Improbable Engineering*

An interactive manuscript plate of a pelican riding a brass and olive bicycle. The drivetrain and rider are drawn in SVG. Pedal position drives the rider’s legs through two-bone inverse kinematics, while the selected gear sets road speed and wheel rotation.

[Open the live study](https://olgaiv39.github.io/advent-of-slop-05-pelican-on-a-bike/)

## Controls

- **Ride / Pause / Resume** starts and stops the rider. The Pedalling slider sets crank cadence.
- **I, II, III** select 42:28, 42:21 and 42:14. The readouts show speed, cadence and accumulated distance.
- **Engineering** reveals axes, joints and the active ratio. Select a numbered component below the drawing to inspect it.
- **Exploded view** separates the major assemblies. Select Ride or Engineering to reassemble.
- **+, −, ↺** zoom and reset the drawing. Drag to pan after zooming, use a pinch gesture to refine the zoom, or focus the plate and use the arrow keys, +, − and 0.
- **Download plate** saves the current pose and view as a 3300 × 1680 PNG, with an optional strip showing controls and readouts.

The plate starts paused. The reduced-motion preference also removes the assembly transition.

## Sources and production

The illustrations, texture and field notes were made for this page. The site uses the [Advent of AI Slop template](https://github.com/QuesmaOrg/advent-of-slop-template) for sharing and GitHub Pages publishing.

Made with OpenAI GPT-6 in Codex. Token usage was unavailable in the session.

Run `pnpm install --frozen-lockfile`, then `pnpm dev` for local work or `pnpm build` for production.
