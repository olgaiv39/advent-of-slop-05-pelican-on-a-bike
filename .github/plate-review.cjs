const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const url = process.env.PLATE_URL || 'http://127.0.0.1:4173/advent-of-slop-05-pelican-on-a-bike/';
const downloads = path.resolve('plate-downloads');
const issues = [];

async function eventually(fn, attempts = 50) {
  for (let i = 0; i < attempts; i++) {
    try { const result = await fn(); if (result) return result; } catch {}
    await wait(120);
  }
  throw new Error('Timed out waiting for ' + fn);
}

async function browser() {
  const port = await eventually(async () => {
    const file = await fs.readFile(path.join(process.env.PLATE_CHROME_PROFILE, 'DevToolsActivePort'), 'utf8');
    return file.split('\n')[0];
  }, 250);
  const tabs = await eventually(async () => (await fetch(`http://127.0.0.1:${port}/json/list`)).json(), 150);
  const ws = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  const pending = new Map();
  let next = 0;
  ws.addEventListener('message', event => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      if (data.error) reject(new Error(JSON.stringify(data.error)));
      else resolve(data.result);
      pending.delete(data.id);
    }
    if (data.method === 'Runtime.exceptionThrown') issues.push(data.params.exceptionDetails.text + ' ' + data.params.exceptionDetails.exception?.description);
    if (data.method === 'Network.responseReceived' && data.params.response.url.startsWith(url) && data.params.response.status >= 400) issues.push(data.params.response.url + ' ' + data.params.response.status);
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++next;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  async function view(width, height, mobile = false) {
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await call('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  }
  async function shot(file, format = 'jpeg') {
    await evaluate('document.fonts.ready.then(() => true)');
    const photo = await call('Page.captureScreenshot', format === 'jpeg' ? { format, quality: 81 } : { format });
    await fs.writeFile(file, Buffer.from(photo.data, 'base64'));
  }
  await call('Runtime.enable');
  await call('Network.enable');
  await call('Page.enable');
  return { ws, call, evaluate, view, shot };
}

(async () => {
  await fs.mkdir('screenshots', { recursive: true });
  await fs.mkdir(downloads, { recursive: true });
  const { ws, call, evaluate: e, view, shot } = await browser();
  const click = selector => e(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const attr = (selector, name) => e(`document.querySelector('${selector}').getAttribute('${name}')`);
  const select = gear => click(`[name=gear][value="${gear}"]`);
  async function go() {
    await call('Page.navigate', { url });
    await eventually(() => e('document.querySelector("#rear-gear polygon") !== null'));
    assert.equal(await e('document.title'), 'The Mechanical Pelican');
    assert.equal(await attr('advent-badge', 'day'), '5');
    assert.equal(await attr('advent-badge', 'name'), 'Pelican on a Bike');
  }
  try {
    await view(1440, 1080);
    await go();
    assert(await e('document.documentElement.scrollWidth <= innerWidth'));
    assert(await e('document.querySelector("advent-badge").shadowRoot.textContent.includes("Share")'));
    assert(await e(`(() => {
      const badge = document.querySelector('advent-badge').shadowRoot;
      const button = badge.querySelector('.share');
      button.click();
      const links = [...badge.querySelectorAll('.menu a')].filter(link => !!link.href);
      const ready = links.length === 4 && badge.querySelector('.menu button').textContent === 'Copy link';
      button.click();
      return ready;
    })()`));
    await shot('screenshots/illustration.jpg');
    await click('[data-mode=engineering]');
    await click('.component-buttons button:nth-child(5)');
    await shot('screenshots/engineering.jpg');
    await click('[data-mode=exploded]');
    await eventually(async () => (await attr('#front-wheel', 'transform')) === 'translate(107.00 6.00)');
    await shot('screenshots/exploded.jpg');
    await view(390, 844, true);
    await go();
    await shot('screenshots/mobile.jpg');
    if (!process.env.PLATE_URL) {
      await view(1200, 630);
      await go();
      await e(`document.head.insertAdjacentHTML('beforeend', '<style>html,body{overflow:hidden}main{width:924px;padding-top:12px}.masthead{padding-bottom:11px}.edition{justify-content:center}.edition span:last-child{display:none}h1{font-size:63px;margin-top:8px}.subtitle{font-size:19px;margin-top:6px}.plate-bar,.controls,.plate-caption,.zoom,.field,footer,advent-badge{display:none}.study{padding:5px}</style>')`);
      await shot('public/preview.png', 'png');
      const preview = await fs.readFile('public/preview.png');
      assert.equal(preview.readUInt32BE(16), 1200);
      assert.equal(preview.readUInt32BE(20), 630);
      console.log('Captured 1200 × 630 social preview.');
    }
    await view(1440, 1080);
    await go();


    await e(`document.querySelector('#cadence').value = '60'; document.querySelector('#cadence').dispatchEvent(new Event('input'))`);
    for (const [gear, ratio, speed] of [[0, 1.5, '11.4'], [1, 2, '15.3'], [2, 3, '22.9']]) {
      await select(gear);
      await click('#play');
      const result = await e(`(async () => {
        const get = id => document.getElementById(id);
        const angle = id => Number(get(id).getAttribute('transform').match(/[\\d.-]+/)[0]);
        const values = () => ({
          crank: angle('ring'), rear: angle('rear-wheel-spin'), front: angle('front-wheel-spin'),
          cog: angle('rear-gear'), chain: Number(get('chain').getAttribute('stroke-dashoffset'))
        });
        const before = values();
        await new Promise(resolve => setTimeout(resolve, 120));
        const after = values();
        for (const side of ['far', 'near']) {
          const digits = id => [...get(id).getAttribute('transform').matchAll(/-?[\\d.]+/g)].map(v => Number(v[0]));
          const pedal = digits(side + '-pedal');
          const foot = digits(side + '-foot');
          if (Math.abs(pedal[0] - foot[0] - 1) > .02 || Math.abs(pedal[1] - foot[1] - 7) > .02) throw Error('Foot slipped');
        }
        return { before, after };
      })()`);
      const delta = key => (result.after[key] - result.before[key] + 360) % 360;
      assert(delta('crank') > 5 && delta('crank') < 100);
      assert(Math.abs(delta('rear') / delta('crank') - ratio) < .003);
      assert(Math.abs(delta('front') - delta('rear')) < .003);
      assert(Math.abs(delta('cog') - delta('rear')) < .003);
      assert.notEqual(result.before.chain, result.after.chain);
      assert.equal(await e('document.querySelector("#speed").textContent'), speed);
      assert.equal(await e('document.querySelector("#rpm").textContent'), '60');
      console.log(`Gear ${gear + 1}: ${(delta('rear') / delta('crank')).toFixed(3)}, ${speed} km/h at 60 rpm; chain, feet and axles synchronized`);
      await click('#play');
      assert.equal(await e('document.querySelector("#rpm").textContent'), '0');
      const paused = await attr('#ring', 'transform');
      await wait(100);
      assert.equal(await attr('#ring', 'transform'), paused);
    }

    await go();
    await click('[data-mode=engineering]');
    await click('.component-buttons button:nth-child(5)');
    assert.equal(await attr('#axes', 'display'), 'inline');
    assert.match(await e('document.querySelector("#component-note").textContent'), /42-tooth/);
    await click('[data-mode=exploded]');
    await eventually(async () => (await attr('#front-wheel', 'transform')) === 'translate(107.00 6.00)');
    assert.equal(await e('document.querySelector("#play").disabled'), true);
    await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    for (const [filename, clean] of [['the-mechanical-pelican-exploded.png', true], ['the-mechanical-pelican-engineering.png', false]]) {
      if (!clean) await click('[data-mode=engineering]');
      await click('#export-open');
      await e(`document.querySelector('#clean').checked = ${clean}`);
      await click('#download');
      const png = await eventually(() => fs.readFile(path.join(downloads, filename)));
      assert.equal(png.readUInt32BE(16), 3300);
      assert.equal(png.readUInt32BE(20), 1680);
      assert(png.length > 200000);
      assert.equal(await e('document.querySelector("#export-status").textContent'), 'PNG ready.');
      await e('document.querySelector("#export-dialog").close()');
    }
    await eventually(async () => (await attr('#front-wheel', 'transform')) === 'translate(0.00 0.00)');
    assert.equal(await e('document.querySelector("#play").disabled'), false);

    await view(390, 844, true);
    await go();
    assert.equal(await e('document.documentElement.scrollWidth'), 390);
    assert(await e('document.querySelector("#plate").getBoundingClientRect().right <= innerWidth'));
    await click('#zoom-in');
    assert(await e('document.querySelector("#viewport").classList.contains("is-zoomed")'));
    const touch = await e(`(() => { const r = document.querySelector('#viewport').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
    await call('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touch.x + 45, y: touch.y }] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pan = () => e('parseFloat(document.querySelector("#art").style.transform.slice(10))');
    const dragged = await pan();
    assert(dragged > 15);
    await e(`document.querySelector('#viewport').focus()`);
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    assert(Math.abs((await pan()) - dragged + 24) < .1);
    await click('#zoom-reset');
    assert(!await e('document.querySelector("#viewport").classList.contains("is-zoomed")'));
    await view(320, 740, true);
    assert.equal(await e('document.documentElement.scrollWidth'), 320);

    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await click('[data-mode=exploded]');
    await e('new Promise(resolve => requestAnimationFrame(() => resolve(true)))');
    assert.equal(await attr('#front-wheel', 'transform'), 'translate(107.00 6.00)');
    assert.deepEqual(issues, []);
    console.log('Desktop, mobile, touch pan, keyboard pan, reduced motion, exploded view and both PNG variants passed.');

  } finally { ws.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
