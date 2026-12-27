// Run after npm run build. Verify the generated HTML before any client scripts load.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (file) => readFileSync(file, 'utf8');
const origin = 'https://randomtarotcard.online';
const routes = JSON.parse(read('content/routes.json'));
const pages = new Map(routes.map(({route}) => [route, read('dist' + (route === '/' ? '/index' : route) + '.html')]));
const sitemap = [...read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
assert.deepEqual(sitemap, routes.map(p => origin + p.route));
assert.equal(new Set(sitemap).size, routes.length);
assert.match(read('dist/robots.txt'), /^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/randomtarotcard\.online\/sitemap\.xml\s*$/);
assert.match(read('dist/_headers'), /workers\.dev\/\*\s+X-Robots-Tag: noindex/);
assert.match(read('dist/404.html'), /noindex/);
const titles = new Set();
for (const [route, html] of pages) {
  if (route === '/birth-tarot-card') {
    assert.match(html, /data-private-tool="birth"/);
    assert.doesNotMatch(html, /<script type="module">/);
    assert.ok(!html.includes('id="ahrefs-tag"'));
    assert.doesNotMatch(html, /ahrefs-tag|id="analytics"|id="privacy-settings"|analytics\.ahrefs|clarity\.ms|googletagmanager/);
    assert.match(html, /form-action (?:'|&#39;)none/);
    assert.equal(html.match(/id="birth-card-\d+"/g)?.length, 20);
    assert.doesNotMatch(html, /id="birth-card-[12]"/);
    assert.match(html, /<fieldset[^>]*disabled/);
    assert.match(html, /enable JavaScript/);
    assert.doesNotMatch(html, /<(?:input|select|form)\b[^>]*(?:name|action)=/);
    assert.match(html, /Two more cards to explore/);
  } else {
    assert.ok(html.includes('id="privacy-settings"') && html.includes('id="analytics"'), route);
    assert.match(html, /<template id="ahrefs-tag">\s*<script src="https:\/\/analytics\.ahrefs\.com\/analytics\.js" data-key="83v\/GrqPc2zPzXZkAZPA\+Q" async/);
  }
  assert.doesNotMatch(html.replace(/<template[^>]*>.*?<\/template>/gs, ''), /<script[^>]*src="https?:/);
  const title = html.match(/<title>(.+?)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), route + ' title');
  titles.add(title);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, route);
  assert.match(html, /<meta name="description" content="[^"]+"/);
  assert.ok(html.includes('rel="canonical" href="' + origin + route + '"'), route);
  assert.ok(html.includes('property="og:url" content="' + origin + route + '"'), route);
  assert.doesNotMatch(html, /noindex|localhost:/);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  assert.equal(graph[1].url, origin + route);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const [path, fragment] = url.split('#');
    assert.ok(pages.has(path) || existsSync('dist' + path), route + ' links to ' + url);
    if (fragment && pages.has(path)) assert.ok(pages.get(path).includes('id="' + fragment + '"'), url);
  }
}
const home = pages.get('/');
const daily = pages.get('/daily-tarot');
assert.ok(daily && daily.includes('data-tool="daily"') && daily.includes('Draw Today’s Card'));
assert.ok(home.includes('href="/daily-tarot"') && daily.includes('Daily card questions'));
assert.ok(!daily.includes('id="reverse"'));
assert.equal(pages.size, 96);
for (const [path, page] of pages) assert.ok(page.includes('href="/birth-tarot-card"'), path);
assert.ok(pages.get('/privacy-policy').includes('How does the birth card calculator'));
assert.ok(pages.get('/terms').includes('fixed calculation'));
assert.ok(pages.get('/cookie-policy').includes('Birth card calculator, page memory only'));
assert.ok(!home.includes('birth-card-0'));
const guide = pages.get('/tarot-spreads');
for (const key of ['one','three','six','love3','career3']) assert.ok(guide.includes('data-spread="' + key + '"'));
const career = pages.get('/career-tarot');
assert.match(career, /data-tool="career"/);
assert.equal(career.match(/class="back"/g)?.length, 3);
assert.doesNotMatch(career, /textarea|id="question"/);
assert.equal([...pages.values()].filter(h => h.includes('class="startCareer"')).length, 78);
assert.equal(read('dist/career-readings.json'), read('public/career-readings.json'));
assert.ok(!read('dist/deck.json').includes('career3'));
assert.match(home, /Try a career reading/);
assert.match(guide, /data-spread="career3" href="\/career-tarot"/);
const love = pages.get('/love-tarot');
assert.match(love, /data-tool="love"/);
assert.equal(love.match(/class="back"/g)?.length, 3);
assert.doesNotMatch(love, /textarea|id="question"/);
assert.equal([...pages.values()].filter(h => h.includes('class="startLove"')).length, 78);
assert.equal(Object.values(JSON.parse(read('dist/love-readings.json'))).flat().length, 468);
assert.ok(!read('dist/deck.json').includes('love3'));
assert.match(home.split('</head>')[0], /name="msvalidate.01" content="5B3F27784F92AB167C79A47A4BC185D0"/);
assert.match(home.split('</head>')[0], /name="ahrefs-site-verification" content="e7139a8ee40fb2aae9fe4b3d6fe2fe9de14b2bc4cf9ad5a7844f2f3036c63205"/);
const generator = pages.get('/tarot-card-generator');
assert.equal(home.match(/class="back"/g)?.length, 1);
assert.match(home, /data-action="start" class="revealCard"/);
assert.doesNotMatch(home, /id="fan"|id="reverse"|class="modes"/);
assert.match(home, /How to draw a tarot card/);
assert.match(home, /Questions about random draws/);
assert.equal(generator.match(/class="back"/g)?.length, 7);
for (const id of ['fan','picker','reverse']) assert.ok(generator.includes('id="' + id + '"'));
for (const mode of ['pick','random','start']) assert.ok(generator.includes('data-action="' + mode + '"'));
console.log('Checked', pages.size, 'pages, internal links, metadata, sitemap and both draw modes.');
