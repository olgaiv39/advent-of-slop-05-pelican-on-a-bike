# Mechanical model

The SVG uses rightward x and downward y. Angles are in radians, increasing clockwise on the plate. The crank is centred at (543, 421) and each pedal is 36 SVG units from it. The far pedal is half a turn ahead. Neither pedal nor foot rotates with the crank.

## Rider

The knee is the intersection of two circles centred at the hip and ankle. The near thigh and shin are 108 and 103 SVG units. The far thigh and shin are 112 and 108. The solver projects onto the hip–ankle axis and chooses the positive perpendicular offset, which keeps both knees bending in the authored direction.

Both hips share the body's sinusoidal bob with an amplitude of 2.4 SVG units. The ankle is offset 7 units left and 8 up from the pedal. Sweeping the authored pose at 0.1° increments gives hip–ankle spans of approximately 127.895–200.499 near and 134.726–207.330 far. Both remain inside the reachable interval defined by the difference and sum of the segment lengths. The original solver clamps the span used in its projection, but it expects a distinct, reachable ankle. A coincident endpoint has no direction, and a hypothetical unreachable ankle cannot preserve both segment lengths.

## Transmission and chain

The wheel and rear sprocket turn by the crank's angular advance multiplied by the front-to-rear tooth ratio. Both wheels use the same rendered angle. A gear change aligns a rear tooth to the incoming tangent without resetting the crank, wheel, chain, time or distance.

| Gear | Ratio | Distance per crank revolution | Speed at 60 rpm | Display |
| --- | ---: | ---: | ---: | ---: |
| 42:28 | 1.5 | 3.18 m | 11.448 km/h | 11.4 km/h |
| 42:21 | 2 | 4.24 m | 15.264 km/h | 15.3 km/h |
| 42:14 | 3 | 6.36 m | 22.896 km/h | 22.9 km/h |

Road distance uses a model wheel circumference of 2.12 m. Speed is cadence in revolutions per second times the gear ratio, circumference and 3.6. The display rounds speed to one decimal place and distance in kilometres to two.

The two chain runs connect external tangents of the pitch circles. The front circle has a 43-unit radius and the rear radius is proportional to its tooth count. The closed SVG path runs from the rear to the front along the upper tangent and returns along the lower one. Crank advance times front radius gives travel along the path. Chromium measures the rendered path length to choose an integral link count nearest the nominal pitch. Each dash and gap occupy 48% and 52% of that fitted pitch.

The bicycle and rider use illustrative SVG proportions. The model fixes the wheel circumference independently of those proportions. The chain path illustrates routing. Load and tension are outside the model. Feather motion, body sway, parallax and assembly offsets are authored animation.

## Time and regression checks

The first animation frame after an idle or visibility reset contributes zero elapsed time. Later frames accept at most 0.05 seconds. The drivetrain advances in Ride and Engineering while running and fully assembled. Entering Exploded view pauses it. Assembly changes take about 0.66 seconds of accepted frame time, with eased drawing offsets. Reduced motion makes assembly transitions immediate and enabling it pauses an active ride.

Run `pnpm test` for the Node suite. It sweeps both legs at 0.1° increments, checks all three gears and assembly positions, compares 30, 60 and 120 Hz schedules, and runs a long deterministic ride with shifts and stalls. Tests use an absolute tolerance of `1e-10` for short-run lengths, angles and readouts, `1e-8` SVG units squared for tangent dot products, and `1e-7` m for the long run. A 0.25-unit knee-step bound catches branch jumps with room above the observed 0.079-unit maximum. The Chromium journey checks the real SVG path seam, synchronized wheels, controls and PNG export from the current SVG.
