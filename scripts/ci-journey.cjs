const { readFile } = require('node:fs/promises');

module.exports = async ({page,assert})=>{
  const engineering=page.locator('[data-mode="engineering"]');
  await engineering.click();
  assert.equal(await engineering.getAttribute('aria-pressed'),'true');
  await page.locator('[data-mode="ride"]').click();
  await page.locator('#cadence').fill('75');
  assert.match(await page.locator('#setting').textContent(),/75/);
  await page.locator('#export-open').click();
  assert.ok(await page.locator('#export-dialog').isVisible());
  await page.getByRole('button',{name:'Close download options'}).click();

  await page.clock.install();
  await page.locator('#cadence').fill('60');
  const play=page.locator('#play');
  await play.click();
  assert.equal(await play.textContent(),'Pause');
  for(const [gear,readout] of [[0,'11.4'],[1,'15.3'],[2,'22.9']]){
    await page.locator(`[name=gear][value="${gear}"]`).check();
    assert.equal(await page.locator('#speed').textContent(),readout);
  }
  await page.clock.runFor(2800);
  assert.equal(await page.locator('#rpm').textContent(),'60');
  const wheels = await page.evaluate(() => ['front', 'rear'].map(side =>
    document.getElementById(side + '-wheel-spin').getAttribute('transform')));
  assert.match(wheels[0], /^rotate\(-?[\d.]+\)$/);
  assert.equal(wheels[0], wheels[1]);
  await play.click();
  assert.equal(await play.textContent(),'Resume');
  assert.equal(await page.locator('#speed').textContent(),'0.0');
  const distance=await page.locator('#distance').textContent();
  assert.ok(Number(distance)>0);
  const paused=await page.locator('#ring').getAttribute('transform');
  await page.clock.runFor(1000);
  assert.equal(await page.locator('#ring').getAttribute('transform'),paused);
  await page.locator('[name=gear][value="0"]').check();
  await page.locator('#cadence').fill('20');
  assert.equal(await page.locator('#distance').textContent(),distance);
  await play.click();
  await page.clock.runFor(96);
  assert.notEqual(await page.locator('#ring').getAttribute('transform'),paused);
  await play.click();
  const stopped=await page.locator('#ring').getAttribute('transform');
  const trip=await page.locator('#distance').textContent();
  assert.ok(Number(trip)>=Number(distance));

  await engineering.click();
  await page.clock.runFor(32);
  assert.equal(await page.locator('#axes').getAttribute('display'),'inline');
  assert.match(await page.locator('#ratio-mark').textContent(),/42 : 28\s+\/\s+1\.50 : 1/);
  const joints=page.locator('#axes [id^="joint-"]');
  assert.equal(await joints.count(),6);
  for(const joint of await joints.all()){
    assert.ok(await joint.isVisible());
    assert.match(await joint.getAttribute('transform'),/^translate\(-?[\d.]+ -?[\d.]+\)$/);
  }
  const count=await page.locator('#chain').evaluate(chain=>{
    const [link,gap]=chain.getAttribute('stroke-dasharray').split(/\s+/).map(Number);
    return chain.getTotalLength()/(link+gap);
  });
  assert.ok(count>0&&Math.abs(count-Math.round(count))<1e-8);

  await page.locator('[data-mode="exploded"]').click();
  await page.clock.runFor(32);
  assert.equal(await page.locator('#front-wheel').getAttribute('transform'),'translate(107.00 6.00)');
  assert.ok(await play.isDisabled());
  assert.ok(await page.locator('#cadence').isDisabled());
  assert.equal(await page.locator('#ring').getAttribute('transform'),stopped);
  assert.equal(await page.locator('#distance').textContent(),trip);
  await engineering.click();
  await page.clock.runFor(32);
  assert.equal(await page.locator('#front-wheel').getAttribute('transform'),'translate(0.00 0.00)');
  assert.ok(await play.isEnabled());
  assert.equal(await page.locator('#distance').textContent(),trip);

  await page.locator('#zoom-in').click();
  assert.ok(await page.locator('#viewport').evaluate(el=>el.classList.contains('is-zoomed')));
  await page.locator('#zoom-reset').click();
  assert.ok(await page.locator('#zoom-reset').isDisabled());
  assert.ok(await page.locator('#art').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).isIdentity));

  await page.evaluate(()=>{
    const create=URL.createObjectURL;
    URL.createObjectURL=function(blob){
      if(blob.type.startsWith('image/svg+xml'))window.exportedPlate=blob.text();
      return create.call(this,blob);
    };
  });
  await page.locator('#export-open').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
  assert.equal(download.suggestedFilename(),'the-mechanical-pelican-engineering.png');
  const png=await readFile(await download.path());
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[3300,1680]);
  const svg=await page.evaluate(()=>window.exportedPlate);
  assert.match(svg,/<svg[^>]*id="plate"/);
  assert.match(svg,/id="near-joint-path"/);
  await page.getByRole('button',{name:'Close download options'}).click();
};
