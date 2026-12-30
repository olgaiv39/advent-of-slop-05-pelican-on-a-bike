export type Point = { x: number; y: number };

export const gears = [28, 21, 14] as const;
export const frontTeeth = 42;
export const circumference = 2.12;
export const tau = 2 * Math.PI;
export const gearRatio = (teeth: number) => frontTeeth / teeth;
export const speedKmh = (cadence: number, teeth: number) => cadence / 60 * frontTeeth / teeth * circumference * 3.6;
export const rearRadius = (teeth: number, ringRadius: number) => teeth * ringRadius / frontTeeth;

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const length = (p: Point) => Math.hypot(p.x, p.y);
export const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (p: Point, k: number) => ({ x: p.x * k, y: p.y * k });

function twoBone(hip: Point, ankle: Point, thigh: number, shin: number): Point {
  const delta = sub(ankle, hip);
  const span = clamp(length(delta), Math.abs(thigh - shin) + .01, thigh + shin - .01);
  const direction = scale(delta, 1 / length(delta));
  const projection = (thigh ** 2 - shin ** 2 + span ** 2) / (2 * span);
  const bend = Math.sqrt(Math.max(0, thigh ** 2 - projection ** 2));
  return add(hip, add(scale(direction, projection), scale({ x: -direction.y, y: direction.x }, bend)));
}

export function riderPose(crank: Point, crankLength: number, phase: number) {
  const bob = Math.sin(phase * 2 + .4) * 2.4;
  function leg(angle: number, isNear: boolean) {
    const at = add(crank, { x: crankLength * Math.cos(angle), y: crankLength * Math.sin(angle) });
    const hip = { x: isNear ? 511 : 499, y: (isNear ? 251 : 246) + bob };
    const ankle = add(at, { x: -7, y: -8 });
    const knee = twoBone(hip, ankle, isNear ? 108 : 112, isNear ? 103 : 108);
    return { at, hip, ankle, knee };
  }
  return { bob, far: leg(phase + Math.PI, false), near: leg(phase, true) };
}

const rearCenter = (rear: Point, spacing: number) => add(rear, { x: -135 * spacing, y: -3 * spacing });

export function chainRoute(crank: Point, rear: Point, ringRadius: number, teeth: number, spacing: number) {
  const small = rearRadius(teeth, ringRadius);
  const center = rearCenter(rear, spacing);
  const delta = sub(crank, center);
  const span = length(delta);
  const along = scale(delta, 1 / span);
  const across = { x: -along.y, y: along.x };
  const projection = (small - ringRadius) / span;
  const tangent = Math.sqrt(1 - projection ** 2);
  const upper = add(scale(along, projection), scale(across, -tangent));
  const lower = add(scale(along, projection), scale(across, tangent));
  const p1 = add(center, scale(upper, small));
  const p2 = add(crank, scale(upper, ringRadius));
  const p3 = add(crank, scale(lower, ringRadius));
  const p4 = add(center, scale(lower, small));
  return { small, center, p1, p2, p3, p4 };
}

export function chainDashes(pathLength: number, ringRadius: number) {
  const pitch = tau * ringRadius / frontTeeth;
  const linkPitch = pathLength / Math.round(pathLength / pitch);
  return [linkPitch * .48, linkPitch * .52] as const;
}

export const initialDrive = () => ({ phase: -1.08, wheelAngle: .19, sprocketAngle: -.15, chainTravel: 0, meters: 0, time: 0 });
type Drive = ReturnType<typeof initialDrive>;

export function shiftDrive(drive: Drive, teeth: number, crank: Point, rear: Point, ringRadius: number, spacing: number): Drive {
  // Align a tooth with the incoming tangent at the instant of the shift.
  const delta = sub(crank, rearCenter(rear, spacing));
  const normalAngle = Math.atan2(delta.y, delta.x) - Math.acos((rearRadius(teeth, ringRadius) - ringRadius) / length(delta));
  const step = tau / teeth;
  const sprocketAngle = normalAngle - Math.round((normalAngle - drive.sprocketAngle) / step) * step;
  return { ...drive, sprocketAngle };
}

export const frameStep = (previous: number, timestamp: number) => previous ? Math.min((timestamp - previous) / 1000, .05) : 0;
export const driveMoving = (running: boolean, exploded: boolean, separation: number) => running && !exploded && separation === 0;
export const nextSeparation = (separation: number, target: number, dt: number, reduced: boolean) =>
  reduced ? target : clamp(separation + Math.sign(target - separation) * dt / .66, 0, 1);

export function advanceDrive(drive: Drive, dt: number, cadence: number, teeth: number, ringRadius: number, chainLength: number, moving: boolean): Drive {
  if (!moving) return drive;
  const delta = dt * cadence / 60 * tau;
  const driven = delta * gearRatio(teeth);
  return {
    phase: (drive.phase + delta) % tau,
    wheelAngle: (drive.wheelAngle + driven) % tau,
    sprocketAngle: (drive.sprocketAngle + driven) % tau,
    chainTravel: (drive.chainTravel + delta * ringRadius) % chainLength,
    meters: drive.meters + driven * circumference / tau,
    time: drive.time + dt,
  };
}
