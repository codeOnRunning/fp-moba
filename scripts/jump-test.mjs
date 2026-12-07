import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => {
  const button = document.querySelector('#start-button');
  return button && !button.disabled;
}, { timeout: 60000 });
await page.locator('#start-button').click();
await page.waitForFunction(() => {
  const state = window.__fpMoba?.state();
  return state?.running && state.grounded && state.player[1] > 0.8;
}, { timeout: 15000 });
await page.waitForTimeout(250);

const before = await page.evaluate(() => window.__fpMoba.state());

// Use a synthetic key event: Playwright's keyboard.press can be swallowed by
// the still-focused start button in headless Chromium.
await page.evaluate(() => {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
});

let peakY = before.player[1];
let peakCharacterY = before.characterY;
let actionAtPeak = '';
let sawAirborne = false;
let landed = false;
for (let i = 0; i < 80; i += 1) {
  await page.waitForTimeout(25);
  const state = await page.evaluate(() => window.__fpMoba.state());
  if (state.player[1] > peakY) {
    peakY = state.player[1];
    actionAtPeak = state.mageAction;
  }
  peakCharacterY = Math.max(peakCharacterY, state.characterY);
  if (!state.grounded) sawAirborne = true;
  if (sawAirborne && state.grounded) {
    landed = true;
    break;
  }
}
await page.evaluate(() => {
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
});
await page.waitForTimeout(250);
const after = await page.evaluate(() => window.__fpMoba.state());

const jumpRise = peakY - before.player[1];
const modelRise = peakCharacterY - before.characterGroundOffset;
const result = {
  jumpRise: Number(jumpRise.toFixed(3)),
  modelRise: Number(modelRise.toFixed(3)),
  sawAirborne,
  landed,
  returnedToGround:
    Math.abs(after.characterY - after.characterGroundOffset) < 0.02,
  actionAtPeak,
  errors,
};
const passed =
  result.jumpRise > 0.5 &&
  result.modelRise > 0.4 &&
  result.sawAirborne &&
  result.landed &&
  result.returnedToGround &&
  result.actionAtPeak === 'Jump_Full_Short' &&
  errors.length === 0;
console.log(JSON.stringify({ ...result, passed }, null, 2));
await browser.close();
process.exitCode = passed ? 0 : 1;
