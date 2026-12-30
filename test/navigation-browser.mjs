// Run after the static build. All requests terminate here, including report lookups.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const origin = 'http://127.0.0.1:4321';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ['--disable-background-networking'],
});
try {
  const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  const errors = [];
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/api/stripe/session') return route.fulfill({ json: { ok: true } });
    if (url.pathname === '/api/stripe/orders') return route.fulfill({ json: { rows: [], count: 0 } });
    if (url.pathname === '/api/stripe/status') return route.fulfill({ json: { sales: false } });
    const path = url.pathname === '/' ? '/index' : url.pathname;
    const file = 'dist' + path + (path.includes('.') ? '' : '.html');
    if (route.request().method() === 'GET' && existsSync(file)) return route.fulfill({ path: file });
    errors.push(path);
    return route.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4500);
  page.on('pageerror', e => errors.push(e.message));
  const click = selector => page.locator(selector).click();
  const size = (width, height = 844) => page.setViewportSize({ width, height });
  await page.goto(origin + '/love-tarot');
  await page.evaluate(() => document.fonts.ready);
  for (const w of [320, 360, 390, 430, 480, 481, 519, 520, 615, 616, 768, 1024, 1100, 1101, 1179, 1180, 1210, 1211, 1279, 1280, 1310, 1311, 1351, 1440, 1540, 1541, 1610, 1611, 1840, 1920]) {
    await size(w);
    const fits = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('header .brand, #links > a, .navGroup > button, .mobileReport, .savedBtn, #menu')]
        .map(el => el.getBoundingClientRect()).filter(r => r.width);
      return boxes.length === (innerWidth <= 1100 ? 4 : 10) &&
        boxes.every((r, i) => r.height >= 44 && r.right <= innerWidth && (!i || boxes[i-1].right < r.left));
    });
    assert.ok(fits, 'Header at ' + w);
  }
  for (const width of [1440, 390]) {
    await size(width);
    const mobile = width === 390;
    await page.goto(origin + '/love-tarot');
    if (mobile) {
      await click('#menu');
      await click('#mobile-links details:first-of-type summary');
    } else {
      await page.locator('[popovertarget="nav-tools"]').press('ArrowDown');
      assert.ok(await page.locator('#nav-tools a:first-of-type').first().evaluate(a => a === document.activeElement));
    }
    assert.equal(await page.locator('header .toolColumns a:visible').count(), 7);
    await click('header a[href="/six-card-tarot"]:visible');
    await page.waitForURL(origin + '/six-card-tarot');
    assert.equal(await page.locator('header [data-account]').getAttribute('popovertarget'),null);
    assert.equal(await page.locator('#nav-library').count(),0);
    await click('footer [data-action="history"]');
    await page.locator('dialog[open] a[href="/my-reports"]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('footer [data-action="history"]:focus').waitFor();
    await click('footer a[href="/my-reports"]');
    await page.getByText('No orders saved', { exact: false }).waitFor();
    await click('footer a[href$="#recover"]');
    await page.getByRole('button', { name: 'Email me a link' }).waitFor();
    await click('header .navPremium:visible');
    await page.waitForURL(origin + '/six-card-report');
    await click('header .brand');
    await page.waitForURL(origin + '/');
    if (mobile) await click('#menu');
    const libraryLink = (mobile ? '#mobile-links' : '#links') + ' > a[href="/tarot-card-meanings"]';
    await click(libraryLink);
    const library = origin + '/tarot-card-meanings';
    await page.waitForURL(library);
    assert.equal(await page.locator(libraryLink).getAttribute('aria-current'), 'page');
    for (const suit of ['Major Arcana', 'Cups', 'Wands', 'Swords', 'Pentacles', '']) {
      await click('#library button[data-suit="' + suit + '"]');
      assert.equal(await page.locator('#groups a[data-name]:visible').count(), !suit ? 78 : suit === 'Major Arcana' ? 22 : 14);
    }
    await page.fill('#find', 'the moon');
    await click('.libFull');
    await page.waitForURL(library + '/the-moon');
    assert.equal(await page.locator(libraryLink).getAttribute('aria-current'), 'page');
    await click('header .brand');
    await click('main a[href="/tarot-card-meanings#cups"]');
    await page.waitForURL(library + '#cups');
    for (const hash of ['cups', 'minor-arcana', 'major-arcana', 'pentacles', 'swords', 'wands']) {
      if (hash !== 'cups') {
        await page.fill('#find', 'the moon');
        await page.goto(library + '#' + hash);
      }
      await page.waitForFunction(id => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.height > 0 && rect.top >= -1 && rect.top < 100;
      }, hash);
    }
    console.log('Passed menu, library, saved readings, reports, recovery and card categories at ' + width);
  }
  await size(1440);
  await click('[popovertarget="nav-tools"]');
  await size(390, 568);
  await page.locator('#nav-tools').waitFor({ state: 'hidden' });
  await click('#menu');
  await click('#mobile-links details:first-of-type summary');
  await click('#mobile-links a[href="/tarot-card-combinations"]');
  await page.waitForURL(origin + '/tarot-card-combinations');
  assert.deepEqual(errors, []);
  console.log('Passed 30 header widths and short-screen menu checks.');
} finally {
  await browser.close();
}
