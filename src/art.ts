export const width = 1100;
export const height = 560;
export const rear = { x: 345, y: 409 };
export const front = { x: 755, y: 409 };
export const crank = { x: 543, y: 421 };
export const ringRadius = 43;
export const crankLength = 36;
const wheelRadius = 128;

const line = (d: string, attrs = '') => `<path d="${d}" ${attrs}/>`;
const dot = (x: number, y: number, r: number, attrs = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
const oval = (cx: number, cy: number, rx: number, ry: number, attrs = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs}/>`;
const group = (contents: string, attrs = '') => `<g ${attrs}>${contents}</g>`;
const use = (id: string, attrs = '') => `<use href="#${id}" ${attrs}/>`;
const text = (x: number, y: number, label: string, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${label}</text>`;
const sequence = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const point = (r: number, angle: number) => `${(r * Math.cos(angle)).toFixed(2)},${(r * Math.sin(angle)).toFixed(2)}`;

const bodyShape = 'M593 189 C563 183 548 211 522 215 C477 219 453 214 429 206 C406 203 379 210 349 228 C368 230 387 234 399 244 C423 278 467 290 514 280 C556 272 580 265 598 237 C610 219 610 201 593 189Z';
const neckShape = 'M549 246 C568 231 559 208 566 184 C571 161 597 151 604 136 C613 117 609 90 625 73 C637 60 657 59 673 66 C684 71 687 80 694 87 L688 103 C678 107 669 108 661 111 C652 121 657 141 649 159 C641 177 625 188 623 202 C624 222 619 242 599 255 C579 266 565 260 549 246Z';
const wingShape = 'M576 218 C559 199 533 194 497 197 C460 197 422 213 392 227 L367 244 C402 246 426 253 444 255 C493 267 544 248 576 218Z';
const pouchShape = 'M677 94 C716 104 768 110 841 117 C803 126 774 141 730 143 C699 145 680 133 670 113Z';
const footh = 'M-12 -7 C-6 -12 1 -11 8 -7 C15 -6 21 -3 29 -2 L32 2 C26 2 24 6 19 5 L26 8 C19 8 15 11 8 8 L14 11 C6 12 0 11 -7 8Z';

function feather(length: number, breadth: number, color: string) {
  return `<path d="M0 0Q${-length * .24} ${-breadth} ${-length * .63} ${-breadth * .64}Q${-length * .92} ${-breadth * .44} ${-length} 2Q${-length * .82} ${breadth * .63} ${-length * .5} ${breadth * .71}Q${-length * .19} ${breadth * .66} 0 0Z" fill="${color}" stroke="#624e38" stroke-width=".66"/>
  <path d="M-2 0 Q${-length * .53} ${breadth * .23} ${-length + 4} 2" fill="none" stroke="#685540" stroke-opacity=".62" stroke-width=".57"/>
  ${sequence(6, i => {
    const x = -length * (.24 + i * .112);
    return line(`M${x.toFixed(2)} 1q-3 -3 -${5 + i * .35} -${breadth * (.5 - i * .04)}m${(5 + i * .35).toFixed(2)} ${(breadth * (.5 - i * .04) + 1).toFixed(2)}q-4 3 -8 ${(breadth * (.44 - i * .043)).toFixed(2)}`, 'fill="none" stroke="#76614a" stroke-width=".43" opacity=".66"');
  })}`;
}

const bill = group(
  line(pouchShape, 'fill="#b7774f" stroke="#503c2c" stroke-width="1.2"') +
  line(pouchShape, 'fill="url(#pouch-hatch)" opacity=".49"') +
  line('M678 109 Q712 142 757 135 Q789 130 823 121 M684 117 Q708 139 744 139 M697 122 Q725 137 753 132 M704 119 Q733 132 777 129', 'class="fine" opacity=".72"') +
  line('M678 83 C709 86 728 94 750 99 L842 115 Q850 118 841 123 Q843 117 833 118 L729 110 C706 108 693 107 678 102 Q672 94 678 83Z', 'fill="#c79057" stroke="#4d3626" stroke-width="1.3"') +
  line('M682 87 C711 92 730 100 757 104 L835 116 M688 95 C719 100 740 105 776 110 L837 117 M696 105 Q743 112 826 117', 'class="fine"') +
  line('M700 93q10 3 19 7m-13-3q10 4 22 6m5 1 11 3m-63-8 9 2', 'class="fine"') +
  line('M696 95q5-1 8 2q-4 0-8-2Z', 'fill="#66442c"')
);

const wing = group(
  line(wingShape, 'fill="#c3a783" stroke="#594432" stroke-width="1.4"') +
  group(sequence(14, i => {
    const colors = ['#7c6a51', '#9b8261', '#ac9472', '#b69c77', '#c4ab83'];
    return group(feather(141 - i * 3.7, 9.5 - i * .23, colors[Math.min(4, Math.floor(i / 2))]!), `transform="translate(${(523 + i * 3.2).toFixed(1)} ${(240 - i * 2.05).toFixed(1)}) rotate(${(2 - i * 1.3).toFixed(1)})"`);
  }) + sequence(13, i => group(feather(62 - i * 1.8, 8.6, i > 5 ? '#e5d3aa' : '#cbb18a'), `transform="translate(${(485 + i * 6.1).toFixed(1)} ${(211 + Math.sin(i / 4) * 11).toFixed(1)}) rotate(${(-11 + i * 1.3).toFixed(1)})"`))
  + sequence(10, i => group(feather(32 - i * .72, 6, '#ead9b5'), `transform="translate(${492 + i * 7} ${(201 + Math.sin(i / 5) * 10).toFixed(1)}) rotate(${-14 + i * 3})"`)), 'clip-path="url(#wing-clip)"') +
  line('M399 225 Q452 200 491 200 M463 207 Q492 196 526 201 Q557 201 573 217', 'fill="none" stroke="#f8eaca" stroke-width="1.65" opacity=".7"')
);

const foot = line(footh, 'fill="#b48b60" stroke="#55412c" stroke-width="1.3"') +
  line('M-8 -3Q4 -6 29 1 M-3 0 Q9 0 23 7 M-6 2 Q1 3 12 10 M-5 -5L-2 3 M1 -6L4 3 M8 -4l3 5 M16 -2l2 5', 'class="fine"');

const defs = `<defs>
  <style>
    .outline{stroke:#553f2d;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round}
    .fine{fill:none;stroke:#67513a;stroke-width:.7;stroke-linecap:round}
    .draft{fill:none;stroke:#865438;stroke-width:.8;stroke-dasharray:4 4}
    .label{font:italic 16px Georgia,serif;fill:#654a34;paint-order:stroke;stroke:#f3e7cd;stroke-width:3px;stroke-linejoin:round}
    .index{font:11px Georgia,serif;fill:#603d28;text-anchor:middle;dominant-baseline:central}
    .spec{font:11px Arial,sans-serif;letter-spacing:1.65px;fill:#6c5136}
    .guide circle{fill:#f4e7ca;stroke:#986e4e;stroke-width:.85}
    .guide.active .label,.guide.active .index{fill:#7e361c}
    .guide.active .draft,.guide.active circle{stroke:#7e361c;stroke-width:1.6}
    .highlight{filter:url(#ink-highlight)}
  </style>
  <pattern id="metal-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V4" stroke="#4d4a33" stroke-width=".65" opacity=".5"/></pattern>
  <pattern id="feather-hatch" width="5" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><path d="M0 1V6M3 3v3" stroke="#887156" stroke-width=".64" opacity=".52"/></pattern>
  <pattern id="pouch-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><path d="M0 0V4" stroke="#68432e" stroke-width=".72"/></pattern>
  <pattern id="hill-hatch" width="6" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><path d="M0 0V5M3 1v2" stroke="#747657" stroke-width=".7" opacity=".58"/></pattern>
  <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
  <filter id="ink-highlight" x="-14%" y="-14%" width="128%" height="128%"><feDropShadow dx="0" dy="0" stdDeviation="1.9" flood-color="#a5522c" flood-opacity=".82"/></filter>
  <clipPath id="wing-clip">${line(wingShape)}</clipPath>
  <clipPath id="bird-body-clip">${line(bodyShape)}</clipPath>
  <clipPath id="bird-neck-clip">${line(neckShape)}</clipPath>
  <g id="bill-art">${bill}</g>
  <g id="wing-art">${wing}</g>
  <g id="foot-art">${foot}</g>
  <g id="study-bill">${line('M20 58Q26 53 24 42Q22 28 35 25Q48 23 53 34 M24 42Q35 53 43 47', 'class="outline" fill="#e1cba5"')}${use('bill-art', 'transform="translate(-312 -12) scale(.54)"')}${dot(39, 32, 2.2, 'fill="#4e3929"')}${line('M22 64H112M22 61v6m90-6v6', 'class="draft"')}</g>
  <g id="study-wing">${use('wing-art', 'transform="translate(-169 -73) scale(.48)"')}${line('M12 61H109M12 58v6m97-6v6', 'class="draft"')}</g>
  <g id="study-foot">${line('M36 8q-8 15 4 24l9 12', 'stroke="#a5815e" stroke-width="8" fill="none"')}${line('M36 8q-8 15 4 24l9 12', 'class="fine"')}${use('foot-art', 'transform="translate(52 43) scale(1.48)"')}${line('M34 59h69v5H34zm5 5v5m58-5v5', 'class="outline" fill="#868065"')}</g>
</defs>`;

function wheel() {
  const spokes = sequence(36, i => {
    const angle = i * Math.PI / 18;
    return line(`M${point(i % 2 ? 11 : 9, angle + (i % 2 ? .77 : -.77))}L${point(117.5, angle)}`, `stroke="${i % 2 ? '#6d6655' : '#85735c'}" stroke-width=".85"`) +
      line(`M${point(115, angle)}L${point(119, angle)}`, 'stroke="#715332" stroke-width="1.7"');
  });
  return dot(0, 0, wheelRadius, 'fill="none" stroke="#3b372d" stroke-width="5.9"') +
    dot(0, 0, 128.3, 'fill="none" stroke="#847457" stroke-width="1.2"') +
    dot(0, 0, 125.8, 'fill="none" stroke="#b09a6d" stroke-width=".75"') +
    dot(0, 0, 121.8, 'fill="none" stroke="#594b35" stroke-width="4"') +
    dot(0, 0, 121.2, 'fill="none" stroke="#c19360" stroke-width="1.45"') +
    dot(0, 0, 118.25, 'fill="none" stroke="#594d38" stroke-width=".95"') +
    dot(0, 0, 129.1, 'fill="none" stroke="#e0c495" stroke-dasharray="1 3" stroke-width="1" opacity=".58"') +
    spokes + line('M0 -119v10', 'stroke="#583f2b" stroke-width="2.4"') +
    dot(0, 0, 13, 'fill="#a99972" class="outline"') +
    dot(0, 0, 9.3, 'fill="url(#metal-hatch)" class="outline"') +
    dot(0, 0, 4.5, 'fill="#d9b680" class="outline"');
}

function tube(path: string, thickness: number, color = '#666f50') {
  return line(path, `fill="none" stroke="#483e2c" stroke-width="${thickness + 2.7}" stroke-linecap="round" stroke-linejoin="round"`) +
    line(path, `fill="none" stroke="${color}" stroke-width="${thickness}" stroke-linecap="round" stroke-linejoin="round"`) +
    line(path, `fill="none" stroke="url(#metal-hatch)" stroke-width="${thickness}" stroke-linecap="round"`) +
    line(path, `fill="none" stroke="#d7c698" stroke-opacity=".78" stroke-width="${thickness > 5 ? 1.4 : .8}" transform="translate(-1.5 -2)" stroke-linecap="round"`);
}

function bolt(x: number, y: number, r: number) {
  return dot(x, y, r, 'fill="#c6a574" class="outline"') +
    line('M-4 -1 0-4 4-2 4 2 0 4-4 2Z', `transform="translate(${x} ${y}) scale(${r / 8})" fill="#e0c59a" stroke="#654c34" stroke-width="1.4"`) +
    line(`M${x - r / 4} ${y - r / 5}l${r / 2} ${r / 2.5}`, 'class="fine"');
}

const frame = group(
  tube('M345 409L472 293', 6, '#788063') + tube('M345 410L543 421', 8) +
  tube('M472 289L543 421L696 312L683 276Z', 11) +
  tube('M474 294L459 259 M681 279L672 252', 7, '#978a6b') +
  group(line('M467 286l12 23m-9-24 13 22m39 75 13 27m-9-28 15 27m139-126 11 28m-8-30 12 28', 'stroke="#c2a069" stroke-width="2.3" fill="none"') +
  line('M539 415Q547 408 556 405 M531 422H551', 'class="fine"')) +
  group(text(554, 294, 'P E L E C A N', 'fill="#e8d4a6" font-family="Georgia,serif" font-size="7.5" transform="rotate(-3 554 294)"')) +
  bolt(345, 409, 8) + bolt(543, 421, 12) + bolt(680, 279, 7), 'id="frame"'
);

const fork = group(
  tube('M681 270 L700 327 Q719 370 755 409', 9) +
  tube('M693 313 Q707 365 742 404', 4, '#8a8d69') +
  line('M693 306l11-3 5 15-12 5Z', 'fill="#b99b64" class="outline"') +
  tube('M680 270 L674 248 Q673 238 687 236 L710 235 Q728 234 728 220 Q728 209 714 210 L693 217', 6, '#a08d66') +
  line('M693 217l15-6 M717 210l4 2', 'fill="none" stroke="#533e2a" stroke-width="6.3" stroke-linecap="round"') +
  line('M701 213q16 18 2 35q-8 10-19 9', 'class="fine"') +
  line('M719 222q-3 8-11 11', 'fill="none" stroke="#a58051" stroke-width="2"') +
  line('M698 309q25-14 40-6q15 9 18 26', 'class="fine"') +
  bolt(755, 409, 8), 'id="fork"'
);

const saddle = group(
  line('M439 251Q466 265 490 251 M444 252q8 20 20 8q14-13 22-10', 'fill="none" stroke="#6b543c" stroke-width="2.1"') +
  line('M424 242Q434 235 456 239 Q472 245 501 245 Q509 248 503 252 Q492 254 478 254 L443 255 Q425 253 424 242Z', 'class="outline" fill="#765238"') +
  line('M428 242Q443 239 459 243Q478 247 500 248', 'fill="none" stroke="#c79b6b" stroke-width="1.65" stroke-dasharray="2 2"') +
  sequence(6, i => dot(432 + i * 11, 249 + Math.sin(i / 2) * 2.6, 1, 'fill="#dac08f"')), 'id="saddle"'
);

export function cog(teeth: number, radius: number, large: boolean) {
  const step = Math.PI * 2 / teeth;
  const edge = sequence(teeth, i => {
    const angle = i * step;
    return `${point(radius - 1.8, angle - step * .5)} ${point(radius - 1.3, angle - step * .29)} ${point(radius + 2.3, angle - step * .17)} ${point(radius + 2.3, angle + step * .17)} ${point(radius - 1.3, angle + step * .29)} `;
  });
  return `<polygon points="${edge}" fill="#b38b58" class="outline"/>` +
    dot(0, 0, radius - 4.2, 'fill="#d3b37e" stroke="#765533" stroke-width=".8"') +
    dot(0, 0, radius - 6, 'fill="url(#metal-hatch)" stroke="#816139" stroke-width=".7"') +
    sequence(large ? 5 : 4, i => `<g transform="rotate(${i * (large ? 72 : 90)})">${oval(0, -radius * .54, radius * .15, radius * .22, 'fill="#f0e2c1" stroke="#644e34" stroke-width="1"')}${dot(0, -radius + (large ? 8 : 3.5), 1.15, 'fill="#7c5c37"')}</g>`) +
    dot(0, 0, large ? 13 : 7, 'fill="#ac895f" class="outline"') + bolt(0, 0, large ? 8 : 5);
}

const body = group(
  line('M443 224 Q404 209 355 221 L319 238 Q349 241 373 247 L341 251 Q377 262 421 259 L456 247Z', 'fill="#a99271" class="outline"') +
  sequence(8, i => group(feather(82 - i * 2, 6, i < 4 ? '#bdaa87' : '#dac6a0'), `transform="translate(${408 + i * 4} ${233 + i * 3}) rotate(${-5 + i * 2})"`)) +
  line(bodyShape, 'fill="#e7d6b3" class="outline"') +
  group(line(bodyShape, 'fill="url(#feather-hatch)"') +
    line('M375 228Q444 274 495 262Q558 244 596 239Q558 292 495 290L399 277Z', 'fill="#a88c62" opacity=".27"') +
    sequence(30, i => {
      const x = 411 + i * 5.8;
      const y = 257 + Math.sin(i / 7) * 14;
      return line(`M${x} ${y}q14 6 29-6m-${22 + i % 4} 8q10 4 22-4`, 'class="fine" opacity=".7"');
    }), 'clip-path="url(#bird-body-clip)"') +
  line('M381 227Q420 206 450 216 M467 277Q539 284 587 245', 'fill="none" stroke="#fbefd6" stroke-width="2" opacity=".76"') +
  group(wing, 'id="wing"'), 'id="body"'
);

const neck = group(
  line(neckShape, 'fill="#efdfbc" class="outline"') +
  group(line('M615 71Q634 92 622 129Q613 153 588 183Q573 220 594 250L628 253 666 162 666 101 685 83 670 62Z', 'fill="url(#feather-hatch)" opacity=".78"') +
    sequence(31, i => {
      const t = i / 30;
      const x = 569 + 52 * t + 15 * Math.sin(t * Math.PI);
      const y = 233 - 145 * t;
      return line(`M${x.toFixed(1)} ${y.toFixed(1)}q8 4 18 -1m-15 4q6 4 9 2`, 'class="fine" opacity=".55"');
    }) +
    sequence(13, i => line(`M${(613 + i * 2.05).toFixed(2)} ${(155 + i * 2.3).toFixed(2)}q-3 10 -16 17`, 'class="fine" opacity=".66"')), 'clip-path="url(#bird-neck-clip)"') +
  line('M575 211C575 176 609 164 619 137C632 113 614 94 635 76 C643 70 654 69 665 72', 'fill="none" stroke="#fff1d2" stroke-width="2.8" opacity=".9"') +
  line('M618 88q-5-14 10-20m-3 14q-1-12 11-16m-6 12q5-12 17-11m-34 34q-3-13 3-21', 'class="fine"') +
  group(use('bill-art') +
    line('M660 85q9-6 16 1l4 9q-13 6-22-1Z', 'fill="#bd8a5e" stroke="#85603c" stroke-width=".8"') +
    group(oval(667, 90.5, 6.2, 5.1, 'fill="#f3d9a3" stroke="#58402c" stroke-width="1.1"') +
      dot(668, 90.4, 3.45, 'fill="#402f22"') + dot(669.05, 89.25, 1.05, 'fill="#fff2cd"'), 'id="eye"') +
    line('M661 90q6 4 13 0', 'class="fine" id="lid" opacity="0"') +
    line('M654 84q11-7 19-1m-25 16q9 5 21 2', 'class="fine"'), 'id="head"'), 'id="neck"'
);

function wheelAssembly(id: string, x: number, y: number) {
  return group(group(group(wheel(), `id="${id}-spin"`), `transform="translate(${x} ${y})"`), `id="${id}"`);
}

const plant = (x: number, y: number, scale: number) => group(
  sequence(7, i => {
    const end = (i - 3) * 5.5;
    const rise = 12 + (3 - Math.abs(i - 3)) * 6 + i % 3 * 3;
    return line(`M0 0 Q${end * .28} ${-rise * .66} ${end} ${-rise} M${end * .62} ${-rise * .71}q${end * .5 - 4} -4 ${end * .3 - 4} -7 q4 2 5 6`, 'fill="none" stroke="#6f7251" stroke-width=".85"');
  }), `transform="translate(${x} ${y}) scale(${scale})"`);

function landscapeTile() {
  const distant = 'M0 370Q60 369 132 340T270 334Q338 341 410 365T547 353Q609 311 678 332T807 358Q880 375 942 337T1062 358Q1085 370 1100 370V458H0Z';
  const near = 'M0 425Q68 428 130 407T293 417Q381 447 468 419T598 426Q670 450 745 416T884 417Q951 436 1007 420T1100 425V499H0Z';
  return group(
    line(distant, 'fill="#9a9970" opacity=".2" stroke="#7f805e" stroke-width="1.25"') +
    line(distant, 'fill="url(#hill-hatch)" opacity=".23"') +
    line('M16 373Q89 370 151 344T286 341 M175 350Q232 331 291 351L365 374 M581 364Q620 328 672 341L743 358 M892 369Q949 340 982 350T1069 375', 'fill="none" stroke="#777a56" stroke-width=".85" opacity=".47"') +
    line(near, 'fill="#9a9564" opacity=".24" stroke="#747652" stroke-width="1.05"') +
    sequence(37, i => {
      const x = (26 + i * 43) % width;
      const y = 427 + Math.sin(x / 39) * 11 + i % 5 * 5;
      return plant(x, y, .38 + (i % 6) * .095);
    }), 'id="landscape-tile"'
  );
}

function roadTile() {
  return group(
    line('M0 538H1100', 'stroke="#6c5a40" stroke-width="1" opacity=".8"') +
    line('M0 547H1100', 'stroke="#8a7755" stroke-dasharray="6 4 15 7" opacity=".56"') +
    sequence(69, i => {
      const x = (35 + i * 69) % width;
      const y = 504 + ((i * 19) % 46);
      return line(`M${x} ${y}q4 -2 ${4 + i % 10} -1`, 'stroke="#8a7652" stroke-width=".75" fill="none" opacity=".51"');
    }) + sequence(18, i => plant((49 + i * 137) % width, 501 + i % 4 * 8, .37 + i % 3 * .15)), 'id="road-tile"'
  );
}

export const components = [
  { key: 'rider', name: 'Rider', detail: 'The neck makes small corrections as the pelvis rises and falls. The folded wing adjusts the balance.', normal: [622, 155], exploded: [622, 128], label: [103, 133], split: [97, 129] },
  { key: 'saddle', name: 'Saddle', detail: 'A shallow leather saddle carries the front of the pelvis and leaves the tail free to move.', normal: [442, 246], exploded: [414, 282], label: [108, 244], split: [78, 271] },
  { key: 'rear-wheel', name: 'Rear wheel', detail: 'The driven hub carries a crossed-spoke wheel. Each crank turn drives the wheel by the selected transmission ratio.', normal: [345, 410], exploded: [251, 416], label: [78, 456], split: [66, 418] },
  { key: 'frame', name: 'Frame', detail: 'Brazed joints connect the seat tube, down tube and stays, carrying the rider’s load through the two hubs.', normal: [591, 385], exploded: [591, 362], label: [504, 510], split: [433, 503] },
  { key: 'drive', name: 'Transmission', detail: 'The 42-tooth chainring drives the selected rear sprocket. The pedals stay level while the cranks turn.', normal: [543, 421], exploded: [595, 480], label: [491, 474], split: [601, 529] },
  { key: 'fork', name: 'Steering fork', detail: 'The offset fork carries the front axle ahead of the steering axis. A looped cable gives the brake room to move.', normal: [707, 342], exploded: [732, 317], label: [862, 241], split: [885, 235] },
  { key: 'front-wheel', name: 'Front wheel', detail: 'The front hub rolls freely at road speed. Crossed spokes distribute the load around the rim.', normal: [755, 410], exploded: [862, 416], label: [965, 461], split: [963, 445] },
] as const;

const annotations = group(
  components.map(({ key, name, normal, label }, i) =>
    group(line(`M${label[0]} ${label[1]} L${(label[0] + normal[0]) / 2} ${label[1]} L${normal[0]} ${normal[1]}`, 'class="draft"') +
      dot(normal[0], normal[1], 3, 'class="endpoint"') +
      dot(label[0], label[1], 9) +
      text(label[0], label[1], String(i + 1), 'class="index"') +
      text(label[0] + 15, label[1] - 13, name, 'class="label"'), `id="guide-${key}" class="guide"`)
  ).join(''), 'id="annotations" display="none"'
);

const axes = group(
  line('M177 409H916 M543 333V484 M345 264V547 M755 264V547 M646 196L780 464 M450 249L564 465 M345 391V427 M755 391V427', 'class="draft" opacity=".64"') +
  dot(crank.x, crank.y, crankLength, 'class="draft"') +
  dot(crank.x, crank.y, ringRadius, 'class="draft" opacity=".48"') +
  line('M344 320v-16h411v16 m-421-10h21 m390 0h21', 'class="draft" opacity=".64"') +
  text(468, 302, 'W H E E L B A S E', 'class="spec"') +
  group(line('', 'id="near-joint-path" class="draft"') + line('', 'id="far-joint-path" class="draft"') +
    sequence(6, i => dot(0, 0, i % 3 === 1 ? 4 : 3, `id="joint-${i}" fill="#f3e7cd" stroke="#8c4629" stroke-width="1.2"`))),
  'id="axes" display="none"'
);

function pedal(id: string) {
  return group(line('M-15 -1H25V5H-15Z', 'fill="#877b61" class="outline"') +
    line('M-12 0H22', 'stroke="#e1bb7e" stroke-width="1.2" stroke-dasharray="2 2"') +
    line('M-9 5l4-13q5-4 10 0l6 13', 'fill="none" stroke="#6b553d" stroke-width="1.1"') +
    bolt(0, 2, 3.8), `id="${id}"`);
}

function leg(id: string, rearLeg = false) {
  return group(line('', `id="${id}-edge" fill="none" stroke="#5d4834" stroke-width="${rearLeg ? 11 : 13}" stroke-linecap="round" stroke-linejoin="round"`) +
    line('', `id="${id}-fill" fill="none" stroke="${rearLeg ? '#997850' : '#c6a171'}" stroke-width="${rearLeg ? 8 : 10}" stroke-linecap="round" stroke-linejoin="round"`) +
    line('', `id="${id}-shine" class="fine" stroke-dasharray="1 2.6"`),
  `id="${id}"`);
}

export const artwork = `<svg id="plate" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="plate-title plate-desc">
  <title id="plate-title">The Mechanical Pelican, plate five</title>
  <desc id="plate-desc">A detailed sepia illustration of a pelican riding a brass and green bicycle through an engraved landscape.</desc>
  ${defs}
  <defs>${landscapeTile()}${roadTile()}</defs>
  <path fill="#f3e7cd" d="M0 0H1100V560H0z"/>
  <g id="landscape">
    <g id="hills">${use('landscape-tile', 'x="-1100"')}${use('landscape-tile')}${use('landscape-tile', 'x="1100"')}</g>
    <g id="birds" fill="none" stroke="#766f52" stroke-width="1.3" opacity=".58"><path d="M858 136q8-11 17 1q10-8 20-5m14 14q7-7 13 1q8-5 14-1m-37-23q4-6 10 1q6-5 12-3"/></g>
    <g id="road">${use('road-tile')}${use('road-tile', 'x="1100"')}</g>
    <ellipse cx="550" cy="535" rx="237" ry="7" fill="#6d5537" opacity=".12"/>
  </g>
  <path d="M18 45V19H45m1010 0h27v26m0 470v26h-27m-1010 0H18v-26" fill="none" stroke="#ad956b" stroke-width="1"/>
  ${text(38, 42, 'TABULA V', 'class="spec"')}
  ${text(38, 64, 'The touring apparatus', 'class="label"')}
  ${group(text(1058, 42, 'SOCIETAS MECHANICA', 'class="spec" text-anchor="end"') +
    text(1058, 64, 'Observations from the towpath', 'class="label" text-anchor="end"'), 'id="plate-inscription"')}
  ${wheelAssembly('rear-wheel', rear.x, rear.y)}
  ${wheelAssembly('front-wheel', front.x, front.y)}
  ${group(line('', 'id="far-crank" fill="none" stroke="#725a3c" stroke-width="8" stroke-linecap="round"') + pedal('far-pedal') + leg('far-leg', true) + group(use('foot-art'), 'id="far-foot"'), 'id="far-mechanics"')}
  ${frame}${fork}${saddle}
  <g id="drive">
    <g id="rear-gear-position" transform="translate(${rear.x} ${rear.y})"><g id="rear-gear"></g></g>
    <g transform="translate(${crank.x} ${crank.y})"><g id="ring">${cog(42, ringRadius, true)}</g></g>
    <path id="chain-shadow" fill="none" stroke="#483a2d" stroke-width="4.3"/>
    <path id="chain" fill="none" stroke="#c5a371" stroke-width="2" stroke-dasharray="3.1 3.33"/>
    <path id="near-crank-edge" fill="none" stroke="#594530" stroke-width="10" stroke-linecap="round"/>
    <path id="near-crank" fill="none" stroke="#b7a17b" stroke-width="7" stroke-linecap="round"/>
    ${pedal('near-pedal')}
  </g>
  ${leg('near-leg')}
  ${group(use('foot-art'), 'id="near-foot"')}
  ${group(body + neck, 'id="rider"')}
  ${axes}${annotations}
  ${text(1058, 94, '', 'id="ratio-mark" class="spec" text-anchor="end" display="none"')}
  <path fill="#82734e" filter="url(#paper-grain)" opacity=".14" pointer-events="none" style="mix-blend-mode:multiply" d="M0 0H1100V560H0z"/>
</svg>`;
