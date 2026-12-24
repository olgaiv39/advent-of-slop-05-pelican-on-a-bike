module.exports = async ({page,assert})=>{
  const engineering=page.locator('[data-mode="engineering"]');
  await engineering.click();
  assert.equal(await engineering.getAttribute('aria-pressed'),'true');
  await page.locator('[data-mode="ride"]').click();
  await page.locator('#cadence').fill('75');
  assert.match(await page.locator('#setting').textContent(),/75/);
  await page.locator('#export-open').click();
  assert.ok(await page.locator('#export-dialog').isVisible());
};
