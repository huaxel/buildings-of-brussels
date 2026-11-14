// Uses the workshop's existing Playwright installation; never opens its private API.
import { chromium, webkit, devices } from '../experiments/paint-brussels/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.argv[2] ?? 'http://127.0.0.1:48748';
const out = new URL('../.amp/in/artifacts/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const errors = [];
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto(base);
  const all = await page.locator('.photo').count();
  const selected = await page.locator('.photo[data-selected="true"]').count();
  assert.ok(all > selected && selected > 0);
  assert.equal(await page.locator('.photo:not([hidden])').count(), selected);
  await page.waitForFunction(() => [...document.querySelectorAll('.photo:not([hidden]) img')]
    .filter(i => i.getBoundingClientRect().top < innerHeight && i.getBoundingClientRect().bottom > 0)
    .every(i => i.complete && i.naturalWidth > 0));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: out + 'brussels-site-desktop.png' });
  const trigger = page.locator('.photo:not([hidden]) a').first();
  const title = await trigger.locator('img').getAttribute('alt');
  await trigger.click();
  assert.ok(await page.locator('#viewer').evaluate(d => d.open));
  await page.waitForFunction(() => document.querySelector('#viewer-image').naturalWidth > 0);
  assert.equal(await page.locator('#viewer-title').textContent(), title);
  assert.ok(await page.locator('#previous').isDisabled());
  await page.screenshot({ path: out + 'brussels-site-viewer.png' });
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.locator('#viewer-title').textContent(), title);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#viewer').evaluate(d => d.open), false);
  assert.equal(await trigger.evaluate(a => a === document.activeElement), true);
  await page.locator('#archive').click();
  assert.equal(await page.locator('.photo:not([hidden])').count(), all);
  // Search for an unselected photograph to catch accidental selection-only search.
  const outside = page.locator('.photo[data-selected="false"] a').first();
  const query = (await outside.getAttribute('data-caption')).split('\n')[0];
  await page.locator('#selected').click();
  await page.locator('#search').fill(query);
  assert.ok(await page.locator('.photo[data-selected="false"]:not([hidden])').count() > 0);
  await page.waitForFunction(() => [...document.querySelectorAll('.photo:not([hidden]) img')].slice(0, 3).every(i => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: out + 'brussels-site-search.png' });
  await page.locator('#search').fill('a-building-that-does-not-exist-77');
  assert.ok(await page.locator('#empty').isVisible());
  await page.screenshot({ path: out + 'brussels-site-empty.png' });
  await page.locator('#clear-search').click();
  assert.equal(await page.locator('.photo:not([hidden])').count(), selected);
  const failedImage = await page.locator('.photo:not([hidden]) a').first().getAttribute('href');
  await page.route(`**${failedImage}`, route => route.abort());
  await page.locator('.photo:not([hidden]) a').first().click();
  await page.locator('#image-error').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#viewer-image').evaluate(img => img.naturalWidth), 0);
  await page.screenshot({ path: out + 'brussels-site-image-error.png' });
  await page.getByRole('button', { name: 'Close photograph' }).click();
  await page.unroute(`**${failedImage}`);
  assert.ok(requests.every(url => new URL(url).origin === new URL(base).origin));
  const nojs = await browser.newContext({ javaScriptEnabled: false });
  const plain = await nojs.newPage();
  await plain.goto(base);
  assert.equal(await plain.locator('.photo:not([hidden])').count(), all);
  assert.ok((await plain.locator('.photo a').first().getAttribute('href')).endsWith('.webp'));
  await nojs.close();
  await context.close();

  const mobileContext = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const mobile = await mobileContext.newPage();
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(base);
  assert.ok(await mobile.evaluate(() => matchMedia('(pointer: coarse)').matches));
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await mobile.waitForFunction(() => document.querySelector('.photo img').naturalWidth > 0);
  await mobile.screenshot({ path: out + 'brussels-site-mobile.png' });
  await mobile.locator('.photo:not([hidden]) a').first().tap();
  await mobile.waitForFunction(() => document.querySelector('#viewer-image').naturalWidth > 0);
  await mobile.screenshot({ path: out + 'brussels-site-mobile-viewer.png' });
  await mobile.getByRole('button', { name: 'Close photograph' }).tap();
  await mobileContext.close();
  assert.deepEqual(errors, []);
  console.log(`Chromium checks passed: ${all} photographs, ${selected} selected; search, empty/error, lightbox, keyboard/focus, touch, no-JS, same-origin assets.`);
} finally {
  await browser.close();
}
if (process.argv.includes('--webkit')) {
  const safari = await webkit.launch();
  try {
    const page = await safari.newPage({ ...devices['iPhone 13'] });
    await page.goto(base);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('.photo:not([hidden]) a').first().tap();
    assert.ok(await page.locator('#viewer').evaluate(d => d.open));
    await page.getByRole('button', { name: 'Close photograph' }).tap();
    console.log('WebKit mobile checks passed: narrow layout, native lightbox and close.');
  } finally {
    await safari.close();
  }
}
