// Run against a local production build with npm run preview.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://127.0.0.1:4321';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const path = base + '/tarot-card-combinations';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
try {
  const p = await browser.newPage({ reducedMotion: 'reduce' });
  p.setDefaultTimeout(6500);
  p.on('pageerror', (e) => errors.push(e.message));
  let requests = 0;
  p.on('request', (r) => {
    if (r.url().endsWith('/combinations.json')) requests++;
  });
  const el = (s) => p.locator(s);
  const click = (s) => el(s).first().click();
  const show = async (hash = '') => {
    await p.goto('about:blank');
    await p.goto(path + hash);
    await p.waitForFunction(() => !!document.querySelector('#pair-draw').onclick);
  };
  const title = el('.pairText h2');
  const search = el('#pair-search');
  // A first tap just after consent must work even on a slow connection.
  for (const selector of ['.pairChoose', '#pair-draw']) {
    const chunk = '**/_astro/combinations.*.js';
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await p.route(chunk, async route => { await gate; await route.continue(); });
    await p.goto('about:blank');
    await p.goto(path, { waitUntil: 'domcontentloaded' });
    try {
      await click(selector);
      assert.equal(await el('#pair-notice').innerText(), 'Loading cards…');
    } finally {
      release();
    }
    await el(selector === '.pairChoose' ? '#pair-search' : '.pairAsk').waitFor();
    await p.unroute(chunk);
  }
  console.log('PASS first tap with delayed picker script and random draw');
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1280, 720],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    const before = requests;
    await show();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(requests, before);
    if (width >= 375)
      assert.ok(await el('#pair-draw').evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight));
    await click('.pairChoose');
    assert.ok((await el('#pair-picker').boundingBox()).y >= 0);
    assert.equal(await el('[data-choice]:visible').count(), 78);
    await search.fill('2 of Coins reversed');
    await search.press('Enter');
    assert.equal(await search.inputValue(), '');
    assert.ok(await el('[data-choice=two-of-pentacles]').isDisabled());
    await click('[data-choice=knight-of-pentacles]');
    await el('.pairAsk').waitFor();
    assert.equal(await el('.pairTurn b').first().innerText(), 'Reversed');
    assert.equal(await p.evaluate(() => document.activeElement.tagName), 'H2');
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    assert.equal(p.url(), path);
    console.log('PASS layout and keyboard', width);
  }
  await click('#decline');
  await click('#pair-clear');
  await el('.pairChoose').last().press('Enter');
  await search.fill('does not exist');
  await click('#pair-reset');
  await el('.pairFilters button').last().click();
  assert.equal(await el('[data-choice]:visible').count(), 14);
  await click('[data-choice=four-of-pentacles]');
  await p.keyboard.press('Escape');
  await p.reload();
  await el('.pairTurn').last().waitFor();
  assert.equal(await el('.pairName').last().innerText(), 'Four of Pentacles');
  await click('.pairChoose');
  await click('[data-choice=three-of-cups]');
  await el('.pairAsk').waitFor();
  assert.match(
    await el('.pairBody').innerText(),
    /protect a reserve.*make space for friendship.*Hosting friends/,
  );
  await click('.pairExample');
  assert.equal(await title.innerText(), 'A choice or a habit?');
  await el('.pairTurn').last().click();
  assert.equal(await title.innerText(), 'Room to choose again');
  assert.ok(
    await el('.pairTurn')
      .last()
      .evaluate((b) => document.activeElement === b),
  );
  await el('.pairFull').last().click();
  await el('.returnToReading').waitFor();
  assert.match(await el('.combineLink').getAttribute('href'), /#card=the-devil~r$/);
  await click('.returnToReading');
  await el('.pairAsk').waitFor();
  assert.equal(await title.innerText(), 'Room to choose again');
  await p.reload();
  await el('.pairAsk').waitFor();
  assert.equal(await title.innerText(), 'Room to choose again');
  // Simulate successful and denied writes without touching the system clipboard.
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t) => (window.testLink = t) },
      configurable: true,
    }),
  );
  await click('#pair-copy');
  const hash = '#pair=v1.the-lovers~u.the-devil~r';
  assert.equal(await p.evaluate(() => window.testLink), path + hash);
  await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await click('#pair-copy');
  assert.equal(await el('#pair-fallback').inputValue(), path + hash);
  await show(hash);
  await el('.pairAsk').waitFor();
  assert.equal(await title.innerText(), 'Room to choose again');
  await click('#pair-change');
  await search.fill('XVIII');
  await click('[data-choice=the-moon]');
  assert.deepEqual(await el('.pairName').allTextContents(), ['The Moon', 'The Devil']);
  assert.deepEqual(await el('.pairTurn b').allTextContents(), ['Upright', 'Reversed']);
  await click('#pair-clear');
  await el('#pair-reversals').uncheck();
  for (let n = 0; n < 5; n++) {
    await click('#pair-draw');
    await el('.pairAsk').waitFor();
    assert.equal(new Set(await el('.pairName').allTextContents()).size, 2);
    assert.deepEqual(await el('.pairTurn b').allTextContents(), ['Upright', 'Upright']);
  }
  await show('#pair=v1.the-fool~u.the-fool~r');
  assert.match(await el('#pair-notice').innerText(), /valid selection/);
  assert.ok(await title.isHidden());
  await show('#card=the-moon~r');
  assert.equal(await el('.pairName').first().innerText(), 'The Moon');
  await p.route('**/combinations.json', (r) => r.abort());
  await show(hash);
  await el('#pair-retry').waitFor();
  await p.unroute('**/combinations.json');
  await click('#pair-retry');
  await el('.pairAsk').waitFor();
  assert.equal(await title.innerText(), 'Room to choose again');
  const noJS = await browser.newPage({ javaScriptEnabled: false });
  await noJS.goto(path);
  assert.equal(await noJS.locator('.pairGuide summary').count(), 8);
  assert.ok(await noJS.locator('noscript p').isVisible());
  assert.deepEqual(errors, []);
  console.log(
    'PASS selection, search, duplicate guard, restore, details, random, copy, offline retry and no-JS guide',
  );
} finally {
  await browser.close();
}
