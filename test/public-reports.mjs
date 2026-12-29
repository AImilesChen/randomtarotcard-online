// Static release acceptance. All browser requests are served from dist, with no network fallback.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const origin = 'http://127.0.0.1:4321';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const errors = [];
const deny =
  /\/my-reports|\/six-card-report\/create|@example\.test|Simulate payment|\/api\/(?:checkout|preview|manage|simulate)|\/six-card-report#draw=|\/pilot\/|Local demo|Demo only/i;
for (const file of readdirSync('dist', { recursive: true }).filter((f) => /\.(?:html|js)$/.test(f))) {
  if (deny.test(readFileSync('dist/' + file, 'utf8'))) throw Error('Private feature in ' + file);
}
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ['--disable-background-networking'],
});
try {
  const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    const path = u.pathname === '/' ? '/index' : u.pathname;
    const file = 'dist' + path + (path.includes('.') ? '' : '.html');
    if (u.origin !== origin || r.request().method() !== 'GET' || !existsSync(file)) {
      errors.push(u.pathname);
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.goto(origin + '/six-card-report');
  await page.evaluate(() => document.fonts.ready);
  const sources = JSON.parse(readFileSync('content/reports/samples.json', 'utf8'));
  const chapters = await page.locator('.sfChapters li').evaluateAll((items) =>
    items.map((li) => [li.querySelector('a').hash, li.querySelector('blockquote').textContent.slice(1, -1)]),
  );
  const topics = ['love', 'career', 'love', 'personal', 'career', 'love', 'career', 'personal'];
  assert.equal(chapters.length, topics.length);
  for (const [i, [hash, quote]] of chapters.entries()) {
    assert.equal(hash, '#' + topics[i] + '/read');
    assert.ok(quote && JSON.stringify(sources.find((s) => s.id === topics[i])).includes(quote));
  }
  const visible = (q) => page.locator(q).first().waitFor();
  for (const w of [320, 360, 390, 430, 768, 1024, 1101, 1220, 1280, 1331, 1440, 1536, 1920]) {
    await page.setViewportSize({ width: w, height: 860 });
    assert.ok(
      await page.evaluate(() => {
        const rect = (q) => document.querySelector(q).getBoundingClientRect(),
          n = rect('#links');
        return (
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          (!n.width ||
            (n.left >= rect('.brand').right &&
              n.right <= rect('.savedBtn').left &&
              rect('#links .navPremium').right <= rect('.savedBtn').left))
        );
      }),
      String(w),
    );
  }
  for (const w of [390, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(origin + '/six-card-report');
    await page.locator('.sfActions .primary').click();
    assert.ok(page.url().endsWith('#samples'));
    for (const key of ['love', 'career', 'personal']) {
      await page.locator('#sample-' + key + ' .btn').click();
      const selected = '[data-reader="' + key + '"]';
      await visible(selected + ' .rpCover h2');
      if (w === 390) await page.locator(selected + ' select').selectOption('7');
      else await page.locator(selected + ' [data-jump="7"]').click();
      await page.locator(selected + ' [data-chapter="7"]').waitFor();
      assert.ok(
        await page
          .locator(selected + ' [data-chapter="7"]')
          .evaluate((n) => n.getBoundingClientRect().top < innerHeight),
      );
      await page
        .locator(selected + ' .rpBar a')
        .first()
        .click();
      await visible('#storeFront');
      await page
        .locator('#inside [data-sf-topic="' + ['love', 'career', 'personal'].indexOf(key) + '"]')
        .click();
      await page.locator('[data-sheet="0"]').click();
      for (let n = 1; n <= 7; n++) {
        const img = page.locator('#sfZoom img');
        await img.evaluate((i) => i.decode());
        assert.ok((await img.getAttribute('src')).endsWith('/' + key + '-' + n + '.webp'));
        await page.keyboard.press('ArrowRight');
      }
      await page.keyboard.press('Escape');
    }
  }
  await page.goto(origin + '/six-card-report#love/read');
  await visible('[data-reader="love"] .rpCover');
  await page.goto(origin + '/six-card-tarot');
  await page.locator('.sixDeck').press('Enter');
  for (let i = 0; i < 6; i++) await page.locator('[data-index="1"]').click();
  await page.locator('[data-action=reveal]').click();
  assert.equal(await page.locator('.scUpgrade .primary').getAttribute('href'), '/six-card-report#samples');
  assert.deepEqual(errors, []);
  console.log(
    'Public build passed. Sample reader, deep links, 21 pages, mobile, menus, free draw, no private routes or external calls.',
  );
} finally {
  await browser.close();
}
