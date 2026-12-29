// npm run preview in another terminal. Use an isolated, local origin only.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:4321';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const dir = process.env.QA_DIR;
if (dir) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
try {
  const p = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
  p.setDefaultTimeout(4000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin) return route.continue();
    errors.push(url.hostname);
    return route.abort();
  });
  const el = (selector) => p.locator(selector);
  const act = (name) => el('[data-action="' + name + '"]');
  const snap = async (name) => {
    if (dir) await p.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' });
  };
  const open = async (path) => {
    await p.goto(base + path);
    await p.evaluate(() => document.fonts.ready);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' overflow');
  };
  const six = '/six-card-tarot';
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
    await open(six);
    await el('#decline').waitFor();
    await snap('six-' + width);
    const cta = el('#setup .primary');
    const box = await cta.boundingBox();
    console.log(width, height, 'Shuffle bottom', Math.ceil(box.y + box.height));
    if ([320, 375, 390, 430].includes(width)) assert.ok(box.y + box.height <= height);
    if (width <= 960) assert.ok((await el('#analytics').boundingBox()).y >= box.y + box.height);
    await cta.click({ trial: true });
    await el('#reverse').focus();
    if (width === 390) {
      await el('#six-examples').evaluate((n) => n.scrollIntoView());
      await el('.examples img').evaluateAll((images) =>
        Promise.all(
          images.map((image) => {
            image.loading = 'eager';
            return image.decode();
          }),
        ),
      );
      await snap('guide');
      await act('reading-top').click();
      assert.equal(await el('.sixDeck').evaluate((n) => document.activeElement === n), true);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    '/',
    '/tarot-card-generator',
    '/daily-tarot',
    '/love-tarot',
    '/career-tarot',
    '/money-tarot',
    '/three-card-tarot',
    '/tarot-spreads',
    '/tarot-card-meanings',
    '/tarot-card-meanings/the-hermit',
    '/contact',
  ]) {
    await open(path);
    await el('#analytics').waitFor();
    assert.equal(await el('#analytics').evaluate((n) => getComputedStyle(n).position), 'static');
    if (path === '/tarot-spreads') await el('[data-spread="money3"]').click({ trial: true });
    if (path === '/tarot-card-meanings') {
      await el('#find').fill('the hermit');
      await el('.libSingle').waitFor();
      await el('#privacy-settings').click();
      await el('#decline').waitFor();
      await el('#decline').press('Escape');
      await p.reload();
      await p.evaluate(() => scrollTo(0, 0));
    }
    await snap(path.slice(1).replaceAll('/', '-') || 'home');
  }
  for (const path of ['/yes-or-no-tarot', '/free-tarot-reading', '/birth-tarot-card']) {
    await open(path);
    assert.equal(await el('#analytics').count(), 0);
  }
  await open(six);
  await el('.sixDeck').press('Enter');
  const pick = el('[data-index="1"]');
  for (let i = 1; i <= 6; i++) {
    await pick.tap();
    assert.equal(await el('.slots .filled').count(), i);
    if (i === 1) {
      assert.match(await el('.pager span').innerText(), /2 of 6 · Want/);
      await snap('one');
    }
    if ([1, 5, 6].includes(i)) {
      await act('undo-pick').click();
      assert.equal(await el('.slots .filled').count(), i - 1);
      assert.equal(await pick.evaluate((n) => document.activeElement === n), true);
      assert.equal(await el('.slots [aria-current]').count(), 1);
      await pick.press('Enter');
    }
  }
  await snap('ready');
  await act('reveal').click();
  const result = async () => {
    await el('.summary.six').waitFor();
    assert.equal(await el('.summary .orientation:visible').count(), 6);
    assert.equal(await el('.freeConnections strong').count(), 3);
    return [
      await el('.summary a').allInnerTexts(),
      await el('.summary img').evaluateAll((ns) => ns.map((n) => n.src)),
      await el('.freeConnections').innerText(),
    ];
  };
  const original = await result();
  await el('.summary img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await snap('result');
  await el('.rows .moreLink').first().click();
  await el('.returnToReading').waitFor();
  assert.equal(await el('#analytics').count(), 1);
  await el('.returnToReading').click();
  assert.deepEqual(await result(), original);
  assert.equal(await el('#analytics').count(), 1);
  await act('save').click();
  await act('confirm-save').click();
  await act('history').click();
  await el('.record').waitFor();
  await snap('saved');
  assert.equal(await el('.thumbnails small').innerText(), '+3');
  await act('open').click();
  await p.waitForURL((u) => u.hash.startsWith('#saved='));
  assert.deepEqual(await result(), original);
  await snap('reopened');
  await p.getByRole('link', { name: 'Start My Own Reading' }).click();
  await p.waitForURL(base + six);
  await el('#decline').click();
  await p.reload();
  await p.evaluate(() => scrollTo(0, 0));
  await el('#privacy-settings').waitFor();
  assert.equal(await el('#analytics').isVisible(), false);
  await snap('declined');
  await el('#privacy-settings').click();
  assert.equal(await el('#analytics').evaluate((n) => getComputedStyle(n).position), 'fixed');
  await el('#allow').click();
  await el('#privacy-settings').click();
  await el('#decline').click();
  await open('/free-tarot-reading');
  await el('label:has(input[value="six"])').click();
  await el('#setup .primary').click();
  for (let i = 0; i < 6; i++) await pick.click();
  await act('reveal').click();
  await result();
  assert.deepEqual(errors, []);
  console.log('PASS: responsive layout, consent, picks, undo, results, save/restore and Free Reading');
} finally {
  await browser.close();
}
