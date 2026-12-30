import assert from 'node:assert/strict';
import test from 'node:test';
import { crank, crankLength, rear, ringRadius } from '../src/art.ts';
import {
  advanceDrive, chainDashes, chainRoute, circumference, driveMoving, frameStep, gearRatio, gears,
  initialDrive, nextSeparation, riderPose, shiftDrive, speedKmh,
} from '../src/mechanics.ts';

const revolution = 2 * Math.PI;
const precision = 1e-10;
const chainLength = 731;
const direction = (from, to) => [to.x - from.x, to.y - from.y];
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function near(actual, expected, tolerance = precision) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`);
}
function angleNear(actual, expected, tolerance = precision) {
  near(Math.atan2(Math.sin(actual - expected), Math.cos(actual - expected)), 0, tolerance);
}

test('pedals remain finite, opposite and on the authored 36-unit circle', () => {
  assert.equal(crankLength, 36);
  assert.deepEqual(crank, { x: 543, y: 421 });
  for (let i = 0; i < 3600; i++) {
    const { near: nearLeg, far } = riderPose(crank, crankLength, i * Math.PI / 1800);
    for (const { at } of [nearLeg, far]) {
      assert.ok(Number.isFinite(at.x) && Number.isFinite(at.y));
      near(separation(at, crank), 36);
    }
    near((nearLeg.at.x + far.at.x) / 2, crank.x);
    near((nearLeg.at.y + far.at.y) / 2, crank.y);
    near(separation(nearLeg.at, far.at), 72);
  }
  for (const [phase, x, y] of [[0, 36, 0], [Math.PI / 2, 0, 36], [Math.PI, -36, 0], [Math.PI * 1.5, 0, -36]]) {
    const first = riderPose(crank, crankLength, phase);
    const again = riderPose(crank, crankLength, phase + revolution);
    near(first.near.at.x - crank.x, x);
    near(first.near.at.y - crank.y, y);
    near(first.far.at.x - crank.x, -x);
    near(first.far.at.y - crank.y, -y);
    for (const side of ['near', 'far']) near(separation(first[side].at, again[side].at), 0);
  }
});

for (const [side, thigh, shin, hipX, hipY] of [['near', 108, 103, 511, 251], ['far', 112, 108, 499, 246]]) {
  test(`${side} leg preserves segment lengths, reach, knee orientation and continuity over 3600 phases`, () => {
    const sample = i => riderPose(crank, crankLength, i * Math.PI / 1800);
    let previous = sample(3599)[side].knee;
    for (let i = 0; i < 3600; i++) {
      const pose = sample(i);
      const { at, hip, knee, ankle } = pose[side];
      assert.ok([hip, knee, ankle].every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
      near(hip.x, hipX);
      near(hip.y - hipY, pose.bob);
      near(ankle.x - at.x, -7);
      near(ankle.y - at.y, -8);
      near(separation(hip, knee), thigh);
      near(separation(knee, ankle), shin);
      const span = separation(hip, ankle);
      assert.ok(span > Math.abs(thigh - shin) && span < thigh + shin);
      const [ax, ay] = direction(hip, ankle);
      const [kx, ky] = direction(hip, knee);
      assert.ok(ax * ky - ay * kx > 0, `knee inverted at phase ${i / 10} degrees`);
      assert.ok(separation(previous, knee) < .25, `knee jumped at phase ${i / 10} degrees`);
      previous = knee;
    }
  });
}

test('both hips include the original body bob at its zeros and extrema', () => {
  for (const [phase, expected] of [[-.2, 0], [Math.PI / 4 - .2, 2.4], [Math.PI / 2 - .2, 0], [3 * Math.PI / 4 - .2, -2.4]]) {
    const { bob, near: nearLeg, far } = riderPose(crank, crankLength, phase);
    near(bob, expected);
    near(nearLeg.hip.y, 251 + expected);
    near(far.hip.y, 246 + expected);
  }
});

const gearCases = [[28, 1.5, 11.448, '11.4'], [21, 2, 15.264, '15.3'], [14, 3, 22.896, '22.9']];
for (const [teeth, ratio, speedAt60, displayed] of gearCases) {
  test(`42:${teeth} advances the wheels and rear sprocket together and measures road speed`, () => {
    assert.deepEqual(gears, [28, 21, 14]);
    assert.equal(circumference, 2.12);
    assert.equal(gearRatio(teeth), ratio);
    const start = initialDrive();
    assert.deepEqual(advanceDrive(start, 0, 60, teeth, ringRadius, chainLength, true), start);
    const end = advanceDrive(start, 1, 60, teeth, ringRadius, chainLength, true);
    angleNear(end.phase, start.phase);
    angleNear(end.wheelAngle, start.wheelAngle + ratio * revolution);
    angleNear(end.sprocketAngle - start.sprocketAngle, end.wheelAngle - start.wheelAngle);
    near(end.meters, 2.12 * ratio);
    near(speedKmh(60, teeth), speedAt60);
    assert.equal(speedKmh(60, teeth).toFixed(1), displayed);
    for (const cadence of [20, 52, 75, 105]) {
      near(speedKmh(cadence, teeth), speedAt60 * cadence / 60);
      const step = advanceDrive(start, .04, cadence, teeth, ringRadius, chainLength, true);
      near(step.meters, speedAt60 * cadence / 60 * .04 / 3.6);
      // Over a short forward step the chain advances before the dash offset is negated by the SVG.
      assert.ok(step.chainTravel > 0 && step.chainTravel < chainLength);
    }
  });
}

test('shifting snaps a rear tooth to the incoming tangent without changing accumulated motion', () => {
  let drive = advanceDrive(initialDrive(), .25, 75, 21, ringRadius, chainLength, true);
  let expectedMeters = drive.meters;
  for (const [teeth, ratio, spacing] of [[28, 1.5, 0], [14, 3, .43], [21, 2, 1], [28, 1.5, 0]]) {
    const shifted = shiftDrive(drive, teeth, crank, rear, ringRadius, spacing);
    const { sprocketAngle, ...unchanged } = shifted;
    assert.deepEqual(unchanged, { phase: drive.phase, wheelAngle: drive.wheelAngle, chainTravel: drive.chainTravel,
      meters: drive.meters, time: drive.time });
    const { center, p1 } = chainRoute(crank, rear, ringRadius, teeth, spacing);
    const normal = Math.atan2(p1.y - center.y, p1.x - center.x);
    const step = revolution / teeth;
    near((normal - sprocketAngle) / step, Math.round((normal - sprocketAngle) / step));
    assert.ok(Math.abs(sprocketAngle - drive.sprocketAngle) <= step / 2 + precision);
    drive = advanceDrive(shifted, .04, 60, teeth, ringRadius, chainLength, true);
    expectedMeters += .04 * 2.12 * ratio;
    near(drive.meters, expectedMeters);
  }
});

test('both straight chain runs are external tangents in every gear throughout assembly', () => {
  assert.equal(ringRadius, 43);
  for (const [teeth, ratio] of gearCases) {
    for (let i = 0; i <= 100; i++) {
      const { small, center, p1, p2, p3, p4 } = chainRoute(crank, rear, ringRadius, teeth, i / 100);
      assert.ok([center, p1, p2, p3, p4].every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
      near(small, 43 / ratio);
      assert.ok(separation(center, crank) > Math.abs(43 - small));
      assert.ok(p1.y < center.y && p2.y < crank.y);
      assert.ok(p4.y > center.y && p3.y > crank.y);
      assert.ok(p2.x > p1.x && p4.x < p3.x);
      for (const [p, origin, r, other] of [[p1, center, small, p2], [p2, crank, 43, p1],
        [p3, crank, 43, p4], [p4, center, small, p3]]) {
        near(separation(p, origin), r);
        const [rx, ry] = direction(origin, p);
        const [tx, ty] = direction(p, other);
        near(rx * tx + ry * ty, 0, 1e-8);
      }
    }
  }
});

test('measured chain lengths produce a whole number of equally spaced links at the seam', () => {
  for (const pathLength of [612.75, 701.3, 895.49]) {
    const [link, gap] = chainDashes(pathLength, ringRadius);
    const count = pathLength / (link + gap);
    assert.ok(link > 0 && gap > 0);
    near(count, Math.round(pathLength / (revolution * 43 / 42)));
    near(link / (link + gap), .48);
  }
});

test('accepted frame time is clamped and pausing or separating the assembly suspends motion', () => {
  assert.equal(frameStep(0, 10_000), 0);
  assert.equal(frameStep(10_000, 10_000), 0);
  near(frameStep(10_000, 10_040), .04);
  assert.equal(frameStep(10_000, 11_000), .05);
  const start = initialDrive();
  for (const [running, exploded, assembly] of [[false, false, 0], [true, true, 0], [true, false, .6]]) {
    const moving = driveMoving(running, exploded, assembly);
    assert.equal(moving, false);
    assert.deepEqual(advanceDrive(start, .05, 105, 14, ringRadius, chainLength, moving), start);
  }
  const moving = driveMoving(true, false, 0);
  assert.equal(moving, true);
  assert.deepEqual(advanceDrive(start, frameStep(0, 16_000), 60, 21, ringRadius, chainLength, moving), start);
  const resumed = advanceDrive(start, frameStep(16_000, 16_030), 60, 21, ringRadius, chainLength, moving);
  near(resumed.time, .03);
  near(resumed.meters, .03 * 2 * 2.12);
  near(nextSeparation(0, 1, .05, false), .05 / .66);
  assert.equal(nextSeparation(.99, 1, .05, false), 1);
  assert.equal(nextSeparation(.01, 0, .05, false), 0);
  assert.equal(nextSeparation(0, 1, 0, true), 1);
  assert.equal(nextSeparation(1, 0, 0, true), 0);
});

test('equivalent 30, 60 and 120 Hz schedules preserve movement across angular wraparound', () => {
  const initial = { ...initialDrive(), phase: revolution - .1, wheelAngle: revolution - .2 };
  const expectedSeconds = 12;
  const results = [];
  for (const hz of [30, 60, 120]) {
    let drive = initial;
    let previous = 1000;
    for (let i = 1; i <= hz * expectedSeconds; i++) {
      const now = 1000 + 1000 * i / hz;
      const dt = frameStep(previous, now);
      const next = advanceDrive(drive, dt, 75, 21, ringRadius, chainLength, true);
      const movement = (next.phase - drive.phase + revolution) % revolution;
      near(movement, dt * 75 / 60 * revolution);
      assert.ok(next.meters > drive.meters);
      drive = next;
      previous = now;
    }
    near(drive.time, expectedSeconds);
    near(drive.meters, expectedSeconds * 75 / 60 * 2 * 2.12);
    results.push(drive);
  }
  for (const out of results.slice(1)) {
    for (const key of ['phase', 'wheelAngle', 'sprocketAngle']) angleNear(out[key], results[0][key]);
    near(out.chainTravel, results[0].chainTravel);
  }
});

test('a deterministic long ride with cadence changes, gear changes and clamped stalls stays finite', () => {
  let drive = initialDrive();
  let gear = 21;
  let previous = 1000;
  let expectedMeters = 0;
  for (let i = 0; i < 24_000; i++) {
    if (i % 197 === 0) {
      gear = gearCases[Math.floor(i / 197) % 3][0];
      const shifted = shiftDrive(drive, gear, crank, rear, ringRadius, 0);
      assert.equal(shifted.meters, drive.meters);
      drive = shifted;
    }
    const now = previous + (i % 257 === 0 ? 190 : 1000 / [30, 60, 120][i % 3]);
    const cadence = 20 + i % 86;
    const dt = frameStep(previous, now);
    const next = advanceDrive(drive, dt, cadence, gear, ringRadius, chainLength, true);
    assert.ok(Object.values(next).every(Number.isFinite));
    assert.ok(next.meters > drive.meters && next.chainTravel >= 0 && next.chainTravel < chainLength);
    assert.ok([next.phase, next.wheelAngle, next.sprocketAngle].every(angle => Math.abs(angle) < revolution));
    const ratio = gearCases.find(([teeth]) => teeth === gear)[1];
    expectedMeters += dt * cadence / 60 * ratio * 2.12;
    drive = next;
    previous = now;
  }
  near(drive.meters, expectedMeters, 1e-7);
});
