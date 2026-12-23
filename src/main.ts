import './style.css';
import { artwork, cog, components, crank, crankLength, front, height, rear, ringRadius, width } from './art';

type Point = { x: number; y: number };
type Mode = 'ride' | 'engineering' | 'exploded';

const byId = <T extends HTMLElement | SVGElement = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const art = byId('art');
art.innerHTML = artwork;
const plate = byId<SVGSVGElement>('plate');
const viewport = byId('viewport');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const modes = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')];
const play = byId<HTMLButtonElement>('play');
const input = byId<HTMLInputElement>('cadence');
const setting = byId<HTMLOutputElement>('setting');
const rpm = byId('rpm');
const speed = byId('speed');
const distance = byId('distance');
const chain = byId<SVGPathElement>('chain');
const chainShadow = byId<SVGPathElement>('chain-shadow');
const ratioMark = byId<SVGTextElement>('ratio-mark');
const caption = byId('caption');
const componentNote = byId('component-note');
const inspection = byId('inspection');

const gears = [28, 21, 14] as const;
const gearNames = ['Climb', 'Tour', 'Sprint'] as const;
const circumference = 2.12;
const tau = 2 * Math.PI;
const pitch = tau * ringRadius / 42;

let gear = 1;
let teeth: number = gears[gear]!;
let cadence = Number(input.value);
let mode: Mode = 'ride';
let running = false;
let selected = -1;
let phase = -1.08;
let wheelAngle = .19;
let sprocketAngle = -.15;
let chainTravel = 0;
let chainLength = 1;
let meters = 0;
let time = 0;
let separation = 0;
let lastFrame = 0;
let frame = 0;
let telemetryTime = -1;

const svg = new Map([...plate.querySelectorAll<SVGElement>('[id]')].map(element => [element.id, element]));
const node = (id: string) => svg.get(id)!;
const set = (id: string, key: string, value: string) => node(id).setAttribute(key, value);
const translate = (id: string, x: number, y: number) => set(id, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
const rotate = (id: string, radians: number) => set(id, 'transform', `rotate(${(radians * 180 / Math.PI).toFixed(3)})`);
const xy = ({ x, y }: Point) => `${x.toFixed(3)} ${y.toFixed(3)}`;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const length = (p: Point) => Math.hypot(p.x, p.y);
const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
const scale = (p: Point, k: number) => ({ x: p.x * k, y: p.y * k });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const offset = (center: Point, r: number, a: number) => add(center, { x: r * Math.cos(a), y: r * Math.sin(a) });

function routingChain(spacing: number) {
  const small = teeth * ringRadius / 42;
  const center = add(rear, { x: -135 * spacing, y: -3 * spacing });
  translate('rear-gear-position', center.x, center.y);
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
  const d = `M${xy(p1)}L${xy(p2)}A${ringRadius} ${ringRadius} 0 1 1 ${xy(p3)}L${xy(p4)}A${small} ${small} 0 0 1 ${xy(p1)}Z`;
  chain.setAttribute('d', d);
  chainShadow.setAttribute('d', d);
  // An integral number of links keeps the closed SVG path continuous at its seam.
  chainLength = chain.getTotalLength();
  const linkPitch = chainLength / Math.round(chainLength / pitch);
  chain.setAttribute('stroke-dasharray', `${linkPitch * .48} ${linkPitch * .52}`);
  chainTravel %= chainLength;
}

function twoBone(hip: Point, ankle: Point, thigh: number, shin: number): Point {
  const delta = sub(ankle, hip);
  const span = clamp(length(delta), Math.abs(thigh - shin) + .01, thigh + shin - .01);
  const direction = scale(delta, 1 / length(delta));
  const projection = (thigh ** 2 - shin ** 2 + span ** 2) / (2 * span);
  const bend = Math.sqrt(Math.max(0, thigh ** 2 - projection ** 2));
  return add(hip, add(scale(direction, projection), scale({ x: -direction.y, y: direction.x }, bend)));
}

function legPose(side: 'near' | 'far', angle: number, bob: number) {
  const at = offset(crank, crankLength, angle);
  const isNear = side === 'near';
  const hip = { x: isNear ? 511 : 499, y: (isNear ? 251 : 246) + bob };
  const ankle = add(at, { x: -7, y: -8 });
  const knee = twoBone(hip, ankle, isNear ? 108 : 112, isNear ? 103 : 108);
  const shin = sub(ankle, knee);
  const outline = `M${xy(hip)} L${xy(knee)} Q${xy(add(knee, scale(shin, .16)))} ${xy(ankle)}`;
  for (const stroke of ['edge', 'fill', 'shine']) set(`${side}-leg-${stroke}`, 'd', outline);
  if (isNear) set('near-crank-edge', 'd', `M${xy(crank)} L${xy(at)}`);
  set(`${side}-crank`, 'd', `M${xy(crank)} L${xy(at)}`);
  translate(`${side}-pedal`, at.x, at.y);
  translate(`${side}-foot`, at.x - 1, at.y - 7);
  if (mode === 'engineering') {
    set(`${side}-joint-path`, 'd', `M${xy(hip)}L${xy(knee)}L${xy(ankle)}`);
    const first = isNear ? 0 : 3;
    [hip, knee, ankle].forEach((joint, i) => translate(`joint-${first + i}`, joint.x, joint.y));
  }
}

function pose() {
  const bob = Math.sin(phase * 2 + .4) * 2.4;
  const sway = Math.sin(time * 1.31) + .7 * Math.sin(time * 2.63);
  rotate('rear-wheel-spin', wheelAngle);
  rotate('front-wheel-spin', wheelAngle);
  rotate('rear-gear', sprocketAngle);
  rotate('ring', phase);
  chain.setAttribute('stroke-dashoffset', (-chainTravel).toFixed(2));
  translate('body', 0, bob);
  set('neck', 'transform', `translate(0 ${(bob * .33).toFixed(2)}) rotate(${(sway * .65 - bob * .27).toFixed(2)} 587 238)`);
  set('wing', 'transform', `rotate(${(sway * .78 + bob * .18).toFixed(2)} 553 217)`);
  const blinkTime = (time + .5 + Math.floor(time / 15) * 1.3) % 4.8;
  const blink = blinkTime > 4.57 ? 1 - .91 * Math.sin((blinkTime - 4.57) * Math.PI / .23) : 1;
  set('eye', 'transform', `translate(0 ${(90.5 * (1 - blink)).toFixed(2)}) scale(1 ${blink.toFixed(3)})`);
  set('lid', 'opacity', blink < .28 ? '1' : '0');
  legPose('far', phase + Math.PI, bob);
  legPose('near', phase, bob);

  translate('hills', -(meters * 4.3 % width), 0);
  translate('road', -(meters * (128 * tau / circumference) % width), 0);
  const flight = (time * 13 + 190) % 1240;
  translate('birds', 190 - flight, Math.sin(time * .71) * 6);
}

function separationPose() {
  const t = separation * separation * (3 - 2 * separation);
  translate('rear-wheel', -94 * t, 6 * t);
  translate('front-wheel', 107 * t, 6 * t);
  translate('frame', 0, -23 * t);
  translate('fork', 25 * t, -25 * t);
  translate('saddle', -28 * t, 36 * t);
  translate('drive', 52 * t, 59 * t);
  translate('rider', 0, -27 * t);
  for (const id of ['far-mechanics', 'near-leg', 'near-foot']) set(id, 'opacity', (1 - t).toFixed(3));
  set('landscape', 'opacity', (1 - .85 * t).toFixed(3));
  routingChain(t);
  components.forEach(({ key, normal, exploded, label, split }) => {
    const guide = node(`guide-${key}`);
    const endpoint = { x: lerp(normal[0], exploded[0], t), y: lerp(normal[1], exploded[1], t) };
    const x = lerp(label[0], split[0], t);
    const y = lerp(label[1], split[1], t);
    const circles = guide.querySelectorAll('circle');
    const words = guide.querySelectorAll('text');
    guide.querySelector('path')!.setAttribute('d', `M${x} ${y}H${(x + endpoint.x) / 2}L${xy(endpoint)}`);
    circles[0]!.setAttribute('cx', String(endpoint.x));
    circles[0]!.setAttribute('cy', String(endpoint.y));
    circles[1]!.setAttribute('cx', String(x));
    circles[1]!.setAttribute('cy', String(y));
    words[0]!.setAttribute('x', String(x));
    words[0]!.setAttribute('y', String(y));
    words[1]!.setAttribute('x', String(x + 13));
    words[1]!.setAttribute('y', String(y - 12));
  });
}

function updateGauges() {
  rpm.textContent = String(running ? cadence : 0);
  speed.textContent = (running ? cadence / 60 * 42 / teeth * circumference * 3.6 : 0).toFixed(1);
  distance.textContent = (meters / 1000).toFixed(2);
  setting.value = `${cadence} rpm`;
}

function tick(timestamp: number) {
  frame = 0;
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  const target = mode === 'exploded' ? 1 : 0;
  const advance = running && mode !== 'exploded' && separation === 0;
  if (advance) {
    const delta = dt * cadence / 60 * tau;
    const driven = delta * (42 / teeth);
    phase = (phase + delta) % tau;
    wheelAngle = (wheelAngle + driven) % tau;
    sprocketAngle = (sprocketAngle + driven) % tau;
    chainTravel = (chainTravel + delta * ringRadius) % chainLength;
    meters += driven * circumference / tau;
    time += dt;
  }
  if (separation !== target) {
    separation = motion.matches ? target : clamp(separation + Math.sign(target - separation) * dt / .66, 0, 1);
    separationPose();
  }
  pose();
  if (timestamp - telemetryTime > 180) {
    updateGauges();
    telemetryTime = timestamp;
  }
  if (advance || separation !== target || (running && mode !== 'exploded')) schedule();
  else lastFrame = 0;
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(tick);
}

function setRunning(value: boolean) {
  running = value;
  play.textContent = running ? 'Pause' : time ? 'Resume' : 'Ride';
  updateGauges();
  if (running) schedule();
}

function updateGear() {
  const spacing = separation ** 2 * (3 - 2 * separation);
  if (teeth !== gears[gear]) {
    // Align a tooth with the incoming tangent at the instant of the shift.
    const delta = sub(crank, add(rear, { x: -135 * spacing, y: -3 * spacing }));
    const normalAngle = Math.atan2(delta.y, delta.x) - Math.acos((gears[gear]! * ringRadius / 42 - ringRadius) / length(delta));
    const step = tau / gears[gear]!;
    sprocketAngle = normalAngle - Math.round((normalAngle - sprocketAngle) / step) * step;
  }
  teeth = gears[gear]!;
  node('rear-gear').innerHTML = cog(teeth, teeth * ringRadius / 42, false);
  routingChain(spacing);
  ratioMark.textContent = `42 : ${teeth}  /  ${(42 / teeth).toFixed(2)} : 1  /  ${gearNames[gear]!.toUpperCase()}`;
  updateGauges();
  pose();
}

const componentButtons = components.map(({ name }, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${i + 1}. ${name}`;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => inspect(selected === i ? -1 : i));
  return button;
});
document.querySelector('.component-buttons')!.append(...componentButtons);

function inspect(index: number) {
  selected = index;
  components.forEach(({ key }, i) => {
    const active = selected === i;
    node(`guide-${key}`).classList.toggle('active', active);
    node(key).classList.toggle('highlight', active);
    componentButtons[i]!.setAttribute('aria-pressed', String(active));
  });
  const details = mode === 'exploded'
    ? 'Select a numbered component to examine it. Choose Ride or Engineering to reassemble.'
    : 'Select a numbered component to trace its position and function.';
  componentNote.textContent = components[selected]?.detail ?? details;
}

const captions: Record<Mode, string> = {
  ride: 'Fig. 5. The touring arrangement, seen from the chain side.',
  engineering: 'Fig. 5a. Axles, articulated joints and transmission ratio.',
  exploded: 'Fig. 5b. The apparatus separated for inspection.',
};

function setMode(next: Mode) {
  mode = next;
  if (mode === 'exploded') setRunning(false);
  play.disabled = mode === 'exploded';
  input.disabled = mode === 'exploded';
  modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  set('axes', 'display', mode === 'engineering' ? 'inline' : 'none');
  set('annotations', 'display', mode === 'ride' ? 'none' : 'inline');
  set('ratio-mark', 'display', mode === 'ride' ? 'none' : 'inline');
  inspection.hidden = mode === 'ride';
  caption.textContent = captions[mode];
  inspect(mode === 'ride' ? -1 : selected);
  resetZoom();
  schedule();
}

modes.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode as Mode)));
play.addEventListener('click', () => setRunning(!running));
input.addEventListener('input', () => {
  cadence = Number(input.value);
  updateGauges();
});
document.querySelectorAll<HTMLInputElement>('[name=gear]').forEach(control => control.addEventListener('change', () => {
  if (control.checked) {
    gear = Number(control.value);
    updateGear();
  }
}));
motion.addEventListener('change', () => {
  if (motion.matches) setRunning(false);
});
document.addEventListener('visibilitychange', () => { lastFrame = 0; });

const zoomIn = byId<HTMLButtonElement>('zoom-in');
const zoomOut = byId<HTMLButtonElement>('zoom-out');
const zoomReset = byId<HTMLButtonElement>('zoom-reset');
let zoom = 1;
let pan: Point = { x: 0, y: 0 };
const pointers = new Map<number, Point>();

function applyZoom() {
  const bounds = viewport.getBoundingClientRect();
  const maxX = bounds.width * (zoom - 1) / 2;
  const maxY = bounds.height * (zoom - 1) / 2;
  pan = { x: clamp(pan.x, -maxX, maxX), y: clamp(pan.y, -maxY, maxY) };
  art.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom})`;
  viewport.classList.toggle('is-zoomed', zoom > 1);
  zoomOut.disabled = zoom === 1;
  zoomReset.disabled = zoom === 1;
  zoomIn.disabled = zoom === 4;
}

function zoomAt(next: number, anchor: Point = { x: 0, y: 0 }) {
  const previous = zoom;
  zoom = clamp(next, 1, 4);
  pan = sub(anchor, scale(sub(anchor, pan), zoom / previous));
  applyZoom();
}

function resetZoom() {
  zoom = 1;
  pan = { x: 0, y: 0 };
  applyZoom();
}

zoomIn.addEventListener('click', () => zoomAt(zoom * 1.45));
zoomOut.addEventListener('click', () => zoomAt(zoom / 1.45));
zoomReset.addEventListener('click', resetZoom);
new ResizeObserver(applyZoom).observe(viewport);
viewport.addEventListener('pointerdown', event => {
  if ((event.target as Element).closest('button') || zoom === 1 || event.button !== 0) return;
  viewport.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  viewport.classList.add('is-dragging');
});
viewport.addEventListener('pointermove', event => {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const next = { x: event.clientX, y: event.clientY };
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    const bounds = viewport.getBoundingClientRect();
    const center = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    const anchor = sub(scale(add(other, previous), .5), center);
    const distance = length(sub(other, previous));
    if (distance > 4) zoomAt(zoom * length(sub(other, next)) / distance, anchor);
  }
  pan = add(pan, scale(sub(next, previous), other ? .5 : 1));
  pointers.set(event.pointerId, next);
  applyZoom();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  viewport.addEventListener(type, event => {
    pointers.delete(event.pointerId);
    if (!pointers.size) viewport.classList.remove('is-dragging');
  });
}
viewport.addEventListener('keydown', event => {
  if (event.target !== viewport) return;
  const arrows: Record<string, Point> = {
    ArrowLeft: { x: 24, y: 0 }, ArrowRight: { x: -24, y: 0 },
    ArrowUp: { x: 0, y: 24 }, ArrowDown: { x: 0, y: -24 },
  };
  if (event.key === '+' || event.key === '=') zoomAt(zoom * 1.45);
  else if (event.key === '-') zoomAt(zoom / 1.45);
  else if (event.key === '0') resetZoom();
  else if (zoom > 1 && arrows[event.key]) {
    pan = add(pan, arrows[event.key]!);
    applyZoom();
  } else return;
  event.preventDefault();
});

const dialog = byId<HTMLDialogElement>('export-dialog');
const download = byId<HTMLButtonElement>('download');
const exportStatus = byId('export-status');

byId('export-open').addEventListener('click', () => {
  exportStatus.textContent = '';
  dialog.showModal();
});

function exportArtwork(clean: boolean): SVGSVGElement {
  const copy = plate.cloneNode(true) as SVGSVGElement;
  if (clean) return copy;
  const ns = 'http://www.w3.org/2000/svg';
  const page = document.createElementNS(ns, 'svg');
  page.setAttribute('width', String(width));
  page.setAttribute('height', String(height));
  page.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const paper = document.createElementNS(ns, 'rect');
  paper.setAttribute('width', String(width));
  paper.setAttribute('height', String(height));
  paper.setAttribute('fill', '#f3e7cd');
  page.append(paper);
  copy.setAttribute('y', '5');
  copy.setAttribute('height', '492');
  page.append(copy);

  const strip = document.createElementNS(ns, 'g');
  const label = (x: number, y: number, content: string, size: number, color: string) => {
    const text = document.createElementNS(ns, 'text');
    for (const [key, value] of Object.entries({ x, y, 'font-size': size, fill: color, 'font-family': 'Georgia, serif' })) {
      text.setAttribute(key, String(value));
    }
    text.textContent = content;
    strip.append(text);
  };
  const rule = document.createElementNS(ns, 'path');
  rule.setAttribute('d', 'M70 498H1030');
  rule.setAttribute('stroke', '#a38c64');
  strip.append(rule);
  label(70, 526, 'The Mechanical Pelican', 23, '#342a1d');
  label(70, 546, captions[mode], 12, '#685642');
  label(480, 527, `${modes.find(button => button.dataset.mode === mode)!.textContent}   ·   ${play.textContent}   ·   Gear ${['I', 'II', 'III'][gear]}   ·   ${setting.value} set`, 15, '#47543d');
  label(480, 547, `${speed.textContent} km/h   ·   ${rpm.textContent} rpm   ·   ${distance.textContent} km`, 13, '#685642');
  page.append(strip);
  return page;
}

download.addEventListener('click', async () => {
  download.disabled = true;
  exportStatus.textContent = 'Preparing PNG…';
  const filename = `the-mechanical-pelican-${mode}.png`;
  let source = '';
  try {
    const svg = exportArtwork(byId<HTMLInputElement>('clean').checked);
    const xml = new XMLSerializer().serializeToString(svg);
    source = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width * 3;
    canvas.height = height * 3;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('PNG unavailable');
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    exportStatus.textContent = 'PNG ready.';
  } catch {
    exportStatus.textContent = 'The PNG could not be created. Please try again.';
  } finally {
    if (source) URL.revokeObjectURL(source);
    download.disabled = false;
  }
});

updateGear();
resetZoom();
