// Offline regression checks against a built release. No external request is forwarded.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

const web = 'https://randomtarotcard.online';
const html = readFileSync('dist/index.html', 'utf8');
const version = html.match(/data-readings="([a-f0-9]+)"/)[1];
const folder = '/reading-data/' + version;
const headers = readFileSync('dist/_headers', 'utf8');
for (const route of ['/_astro/*','/thumbs/*','/reading-data/*'])
  assert.ok(headers.includes(route + '\n  Cache-Control: public, max-age=31536000, immutable'));
for (const path of ['/my-reports', '/six-card-report/create'])
  assert.ok(headers.includes(path + '\n  Cache-Control: private, no-store'));
const files = readdirSync('dist' + folder);
assert.equal(files.length,11);
for (const file of files) {
  const data = JSON.parse(readFileSync('dist' + folder + '/' + file));
  const stable = JSON.parse(readFileSync('dist/' + (file === 'quick.json' ? 'deck.json' : file)));
  if (file === 'quick.json') {
    stable.positions = [];
    stable.interpretations = {};
  }
  assert.deepEqual(data, stable);
}
const thumbs = readdirSync('dist/thumbs');
assert.equal(thumbs.length,156);
const fonts = readdirSync('dist/_astro').filter(f => f.endsWith('.woff2'));
assert.ok(fonts.length === 3 && fonts.reduce((n,f)=>n+statSync('dist/_astro/'+f).size,0)<155000);

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({executablePath:existsSync(chrome)?chrome:undefined,args:['--disable-background-networking']});
const ctx = await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce'});
const requests = [], errors = [];
let retired = false, release;
const controlsReady = new Promise(resolve => { release = resolve; });
await ctx.route('**/*', async route => {
  const request = route.request();
  const url = new URL(request.url());
  if (url.origin !== web) return route.fulfill({contentType:'application/javascript',body:''});
  const path = url.pathname;
  requests.push(path);
  if (path === '/api/stripe/status') return route.fulfill({json:{sales:false}});
  if (retired && path.startsWith('/reading-data/')) return route.fulfill({status:404,body:''});
  if (path.endsWith('.js')) await controlsReady;
  const file = 'dist' + (path === '/' ? '/index' : path) + (path.includes('.') ? '' : '.html');
  if (request.method() !== 'GET' || !existsSync(file)) {
    errors.push(path);
    return route.abort();
  }
  return route.fulfill({path:file});
});
try {
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(web + '/tarot-card-meanings',{waitUntil:'commit'});
  await page.locator('#groups').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const top = () => page.locator('#groups').evaluate(el=>el.getBoundingClientRect().top);
  const initial = await top();
  release();
  await page.locator('#find').waitFor();
  assert.ok(Math.abs(await top()-initial)<1,'Layout shifted after filters appeared');
  await page.waitForLoadState('networkidle');
  assert.equal(requests.filter(p=>p.startsWith('/cards/')).length,0);
  assert.ok(requests.some(p=>p.startsWith('/thumbs/')));
  await page.fill('#find','The Moon');
  await page.locator('.libSingle img').evaluate(img=>img.decode());
  await page.locator('.libSingle .libFull').click();
  await page.locator('article.meaningGuide').waitFor();
  assert.ok(await page.locator('.meaningGuide').evaluate(el=>getComputedStyle(el).getPropertyValue('--rule').includes('solid')));
  await page.goBack();
  await page.locator('#find').waitFor();
  await page.goto(web + '/');
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('/quick.json')));
  assert.equal(requests.filter(p=>p.endsWith('/quick.json')).length,1);
  assert.equal(requests.filter(p=>p.endsWith('/single-readings.json')).length,1);
  assert.equal(requests.filter(p=>p.endsWith('/deck.json')).length,0);
  assert.equal(requests.filter(p=>p.includes('web-vitals')).length,0);
  assert.equal(await page.locator('head link[rel=stylesheet]').count(),1);
  await page.locator('.revealCard').click();
  await page.locator('.extended .face').evaluate(img=>img.decode());
  assert.equal(requests.filter(p=>p.endsWith('/single-readings.json')).length,1);
  await page.goto(web + '/#reading=v1.yes.the-sun~u');
  await page.locator('head link[data-style=yes]').waitFor({state:'attached'});
  await page.locator('#stage img.face').first().waitFor();
  await page.goto(web + '/six-card-report');
  await page.waitForLoadState('networkidle');
  assert.equal(requests.filter(p=>p.includes('web-vitals')).length,0);
  assert.equal(await page.locator('link[rel=prefetch]').count(),0);
  // No data ever leaves Playwright. Vendor responses are empty stubs.
  await page.evaluate(() => localStorage.setItem('rtc:analytics:v1',
    JSON.stringify({allow:true,until:Date.now()+600000})));
  await page.goto(web + '/tarot-card-meanings');
  await page.waitForLoadState('networkidle');
  assert.ok(requests.some(p=>p.includes('web-vitals')));
  await page.locator('#find').click();
  await page.waitForFunction(() => window.dataLayer?.some(e=>e[1]==='web_vital'));
  const metrics = await page.evaluate(()=>window.dataLayer.filter(e=>e[1]==='web_vital').map(e=>e[2]));
  for (const payload of metrics) {
    assert.deepEqual(Object.keys(payload).sort(),['metric_name','metric_unit','send_to','value']);
    assert.ok(['LCP','CLS','INP'].includes(payload.metric_name));
    assert.ok(Number.isInteger(payload.value));
  }
  await page.evaluate(() => localStorage.setItem('rtc:analytics:v1',
    JSON.stringify({allow:false,until:Date.now()+600000})));
  retired = true;
  await page.goto(web + '/');
  await page.locator('.revealCard').click();
  await page.locator('.extended .face').waitFor();
  assert.ok(requests.includes('/deck.json') && requests.includes('/single-readings.json'));
  assert.deepEqual(errors,[]);
  console.log('Passed cache, data parity, images, delayed controls, prefetch, sharing, privacy defaults and retired-version fallback.');
} finally {
  release();
  await browser.close();
}
