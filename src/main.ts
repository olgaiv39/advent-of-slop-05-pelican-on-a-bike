import './style.css';
import { artwork, cog, components, crank, crankLength, height, rear, ringRadius, width } from './art';
import {
  add, advanceDrive, chainDashes, chainRoute, circumference, clamp, driveMoving, frameStep, frontTeeth, gearRatio, gears,
  initialDrive, length, nextSeparation, rearRadius, riderPose, scale, shiftDrive, speedKmh, sub, tau, type Point,
} from './mechanics';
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

const gearNames = ['Climb', 'Tour', 'Sprint'] as const;

let gear = 1;
let teeth: number = gears[gear]!;
let cadence = Number(input.value);
let mode: Mode = 'ride';
let running = false;
let selected = -1;
let drive = initialDrive();
let chainLength = 1;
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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function routingChain(spacing: number) {
  const { small, center, p1, p2, p3, p4 } = chainRoute(crank, rear, ringRadius, teeth, spacing);
  translate('rear-gear-position', center.x, center.y);
  const d = `M${xy(p1)}L${xy(p2)}A${ringRadius} ${ringRadius} 0 1 1 ${xy(p3)}L${xy(p4)}A${small} ${small} 0 0 1 ${xy(p1)}Z`;
  chain.setAttribute('d', d);
  chainShadow.setAttribute('d', d);
  // An integral number of links keeps the closed SVG path continuous at its seam.
  chainLength = chain.getTotalLength();
  chain.setAttribute('stroke-dasharray', chainDashes(chainLength, ringRadius).join(' '));
  drive.chainTravel %= chainLength;
}

function drawLeg(side: 'near' | 'far', { at, hip, ankle, knee }: ReturnType<typeof riderPose>['near']) {
  const isNear = side === 'near';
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
  const { phase, wheelAngle, sprocketAngle, chainTravel, meters, time } = drive;
  const { bob, far, near } = riderPose(crank, crankLength, phase);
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
  drawLeg('far', far);
  drawLeg('near', near);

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
  speed.textContent = (running ? speedKmh(cadence, teeth) : 0).toFixed(1);
  distance.textContent = (drive.meters / 1000).toFixed(2);
  setting.value = `${cadence} rpm`;
}

function tick(timestamp: number) {
  frame = 0;
  const dt = frameStep(lastFrame, timestamp);
  lastFrame = timestamp;
  const target = mode === 'exploded' ? 1 : 0;
  const advance = driveMoving(running, mode === 'exploded', separation);
  drive = advanceDrive(drive, dt, cadence, teeth, ringRadius, chainLength, advance);
  if (separation !== target) {
    separation = nextSeparation(separation, target, dt, motion.matches);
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
  play.textContent = running ? 'Pause' : drive.time ? 'Resume' : 'Ride';
  updateGauges();
  if (running) schedule();
}

function updateGear() {
  const spacing = separation ** 2 * (3 - 2 * separation);
  if (teeth !== gears[gear]) drive = shiftDrive(drive, gears[gear]!, crank, rear, ringRadius, spacing);
  teeth = gears[gear]!;
  node('rear-gear').innerHTML = cog(teeth, rearRadius(teeth, ringRadius), false);
  routingChain(spacing);
  ratioMark.textContent = `${frontTeeth} : ${teeth}  /  ${gearRatio(teeth).toFixed(2)} : 1  /  ${gearNames[gear]!.toUpperCase()}`;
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
