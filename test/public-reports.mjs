// Static release acceptance. All browser requests are served from dist, with no network fallback.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const origin = 'http://127.0.0.1:4321';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const errors = [];
const deny =
  /sk_(test|live)_|whsec_|@example\.test|Simulate payment|\/api\/(?:checkout|preview|manage|simulate)|\/six-card-report#draw=|\/pilot\/|Local demo|Demo only/i;
for (const file of readdirSync('dist', { recursive: true }).filter((f) => /\.(?:html|js)$/.test(f))) {
  if (deny.test(readFileSync('dist/' + file, 'utf8'))) throw Error('Private feature in ' + file);
}
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ['--disable-background-networking'],
});
try {
  const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  let submitted, enabled = false;
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if(u.origin===origin && u.pathname==='/api/stripe/auth/me') return r.fulfill({json:{email:null}});
    if(u.origin===origin && u.pathname==='/api/feedback/access')return r.fulfill({json:{member:false,admin:false,stamp:'offline',intake:true}});
    if(u.origin===origin && u.pathname==='/api/stripe/status' && r.request().method()==='GET')return r.fulfill({json:{sales:enabled}});
    if(u.origin===origin && u.pathname==='/api/stripe/saved-order'){
      assert.deepEqual(Object.keys(r.request().postDataJSON()),['ref']);
      return r.fulfill({json:{existing:null}});
    }
    if(enabled && u.origin===origin && u.pathname==='/api/stripe/session') return r.fulfill({json:{}});
    if(enabled && u.origin===origin && u.pathname==='/api/stripe/preview'){
      submitted = r.request().postDataJSON();
      return r.fulfill({json:{amount:999}});
    }
    const path = u.pathname === '/' ? '/index' : u.pathname;
    const file = 'dist' + path + (path.includes('.') ? '' : '.html');
    if (u.origin !== origin || r.request().method() !== 'GET' || !existsSync(file)) {
      errors.push(u.pathname);
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.goto(origin + '/six-card-report');
  await page.evaluate(() => document.fonts.ready);
  const sources = JSON.parse(readFileSync('content/reports/samples.json', 'utf8'));
  const chapters = await page
    .locator('.sfChapters li')
    .evaluateAll((items) =>
      items.map((li) => [
        li.querySelector('a').hash,
        li.querySelector('blockquote').textContent.slice(1, -1),
      ]),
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
    await page.locator('.sfActions [href="#samples"]').click();
    assert.ok(page.url().endsWith('#samples'));
    for (const [id,n] of Object.entries({one:1,daily:1,yes:1,love3:3,career3:3,money3:3,next3:3,three:3})) {
      await page.locator('#sample-'+id).click();
      const reader=page.locator('[data-reader="'+id+'"]');
      await reader.waitFor();
      assert.equal(await reader.locator(id==='one'?'.hermitArt':'.rpNotes li').count(),n);
      assert.equal(await reader.locator('[data-chapter]').count(),8);
      assert.equal(await reader.locator(id==='one'?'.hermitDays li':'.rpWeek li').count(),7);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await reader.locator('.rpBar a').click();
      await visible('#storeFront');
    }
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
  for (const [path, spread, count, topic] of [
    ['/love-tarot', 'love3', 3, 'love'],
    ['/career-tarot', 'career3', 3, 'career'],
    ['/three-card-tarot', 'three', 3, 'personal'],
    ['/next-step-tarot', 'next3', 3, 'personal'],
    ['/money-tarot', 'money3', 3, 'personal'],
    ['/six-card-tarot', 'six', 6, 'personal'],
    ['/free-tarot-reading', 'one', 1, 'personal'],
    ['/free-tarot-reading', 'three', 3, 'personal'],
    ['/free-tarot-reading', 'six', 6, 'personal'],
    ['/', 'one', 0, 'personal'],
    ['/yes-or-no-tarot', 'yes', 0, 'personal'],
    ['/daily-tarot', 'daily', 0, 'personal'],
  ]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin + path);
    if (path === '/free-tarot-reading') {
      await page.locator('#spreadChoices label:has([value="' + spread + '"])').click();
      await page.locator('#readingQuestion summary').click();
      await page.locator('#question').fill(spread === 'six' ? 'Private test question'.repeat(15) : 'Private test question');
    }
    if (spread === 'career3') {
      await page.locator('.loveChoices button').first().click();
      await page.locator('#setup .switch').click();
    }
    if (spread==='love3'||spread==='money3') await page.locator('.loveSkip').click();
    else await page.locator('#setup [data-action=start]:visible').first().press('Enter');
    for (let i = 0; i < count; i++) await page.locator('[data-index]').first().press('Enter');
    if (count) await page.locator('[data-action=reveal]').click();
    const offer = page.locator('#stage .readingOffer');
    await offer.waitFor();
    assert.match(await offer.innerText(), /\$6\.99/);
    const checkout = '#reportCheckout';
    assert.equal(await offer.locator('input:visible, textarea:visible, select:visible').count(), 1);
    assert.equal(await offer.locator('.primary').getAttribute('type'), 'submit');
    assert.equal(await offer.locator('a[href*="create"]').count(), 0);
    const toggle = offer.locator('.offerQuestion');
    const prompt = offer.locator('#reportPrompt');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.ok(await toggle.isVisible());
    assert.equal(await prompt.isVisible(),false);
    assert.equal(await prompt.getAttribute('name'),null);
    await toggle.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await prompt.inputValue(),'');
    assert.equal(await offer.locator('.useQuestion').isVisible(), path === '/free-tarot-reading');
    if (path === '/free-tarot-reading') {
      await offer.locator('.useQuestion').click();
      if (spread === 'six') {
        assert.equal(await prompt.inputValue(), 'Private test question'.repeat(15));
        assert.equal(await prompt.evaluate(f=>f.checkValidity()),false);
        await toggle.click();
        assert.ok(await prompt.isVisible());
        await offer.locator('.clearQuestion').click();
        assert.ok(await prompt.evaluate(f=>f.checkValidity()));
      } else assert.equal(await prompt.inputValue(),'Private test question');
    }
    await prompt.fill('x'.repeat(350));
    assert.equal((await prompt.inputValue()).length,300);
    await prompt.fill('Private note for this order only');
    await toggle.click();
    assert.ok(await offer.locator('.focusAdded').isVisible());
    await toggle.press('Space');
    assert.equal(await prompt.inputValue(),'Private note for this order only');
    await offer.locator('.clearQuestion').click();
    assert.equal(await prompt.inputValue(), '');
    await toggle.click();
    assert.ok(await offer.locator('.focusTitle').isVisible());
    const fullReading = await page.locator('.readingConnect').count() > 0;
    if (count > 1 && !fullReading) {
      await page.locator('.readingReminder a').click();
      assert.equal(await page.evaluate(()=>document.activeElement.id), 'reportEmail');
    }
    const email = offer.locator('input[type=email]');
    const error = offer.locator('[role=alert]');
    const startUrl = page.url();
    submitted = undefined;
    await email.fill('reader@example.test');
    await offer.locator('.primary').click();
    await error.waitFor();
    assert.match(await error.innerText(), /paused/);
    assert.equal(submitted, undefined);
    enabled = true;
    await offer.locator('.primary').click();
    await page.getByText(/The order changed/).waitFor();
    enabled = false;
    assert.equal(page.url(), startUrl);
    assert.equal(submitted.input.spread, spread);
    assert.equal(submitted.input.question, '');
    assert.equal(submitted.input.context, '');
    assert.doesNotMatch(JSON.stringify(submitted), /reader@|Private/);
    const spreadCards = submitted.input.hand.map(c=>c.id+(c.reversed?'~r':'~u'));
    await email.fill('');
    assert.equal(new Set(spreadCards.map(x=>x.split('~')[0])).size, count || 1);
    assert.ok(!checkout.includes('Private'));
    if (count <= 1) {
      const face = page.locator('#stage img.face').first();
      const card = await face.evaluate(img=>img.src.split('/').pop().split('.')[0] + (img.classList.contains('reversed') ? '~r' : '~u'));
      assert.equal(spreadCards[0], card);
    }
    assert.equal(
      await offer.locator('.offerSample').getAttribute('href'),
      '/six-card-report#' + (spread === 'six' ? topic : spread) + '/read',
    );
    assert.equal(await page.locator('.result .actions a[href*="six-card-report"]').count(), 0);
    if (count > 1) {
      if (fullReading) {
        assert.equal(await page.locator('.result .readingReminder').count(), 0);
        assert.equal(await page.locator('.rows ~ .readingConnect ~ .readingOffer').count(), 1);
      } else {
        assert.equal(await page.locator('.result .readingReminder a').getAttribute('href'), checkout);
        assert.equal(await page.locator(':is(.guidedTogether,.freeConnections) + .readingOffer + .rows').count(), 1);
      }
      assert.equal(await page.locator('.rows article').count(), count);
      assert.equal(await page.locator('.freeDetailLink, :is(.guidedTogether,.freeConnections) a[href^="#pos-"]').count(), 0);
      for (let position = 1; position <= count; position++) {
        await page.locator('.summary a[href="#pos-' + position + '"]').click();
        assert.equal(await page.evaluate(() => document.activeElement.id), 'pos-' + position);
      }
    }
    if (path !== '/') {
      assert.equal(await page.locator('.faq .endlinks').count(), 0, path);
      await page.locator('.faq [data-action=reading-top]').click();
      assert.equal(await page.evaluate(() => document.activeElement.id), 'stage', path);
    }
    if (spread === 'money3') {
      assert.match(await page.locator('#stage').innerText(), /can’t predict gains or losses or tell you how to manage your money/);
      assert.match(await offer.locator('#focusHint').textContent(), /Omit amounts and account details/);
    }
    for (const width of [320, 390, 768, 900, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(
        await offer.evaluate(
          (e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth,
        ),
        path + width,
      );
      await toggle.click();
      assert.ok(await offer.evaluate(el => el.scrollWidth <= el.clientWidth + 1), path + width);
      await toggle.click();
      if (topic === 'love') {
        assert.equal(await page.locator('#analytics').count(),0);
        if (!process.env.OFFER_SHOTS) continue;
        await offer.scrollIntoViewIfNeeded();
        await offer.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
        await page.mouse.move(0, 0);
        await offer.screenshot({ path: '../tmp/offer-' + width + '.png' });
        if (width === 1440 || width === 390) {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          const bounds = await offer.evaluate((e) => {
            const s = e.previousElementSibling.getBoundingClientRect();
            const b = e.getBoundingClientRect();
            return {
              x: s.left - 14,
              y: s.top + scrollY - 14,
              width: s.width + 28,
              height: b.bottom - s.top + 28,
            };
          });
          await page.screenshot({
            path: '../tmp/love-result-' + width + '.png',
            clip: bounds,
            fullPage: true,
          });
        }
      }
    }
    if (['love3', 'career3', 'next3', 'six'].includes(spread) && path !== '/free-tarot-reading') {
      const popup = page.waitForEvent('popup');
      await offer.locator('.offerSample').click();
      const tab = await popup;
      await tab.locator('[data-reader="' + (spread === 'six' ? topic : spread) + '"] .rpCover').waitFor({ timeout: 5000 });
      await tab.close();
    }
    assert.equal(await offer.locator('[data-action=extra-cards]').count(), 0);
    if (count > 1) {
      const first = await page.locator('.summary img').evaluateAll((imgs) => imgs.map((img) => img.src));
      assert.deepEqual(spreadCards.map(c=>c.split('~')[0]), first.map(x=>x.split('/').pop().split('.')[0]));
      if (spread === 'career3') assert.equal(await page.locator('.result img.reversed').count(), 0);
      if (topic === 'love') {
        await page.locator('[data-action=save]').click();
        await page.locator('[data-action=confirm-save]').click();
        const [saved] = await page.evaluate(() =>
          JSON.parse(localStorage.getItem('random-tarot:history:v1')),
        );
        assert.equal(saved.key.split('.').length, 5);
        for (const src of first) assert.ok(saved.key.includes(src.split('/').pop().split('.')[0]));
        await page.evaluate(() => {
          Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
        });
        await page.locator('[data-action=share]').click();
        await page.locator('[data-action=copy]').click();
        assert.equal(await page.locator('#manual').inputValue(), origin + '/#reading=' + saved.key);
        await page.locator('#dialog .primary[data-action=close]').click();
        await page.locator('[data-action=again]').click();
        assert.equal(await offer.isVisible(), false);
        await page.goto(origin + '/#saved=' + saved.ref);
        await visible('.summary.love3');
        await visible('.readingOffer');
        assert.equal(await page.locator('#reportPrompt').inputValue(),'');
        assert.equal(await page.locator('#reportCheckout').getAttribute('data-saved-ref'),saved.ref);
      }
    }
  }
  await page.goto(origin + '/#reading=v1.love3.ace-of-wands~r.ten-of-swords~r.eight-of-pentacles~u');
  await visible('.summary.love3');
  assert.equal(await page.locator('.readingOffer,.readingReminder').count(), 0);
  for (const [path, target] of [['/tarot-card-meanings', '#library'], ['/tarot-spreads', '#spread-guide']]) {
    await page.goto(origin + path);
    const back = page.locator('.faq .endlinks a');
    assert.equal(await back.count(), 1);
    assert.equal(await back.getAttribute('href'), target);
    await back.click();
    await page.locator(target).waitFor({ state: 'visible' });
    await page.waitForFunction((selector) => document.querySelector(selector).getBoundingClientRect().top < innerHeight, target);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Public build passed. Sample reader, deep links, 21 pages, mobile, menus, free draw, no simulator or external calls.',
  );
} finally {
  await browser.close();
}
