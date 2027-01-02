// Run after npm run build. Verify the generated HTML before any client scripts load.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { spreads } from '../src/lib/model.ts';

const read = (file) => readFileSync(file, 'utf8');
const origin = 'https://randomtarotcard.online';
const routes = JSON.parse(read('content/routes.json'));
routes.push({route:'/six-card-report'});
const pages = new Map(routes.map(({route}) => [route, read('dist' + (route === '/' ? '/index' : route) + '.html')]));
const sitemap = [...read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
assert.deepEqual(sitemap, routes.map(p => origin + p.route));
assert.equal(new Set(sitemap).size, routes.length);
assert.match(read('dist/robots.txt'), /^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/randomtarotcard\.online\/sitemap\.xml\s*$/);
assert.match(read('dist/_headers'), /workers\.dev\/\*\s+X-Robots-Tag: noindex/);
assert.match(read('dist/404.html'), /noindex/);
// HTML alone opts out of proxy injection. Never relax script-src for the beacon.
const headers = read('dist/_headers');
assert.ok(!headers.includes('static.cloudflareinsights.com'));
for (const [path, page] of pages) {
  const rule = path.startsWith('/tarot-card-meanings/') ? '/tarot-card-meanings/*' : path;
  assert.ok(headers.includes('\n' + rule + '\n  Cache-Control: public, no-transform, no-cache'), path);
  assert.ok(!page.includes('static.cloudflareinsights.com'),path);
  for (const [icon, sizes] of [['ico', '16x16 32x32 48x48'],['svg','any'],['192.png','192x192']]) {
    assert.ok([...page.matchAll(/<link rel="icon"[^>]*>/g)].some(([tag]) =>
      tag.includes(icon + '"') && tag.includes('sizes="'+sizes+'"')), path);
  }
}
const mainContent = html => html.match(/<main\b.*?<\/main>/s)[0];
const sixGuide = pages.get('/six-card-tarot');
assert.ok(sixGuide.includes('id="six-examples"'));
assert.equal((mainContent(sixGuide).match(/<summary[ >]/g)||[]).length,14);
assert.equal((sixGuide.match(/data-action="six-prompt"/g)||[]).length,24);
assert.equal((sixGuide.match(/data-lens=/g)||[]).length,4);
assert.match(sixGuide,/<textarea[^>]+id="question"[^>]+maxlength="300"/);
const guideSix = mainContent(sixGuide).split('<div class="more">')[1];
const wordsSix = guideSix.replace(/<[^>]*>|&[a-z]+;/g,' ').match(/[a-z]+(?:[’'-][a-z]+)*/gi).length;
console.log('Six-card guide words', wordsSix);
assert.ok(wordsSix >= 4200 && wordsSix <= 5000);
assert.equal((sixGuide.match(/<img src="\/cards\//g)||[]).length,24);
assert.equal((sixGuide.match(/class="inverted"/g)||[]).length,4);
const titles = new Set();
const tools = [
  '/tarot-card-generator', '/free-tarot-reading', '/tarot-spreads', '/three-card-tarot',
  '/six-card-tarot', '/tarot-card-meanings', '/yes-or-no-tarot', '/daily-tarot',
  '/love-tarot', '/career-tarot', '/money-tarot', '/next-step-tarot', '/birth-tarot-card', '/tarot-card-combinations','/six-card-report',
];
const privateReports=['/my-account','/my-reports','/six-card-report/create'];
const categories = ['major-arcana','minor-arcana','cups','wands','swords','pentacles'];
for (const id of categories) {
  assert.ok(pages.get('/tarot-card-meanings').includes('id="' + id + '"'));
  if (id !== 'minor-arcana') assert.ok(mainContent(pages.get('/')).includes('href="/tarot-card-meanings#' + id + '"'));
}
const mobileTools = [...tools, '/about', '/contact'];
const footerPages = ['/my-reports#recover','/my-reports', '/', ...mobileTools, '/about#sources-and-credits', '/privacy-policy', '/terms', '/refund-policy', '/disclaimer', '/cookie-policy'];
const hrefs = text => [...text.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => m[1]);
for (const [route, doc] of [...pages, ['/404', read('dist/404.html')]]) {
  const header = doc.match(/<header>(.*?)<\/header>/s)[1];
  const footer = doc.match(/<footer>(.*?)<\/footer>/s)[1];
  const desktop = header.match(/<nav id="links".*?<\/nav>/s)[0];
  const mobile = header.match(/<nav id="mobile-links".*?<\/nav>/s)[0];
  const active = route.startsWith('/tarot-card-meanings/') ? '/tarot-card-meanings' : route;
  for (const [markup, links] of [[desktop, tools], [mobile, mobileTools]]) {
    assert.deepEqual(hrefs(markup).sort(), [...links].sort(), route);
    const current = markup.match(/<a\b[^>]*aria-current="page"[^>]*>/g) ?? [];
    assert.deepEqual(hrefs(current.join('')), links.includes(active) ? [active] : [], route);
  }
  assert.deepEqual(hrefs(desktop.split('<div class="navGroup"')[0]),
    ['/free-tarot-reading','/love-tarot','/career-tarot','/yes-or-no-tarot','/daily-tarot']);
  assert.ok(footer.includes('href="/my-reports#recover"'));
  assert.ok(!header.includes('nav-library')&&!header.includes('/my-reports'));
  assert.match(header,/<button [^>]*data-account[^>]*aria-label="Sign in"/);
  assert.equal(header.match(/data-account\b/g)?.length,1);
  assert.ok(!header.includes('My Library') && !mobile.includes('data-account'));
  assert.equal(hrefs(header).filter(href => href === '/').length, 1, route);
  assert.equal((desktop.match(/<button /g) ?? []).length, 1, route);
  assert.equal((mobile.match(/<summary[ >]/g) ?? []).length, 1, route);
  assert.ok(!header.includes('nav-meanings'), route);
  assert.deepEqual(new Set(hrefs(footer)), new Set(footerPages), route);
  assert.equal(footer.match(/<nav /g)?.length, 4);
  assert.equal(footer.includes('id="analytics"'), footer.includes('id="privacy-settings"'), route);
  assert.equal(footer.includes('id="privacy-settings"'), !['/free-tarot-reading','/yes-or-no-tarot','/birth-tarot-card','/six-card-report','/love-tarot','/career-tarot','/daily-tarot','/three-card-tarot','/six-card-tarot','/next-step-tarot'].includes(route), route);
  assert.equal(footer.match(/data-action="history"/g)?.length, 1);
  for (const id of ['nav-tools','mobile-links']) {
    assert.ok(header.includes('popovertarget="' + id + '"'), route);
    assert.ok(header.includes('id="' + id + '"'), route);
  }
  if (route.startsWith('/tarot-card-meanings/')) {
    const graph = JSON.parse(doc.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
    const trail = graph.find(row => row['@type'] === 'BreadcrumbList');
    assert.equal(trail.itemListElement[1].item, origin + '/tarot-card-meanings');
  }
}
console.log('Verified both menus, footer, active links and privacy controls across all pages including 404.');
for (const [route, html] of pages) {
  if (route === '/six-card-report') {
    assert.match(html,/\$6\.99/);
    assert.match(html,/Preview for free before you pay/i);
    assert.equal((html.match(/data-reader="/g)||[]).length,11);
    assert.equal((html.match(/data-chapter="/g)||[]).length,88);
    const hermit = html.split('data-reader="one"')[1].split('</article>')[0];
    assert.match(hermit,/the-hermit\.webp/);
    assert.deepEqual([...hermit.matchAll(/data-chapter="(\d+)"/g)].map(m=>Number(m[1])),[1,2,3,4,5,6,7,8]);
    assert.equal((hermit.match(/class="hermitChoice"/g)||[]).length,2);
    assert.equal((hermit.match(/<strong>Day [1-7]<\/strong>/g)||[]).length,7);
    const prose = [...hermit.matchAll(/class="hermitText">([\s\S]*?)<div class="hermitJournal"/g)]
      .flatMap(section=>[...section[1].matchAll(/<(p|blockquote|li)\b[^>]*>([^<]+)<\/\1>/g)].map(m=>m[2]));
    const words = prose.join(' ').trim().split(/\s+/).length;
    assert.ok(words >= 1200 && words <= 1500, 'Hermit sample word count '+words);
    for (const spread of ['one','daily','yes','three','love3','career3','next3','money3','love','career','personal']) {
      assert.ok(html.includes('data-reader="'+spread+'"') && html.includes('href="#'+spread+'/read"'), spread);
    }
    assert.doesNotMatch(html,/Simulate payment|sk_live_|whsec_|<script type="module">|ahrefs-tag|@example\.test|Local demo|\$4\.99|id="shop"/i);
    for(const id of ['love','career','personal']){
      for(let n=1;n<=8;n++)for(const size of ['','-sm'])assert.ok(existsSync('dist/report-samples/pages/'+id+'-'+n+size+'.webp'));
    }
    for (const path of privateReports){
      const page=read('dist'+path+'.html');
      assert.match(page,/noindex,nofollow/);
      assert.doesNotMatch(page,/Simulate payment|@example\.test|ahrefs-tag|id="shop"|sk_live_|whsec_/i);
      assert.ok(!sitemap.includes(origin+path));
      if(path==='/my-account'){
      assert.match(page,/id="memberHub"/);
      assert.match(page,/data-section="journal"/);
      assert.match(page,/data-thumbs=/);
      assert.doesNotMatch(page,/analytics\.ahrefs|clarity\.ms|googletagmanager/);
      assert.match(headers,/\/my-account\s+Cache-Control: private, no-store/);
    }else assert.ok(html.includes('href="'+path+'"'));
    }
  } else if (route === '/birth-tarot-card') {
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
    const guide = html.match(/<article class="birthGuide">[\s\S]*?<\/article>/)[0];
    const chart = guide.match(/<section id="birth-meanings"[\s\S]*?<section id="birth-practice"/)[0];
    const rows = JSON.parse(read('content/birth-cards.json'));
    const links = hrefs(chart).filter(url => url.startsWith('/tarot-card-meanings/'));
    assert.equal(links.length,22);
    assert.equal(guide.match(/<summary>/g).length,14);
    assert.equal(guide.match(/<img /g).length,3);
    assert.doesNotMatch(html, /class="reflection"/);
    for (const row of rows) {
      const route = '/tarot-card-meanings/'+row.id;
      assert.ok(links.includes(route) && chart.includes(row.guide),row.id);
      assert.ok(pages.get(route).match(/<main[\s\S]*?<\/main>/)[0].includes('href="/birth-tarot-card"'), route);
      const template = html.match(new RegExp('<template id="birth-card-'+row.number+'">([\\s\\S]*?)</template>'))?.[1];
      if (row.number === 1 || row.number === 2) {
        assert.ok(!template && chart.includes(row.example));
      } else {
        assert.ok(template?.includes(row.example) && template.includes(row.question) && template.includes(row.action),row.id);
        assert.ok(template.includes('href="'+route+'"') && template.includes('class="birthSum"'));
        assert.equal(template.match(/<details/g).length,1);
      }
    }
    for (const href of hrefs(html).filter(x=>x.startsWith('#'))) assert.ok(html.includes('id="'+href.slice(1)+'"'),href);
    const count = s => s.replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').match(/[A-Za-z]+(?:[’'\-][A-Za-z]+)*/g).length;
    const visible = guide.replace(/(<details>.*?<\/summary>).*?<\/details>/gs,'$1');
    console.log('Birth guide words (static / default)', count(guide), count(visible));
    assert.ok(count(guide) >= 3460 && count(guide) <= 4100 && count(visible) >= 2700);
  } else if (route === '/yes-or-no-tarot') {
    assert.match(html, /data-private-tool="yes-no"/);
    assert.doesNotMatch(html, /ahrefs-tag|id="analytics"|id="privacy-settings"|analytics\.ahrefs|clarity\.ms|googletagmanager/);
    const setup = html.split('id="setup"')[1].split('id="stage"')[0];
    assert.doesNotMatch(setup, /<details|<summary|Privacy Policy|privacy-policy/i);
    assert.match(setup, /id="yesQuestion" data-clarity-mask="true"/);
    assert.match(setup, /<label for="question".*?Your question/);
    assert.match(setup, /<textarea id="question" rows="3"[^>]+autocomplete="off"/);
    assert.match(setup, /class="answerOptions"[\s\S]*?>Yes<[\s\S]*?>No<[\s\S]*?>Maybe</);
    assert.match(setup, /Reveal My Answer/);
    assert.match(html.split('class="faq"')[1], /href="\/privacy-policy"/);
    assert.match(html, /class="answerCard" data-action="start"/);
    assert.doesNotMatch(html, /class="miniFan"/);
    assert.match(setup, /data-action="yes-example"/);
    assert.match(setup, /data-action="yes-clear"/);
    assert.equal(html.match(/class="answerArt"/g)?.length, 3);
    assert.equal(html.match(/src="\/cards\/eight-of-swords.webp"/g)?.length, 3);
    assert.equal(html.split('class="faq"')[1].match(/<summary[ >]/g)?.length, 7);
    assert.match(html, /data-action="reading-top"/);
    for (const path of ['/yes-no-tarot', '/yes-no-tarot/']) {
      assert.ok(read('dist/_redirects').split(/\r?\n/).includes(path + ' /yes-or-no-tarot 301'));
      assert.ok(!sitemap.includes(origin + path));
    }
  } else if (route === '/free-tarot-reading') {
    assert.match(html, /data-private-tool="free-reading"/);
    assert.doesNotMatch(html, /ahrefs-tag|id="analytics"|id="privacy-settings"|analytics\.ahrefs|clarity\.ms|googletagmanager/);
    assert.match(html, /<details id="readingQuestion">\s*<summary>Add a question/);
    assert.match(html, /id="question"/);
    assert.equal(html.match(/name="spread"/g)?.length, 3);
    assert.equal(html.match(/data-action="example-question"/g)?.length, 3);
    assert.equal(html.match(/class="freeIllustration"/g)?.length, 3);
    assert.equal(html.split('class="faq"')[1].match(/<summary[ >]/g)?.length, 8);
    assert.match(html, /id="compare-spreads"/);
    assert.match(html, /data-action="reading-top"/);
  } else if (route === '/love-tarot' || route === '/career-tarot' || route === '/daily-tarot' || route === '/three-card-tarot' || route === '/six-card-tarot' || route === '/next-step-tarot') {
    assert.ok(html.includes('data-private-tool="' + route.slice(1,-6) + '"'));
    assert.doesNotMatch(html, /ahrefs-tag|id="analytics"|id="privacy-settings"|analytics\.ahrefs|clarity\.ms|googletagmanager/);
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
    assert.ok(pages.has(path) || privateReports.includes(path) || existsSync('dist' + path), route + ' links to ' + url);
    if (fragment && path==='/tarot-card-combinations' && fragment.startsWith('card=')) {
      const id=route.slice('/tarot-card-meanings/'.length);
      assert.equal(route, '/tarot-card-meanings/'+id);
      assert.equal(fragment,'card='+id+'~u');
      continue;
    }
    if (path==='/six-card-report' && fragment==='next3/read') {
      assert.ok(pages.get(path).includes('data-reader="next3"') && pages.get(path).includes('href="#next3/read"'));
      continue;
    }
    if (fragment && pages.has(path)) assert.ok(pages.get(path).includes('id="' + fragment + '"'), url);
  }
}
const home = pages.get('/');
const daily = pages.get('/daily-tarot');
assert.ok(daily && daily.includes('data-tool="daily"') && daily.includes('Draw Today’s Card'));
assert.ok(home.includes('href="/daily-tarot"') && daily.includes('Daily Tarot FAQ'));
assert.equal(mainContent(daily).match(/<summary[ >]/g)?.length, 7);
assert.equal(daily.match(/src="\/cards\/temperance.webp"/g)?.length, 3);
assert.ok(daily.includes('src="/cards/ten-of-swords.webp"') && daily.includes('data-action="reading-top"'));
assert.ok(daily.includes('href="/three-card-tarot"') && daily.includes('href="/tarot-card-generator"'));
assert.ok(!daily.includes('id="reverse"'));
assert.equal(daily.match(/data-lens="/g)?.length,4);
assert.match(daily, /<textarea id="question"[^>]+autocomplete="off"/);
assert.ok(daily.includes('href="/my-account#journal"'));
assert.equal(pages.size, 101);
const refund = mainContent(pages.get('/refund-policy'));
for (const value of ['US$6.99', '/my-reports#withdraw','contact@randomtarotcard.online','5–10 business days','Chen Studio','TAROT','full refund']) assert.ok(refund.includes(value),value);
for(const path of ['/terms','/contact','/privacy-policy']) assert.match(mainContent(pages.get(path)),/href="\/refund-policy"/);
for (const html of [pages.get('/six-card-report'), read('dist/six-card-report/create.html')]) {
  assert.doesNotMatch(mainContent(html), /\brefunds?\b/i);
  assert.match(html, /href="\/refund-policy"/);
}
// The draw result and resumed checkout are rendered by client scripts.
const offer = readdirSync('dist/_astro').filter(file => file.endsWith('.js'))
  .map(file => read('dist/_astro/' + file)).join('\n');
assert.match(offer, /Email delivery · 30-day access/);
assert.doesNotMatch(offer, /Full refund if generation fails/i);
assert.match(mainContent(pages.get('/contact')), /id="paid-help"/);
for(const path of ['/terms','/refund-policy','/cookie-policy','/privacy-policy','/disclaimer']){
  assert.ok(!pages.get(path).includes('id="feedbackFloat"'));
  assert.doesNotMatch(pages.get(path),/data-feedback/);
}
for (const [path,html] of pages) {
  const triggers=html.match(/<button[^>]*\bdata-feedback(?:=|\s|>)/g) ?? [];
  assert.ok(triggers.length <= 1, path);
  if (triggers.length) assert.match(triggers[0], /id="feedbackFloat"/,path);
  if (['/','/contact','/love-tarot','/six-card-report','/tarot-card-meanings/the-hermit'].includes(path))
    assert.equal(triggers.length,1,path);
}
assert.ok(!offer.includes("Give feedback</button>"));
const pairMain=pages.get('/tarot-card-combinations').match(/<main\b.*?<\/main>/s)[0];
assert.equal(pairMain.match(/data-choice=/g).length,78);
assert.equal(pairMain.match(/class="pairExample"/g).length,3);
assert.equal(pairMain.match(/<summary[ >]/g).length,8);
assert.ok(headers.includes('/combinations.json\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex'));
assert.equal(JSON.parse(read('dist/combinations.json')).featured.length,24);
for(const {id,href} of JSON.parse(read('content/cards.json'))) {
  assert.ok(pages.get(href).includes('/tarot-card-combinations#card='+id+'~u'));
}
const words=pairMain.split('id="pair-examples"')[1].replace(/<[^>]*>/g,' ').match(/[A-Za-z]+(?:['’–-][A-Za-z]+)*/g).length;
assert.ok(words>=1200 && words<=1800);
console.log('Combination examples, FAQ and guide words',words);
const library = pages.get('/tarot-card-meanings');
const directoryCards = library.split('id="groups"')[1].split('class="libSingle"')[0];
const libraryDeck = JSON.parse(read('content/deck.json')).sides;
assert.equal(directoryCards.match(/data-name="/g)?.length, 78);
assert.equal(mainContent(library).match(/<summary[ >]/g)?.length, 7);
for (const suit of ['major-arcana','wands','cups','swords','pentacles'])
  assert.ok(directoryCards.includes('id="' + suit + '"'));
for (const {id, name, href} of JSON.parse(read('content/cards.json'))) {
  const card = directoryCards.split('href="' + href + '"')[1]?.split('</a>')[0];
  assert.ok(card?.includes('data-name="' + name + '"'), name);
  for (const face of ['upright','reversed']) {
    const side = libraryDeck[id + ':' + face];
    assert.ok(card.includes('data-' + face + '="' + side.meaning + '"'), id + ':' + face);
    const keywords = card.split('data-face="' + face + '">')[1].split('</span>')[0]
      .replace('<span> · ', ', ').toLowerCase();
    assert.equal(keywords, side.keywords.split(', ').slice(0,2).join(', '), id + ':' + face);
  }
}
for (const [path, page] of pages) assert.ok(page.includes('href="/birth-tarot-card"'), path);
assert.ok(pages.get('/privacy-policy').includes('How does the birth card calculator'));
assert.ok(pages.get('/terms').includes('fixed calculation'));
assert.ok(pages.get('/cookie-policy').includes('Birth card calculator, page memory only'));
assert.ok(!home.includes('birth-card-0'));
const guide = pages.get('/tarot-spreads');
const directory = guide.match(/<main\b.*?<\/main>/s)[0];
const guideKeys = ['one','three','six','love3','career3','next3','money3'];
const allPrompts = new Set();
const examples = new Set();
for (const key of guideKeys) {
  const {url, slots} = spreads[key];
  const choice = directory.match(new RegExp('<a [^>]*data-spread="' + key + '" href="([^"]+)">(.*?)</a>', 's'));
  assert.equal(choice?.[1], url, key);
  const layout = directory.match(new RegExp('<article id="layout-' + key + '">(.*?)</article>', 's'))[1];
  for (const block of [choice[2], layout]) {
    assert.deepEqual([...block.matchAll(/<b>(\d+)<\/b>/g)].map(m => Number(m[1])), slots.map((_,i) => i+1));
  }
  examples.add(layout.match(/<p>“([^”]+\?)”<\/p>/)[1]);
  const prompts = [...layout.matchAll(/<li data-slot="([^"]+)"><strong>[^<]+<\/strong> ([^<]+\?)<\/li>/g)];
  assert.deepEqual(prompts.map(m => m[1]), slots);
  for (const prompt of prompts) allPrompts.add(prompt[2]);
}
assert.equal(examples.size, 7);
assert.equal(allPrompts.size, 22);
assert.equal(directory.match(/<summary>/g)?.length, 7);
for (const [,id] of directory.matchAll(/href="#([^"]+)"/g)) assert.ok(directory.includes('id="' + id + '"'), id);
assert.match(directory, /href="\/tarot-card-meanings\/two-of-pentacles"/);
assert.equal([...pages.values()].filter(html => html.includes('/spreads.')).length, 1);
const next = mainContent(pages.get('/next-step-tarot'));
assert.match(next, /data-tool="next"/);
assert.equal(next.match(/class="back"/g)?.length, 3);
assert.equal(next.match(/data-action="next-prompt"/g)?.length,24);
assert.equal(next.match(/id="next-example-\d+"/g)?.length,4);
assert.equal(next.match(/<summary[ >]/g)?.length,14);
assert.equal(next.match(/data-lens=/g)?.length,4);
assert.match(next, /id="question"[^>]*maxlength="300"/);
assert.doesNotMatch(next,/See example questions/);
const nextGuide = next.split('<div class="more">')[1];
const wordsNext = nextGuide.replace(/<[^>]*>|&[a-z]+;/g,' ').match(/[a-z]+(?:[’'-][a-z]+)*/gi).length;
console.log('Next Step guide words',wordsNext);
assert.ok(wordsNext>=4000 && wordsNext<=4800);
assert.equal(nextGuide.split('id="next-meanings"')[1].split('</section>')[0].match(/<img /g)?.length,12);
assert.ok(mainContent(home).includes('href="/next-step-tarot"'));
assert.ok(mainContent(pages.get('/three-card-tarot')).includes('href="/next-step-tarot"'));
assert.equal(read('dist/next-readings.json'),read('public/next-readings.json'));
for(const file of ['next-readings','next-context']){
  assert.equal(Object.keys(JSON.parse(read('dist/'+file+'.json'))).length,156);
  assert.ok(headers.includes('/'+file+'.json\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex'));
}
const money = pages.get('/money-tarot');
assert.match(money, /data-tool="money"/);
assert.equal(money.match(/data-situation=/g)?.length, 8);
for (const key of Object.keys(JSON.parse(read('content/money-topics.json')))){
  assert.ok(money.includes('src="/money/'+key+'.webp"'));
  assert.ok(existsSync('dist/money/'+key+'.webp'));
  assert.equal(money.split('data-focus="'+key+'"').length,4);
}
assert.doesNotMatch(money, /textarea|id="question"/);
assert.match(money, /General Money Reading/);
assert.match(money, /One Small Change/);
assert.equal([...pages.values()].filter(h => h.includes('class="startMoney"')).length, 78);
for (const [path, page] of pages) assert.ok(page.includes('href="/money-tarot"'),path);
assert.equal(read('dist/money-readings.json'), read('public/money-readings.json'));
assert.ok(!read('dist/deck.json').includes('money3'));
assert.match(home, /Try a money reading/);
assert.match(guide, /data-spread="money3" href="\/money-tarot"/);
assert.equal(guide.match(/data-spread="/g)?.length, 7);
assert.match(read('dist/_headers'), /\/money-readings\.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
const career = pages.get('/career-tarot');
const mainCopy = doc => doc.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<noscript[\s\S]*?<\/noscript>/g,'');
const copyWords = body => body.replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/g,' ').match(/[a-zA-Z]+(?:[’'-][a-zA-Z]+)*/g).length;
const defaultCopy = body => body.replace(/<details>[\s\S]*?<\/details>/g, t=>t.split('</summary>')[0]);
const moneyMain = mainCopy(money);
console.log('Money reading words (static / default)',copyWords(moneyMain),copyWords(defaultCopy(moneyMain)));
assert.ok(copyWords(moneyMain)>=4200 && copyWords(moneyMain)<=4800);
assert.ok(copyWords(defaultCopy(moneyMain))>=2950);
assert.equal(moneyMain.match(/class="loveSkip"/g)?.length,1);
assert.equal(moneyMain.match(/data-action="money-prompt"/g)?.length,24);
assert.equal(moneyMain.match(/<details\b/g)?.length,15);
assert.equal(moneyMain.match(/id="money-example-\d"/g)?.length,5);
assert.equal(moneyMain.match(/src="\/cards\//g)?.length,30);
assert.equal(moneyMain.match(/<img [^>]*class="reversed"/g)?.length,2);
assert.doesNotMatch(moneyMain,/love-prompt|career-prompt|career-examples|love-questions/);
for(const link of hrefs(moneyMain).filter(x=>x.startsWith('#'))) assert.ok(moneyMain.includes('id="'+link.slice(1)+'"'),link);
assert.equal(read('dist/money-context.json'),read('public/money-context.json'));
assert.match(read('dist/_headers'),/\/money-context\.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
const careerMain = mainCopy(career);
console.log('Career reading words (static / default)',copyWords(careerMain),copyWords(defaultCopy(careerMain)));
assert.ok(copyWords(careerMain)>=4050 && copyWords(careerMain)<=5300);
assert.ok(copyWords(defaultCopy(careerMain))>=2600);
assert.equal(careerMain.match(/data-action="career-prompt"/g)?.length,24);
assert.equal(careerMain.match(/data-action="start"/g)?.length,1);
assert.equal(careerMain.match(/<details\b/g)?.length,16);
assert.equal(careerMain.match(/<img [^>]*class="reversed"/g)?.length,1);
assert.equal(careerMain.match(/src="\/cards\//g)?.length,22);
assert.equal(careerMain.match(/id="career-example-\d"/g)?.length,4);
assert.doesNotMatch(careerMain,/love-prompt|love-questions|love-examples/);
for(const link of hrefs(careerMain).filter(x=>x.startsWith('#'))) assert.ok(careerMain.includes('id="'+link.slice(1)+'"'),link);
assert.equal(read('dist/career-context.json'),read('public/career-context.json'));
assert.match(read('dist/_headers'),/\/career-context.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
assert.match(career, /data-tool="career"/);
assert.equal(careerMain.match(/data-situation=/g)?.length,8);
assert.equal(careerMain.match(/src="\/career\//g)?.length,8);
assert.match(careerMain, /textarea id="question"[^>]*maxlength="180"/);
assert.equal([...pages.values()].filter(h => h.includes('class="startCareer"')).length, 78);
assert.equal(read('dist/career-readings.json'), read('public/career-readings.json'));
assert.ok(!read('dist/deck.json').includes('career3'));
assert.match(home, /Try a career reading/);
assert.match(guide, /data-spread="career3" href="\/career-tarot"/);
const love = pages.get('/love-tarot');
assert.match(love, /data-tool="love"/);
const loveMain = mainCopy(love);
const loveDefault = defaultCopy(loveMain);
console.log('Love reading words (static / default)', copyWords(loveMain), copyWords(loveDefault));
assert.ok(copyWords(loveMain) >= 2100 && copyWords(loveMain) <= 2600 && copyWords(loveDefault) >= 1800);
assert.equal(loveMain.match(/data-action="love-prompt"/g)?.length, 12);
assert.equal(loveMain.match(/data-action="start"/g)?.length, 1);
assert.equal(loveMain.match(/<details\b/g)?.length, 10);
assert.equal(loveMain.match(/<img [^>]*class="reversed"/g)?.length, 2);
assert.equal(loveMain.match(/src="\/cards\//g)?.length, 14);
assert.equal(new Set(loveMain.match(/src="\/love\/[a-z]+\.webp"/g)).size, 8);
assert.doesNotMatch(loveMain, /class="loveExamples"|class="loveContext"|data-person=/);
assert.match(loveMain, /class="loveAsk" hidden/);
for (const link of hrefs(loveMain).filter(x=>x.startsWith('#'))) assert.ok(loveMain.includes('id="'+link.slice(1)+'"'),link);
assert.equal(read('dist/love-context.json'), read('public/love-context.json'));
assert.match(read('dist/_headers'), /\/love-context.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
assert.doesNotMatch(loveMain,/class="guidedDeck"/);
assert.match(loveMain,/class="loveToolbar"/);
assert.match(love, /<textarea id="question"[^>]*maxlength="180"[^>]*autocomplete="off"/);
assert.equal(loveMain.match(/data-situation="/g)?.length, 8);
assert.equal([...pages.values()].filter(h => h.includes('class="startLove"')).length, 78);
assert.equal(Object.values(JSON.parse(read('dist/love-readings.json'))).flat().length, 468);
assert.ok(!read('dist/deck.json').includes('love3'));
assert.match(home.split('</head>')[0], /name="msvalidate.01" content="5B3F27784F92AB167C79A47A4BC185D0"/);
assert.match(home.split('</head>')[0], /name="ahrefs-site-verification" content="e7139a8ee40fb2aae9fe4b3d6fe2fe9de14b2bc4cf9ad5a7844f2f3036c63205"/);
const singles = JSON.parse(read('dist/single-readings.json'));
const authored = JSON.parse(read('content/one-card.json'));
assert.equal(Object.keys(singles).length,156);
assert.equal((mainContent(home).match(/<summary[ >]/g) || []).length,10);
assert.match(home,/How to interpret one tarot card/);
assert.match(home,/Explore all 78 tarot cards/);
assert.match(home,/Upright and reversed tarot cards/);
assert.equal(mainContent(home).match(/href="\/tarot-card-meanings#/g)?.length,5);
assert.equal(home.split('class="readingLinks"')[1].split('</section>')[0].match(/<img /g)?.length,10);
assert.ok(!home.includes(authored['the-fool'].upright.story));
assert.match(read('dist/_headers'), /\/single-readings\.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
const details = JSON.parse(read('content/card-details.json'));
const detailsSeen = new Set();
const topicTexts = new Set();
const lenses = Object.fromEntries(['love','career','money'].map(area =>
  [area,JSON.parse(read('public/'+area+'-readings.json'))]));
const counts = [];
for(const {id,href} of JSON.parse(read('content/cards.json'))) {
  const article = pages.get(href);
  const sample = id === 'two-of-pentacles';
  const body = article.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<style\b[^>]*>.*?<\/style>/gs,'');
  assert.match(body,/aria-label="Breadcrumb"/);
  assert.doesNotMatch(body,/returnToReading/);
  assert.equal(body.match(/<summary[ >]/g)?.length,5);
  for (const key of ['upright','reversed','symbols','love','career','money','yes-no']) {
    assert.equal(body.split('id="'+key+'"').length,2,key);
    assert.ok(body.includes('href="#'+key+'"'));
  }
  const links = [...body.matchAll(/href="\/tarot-card-meanings\/([^"]+)"/g)].map(m=>m[1]);
  assert.equal(links.length,3,id);
  assert.equal(new Set(links).size,3,id);
  assert.ok(!links.includes(id));
  assert.equal(body.match(/class="guidePractice"/g)?.length,3);
  assert.equal(body.match(/class="guideZoom"/g)?.length,1);
  assert.ok(!body.includes('>undefined<') && !body.includes('[object Object]'), id);
  counts.push(body.replace(/<[^>]*>/g,' ').match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g).length);
  if (sample) {
    const guide = JSON.parse(read('content/two-of-pentacles.json'));
    for (const [q,a] of guide.faq) assert.ok(body.includes(q) && body.includes(a), q);
    for (const {id,copy} of guide.related) {
      assert.equal(body.split('href="/tarot-card-meanings/'+id+'"').length, 2);
      assert.ok(body.includes(copy));
    }
    for (const block of [...guide.symbols, ...guide.spread]) assert.ok(body.includes(block.copy));
    for (const face of ['upright','reversed']) {
      for (const p of guide[face].copy) assert.ok(body.includes(p) && !home.includes(p));
      for (const topic of guide.topics) assert.ok(body.includes(topic[face]) && body.includes(topic.practice));
    }
  } else {
    assert.ok(article.includes(authored[id].contrast),id);
    const note = details[id];
    for (const value of [note.intro, note.scene, note.up, note.down, note.second.copy, note.third.copy, note.answer]) {
      assert.ok(body.includes(value) && !home.includes(value), id + ' ' + value);
      assert.ok(!detailsSeen.has(value), id + ' duplicated text');
      detailsSeen.add(value);
    }
    assert.ok(note.compare.every(({id,copy}) => links.includes(id) && body.includes(copy)));
    assert.equal(note.points.length,3);
    for(const [i,[x,y]] of note.points.entries()) {
      assert.ok(x >= 9 && x <= 91 && y >= 5 && y <= 95, id);
      for(const [ox,oy] of note.points.slice(0,i)) {
        // Allow room for a 29px marker and a gap on the 202px mobile illustration.
        assert.ok(Math.hypot((x-ox)*2.02,(y-oy)*3.55) >= 36, id + ' overlapping markers');
      }
    }
  }
  for(const face of ['upright','reversed']) {
    const row = singles[id+':'+face];
    assert.equal(row.story,authored[id][face].story);
    if (!sample) assert.ok(body.includes(row.story) && body.includes(row.picture.replace(/^No\. /,'')),id);
    for(const area of ['love','career','money']) {
      const {reading,practice} = row[area];
      assert.ok(reading.includes(authored[id][face][area]), id);
      if (!sample) {
        const lens = lenses[area][id+':'+face];
        assert.ok(body.includes(lens[0]) && body.includes(lens[1]),id);
        if(face === 'upright') assert.ok(body.includes(practice),id);
      }
      topicTexts.add(reading);
    }
  }
}
assert.equal(topicTexts.size,468);
assert.equal(detailsSeen.size,77*7);
console.log('Detail word counts', Math.min(...counts), Math.round(counts.reduce((a,b)=>a+b)/counts.length), Math.max(...counts));
const generator = pages.get('/tarot-card-generator');
assert.equal(home.match(/class="back"/g)?.length, 1);
assert.match(home, /data-action="start" class="revealCard"/);
assert.doesNotMatch(home, /id="fan"|id="reverse"|class="modes"/);
assert.match(home, /How to draw a tarot card/);
assert.match(home, /Questions about random draws/);
assert.equal(generator.match(/class="back"/g)?.length, 7);
for (const id of ['fan','picker','reverse']) assert.ok(generator.includes('id="' + id + '"'));
const generatorMain = generator.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<noscript>.*?<\/noscript>/gs,'');
assert.match(generatorMain, /<button id="fan"[^>]+data-action="start"/);
assert.equal(generatorMain.match(/<h2[ >]/g)?.length,7);
assert.equal(generatorMain.match(/<summary[ >]/g)?.length,8);
assert.equal(generatorMain.match(/src="\/cards\/seven-of-cups.webp"/g)?.length,2);
assert.match(generatorMain,/Seven of Cups, reversed/);
assert.equal(generatorMain.match(/class="readingLinks"[^]*?<\/section>/)[0].match(/<a href=/g)?.length,6);
for (const mode of ['pick','random','start','shuffle-deck','deck-top','try-random','try-pick']) assert.ok(generator.includes('data-action="' + mode + '"'));
{
  const page = pages.get('/three-card-tarot');
  const main = page.match(/<main\b[^>]*>(.*?)<\/main>/s)[1].replace(/<noscript.*?<\/noscript>/gs,'');
  const guide = main.split('<div class="more">')[1];
  assert.equal(main.match(/data-action="start"/g)?.length,2);
  assert.match(main,/<textarea[^>]*id="question"[^>]*maxlength="300"/);
  assert.equal(main.match(/data-lens=/g)?.length,4);
  assert.equal(guide.match(/data-action="three-prompt"/g)?.length,18);
  assert.equal(guide.match(/data-action="reading-top"/g)?.length,2);
  assert.equal(guide.match(/<h2[ >]/g)?.length,8);
  assert.equal(guide.match(/<details[ >]/g)?.length,12);
  assert.equal(guide.match(/<details open/g)?.length,1);
  assert.equal(guide.match(/loading="lazy"/g)?.length,10);
  for (const link of hrefs(main).filter(x=>x.startsWith('#'))) assert.ok(main.includes('id="'+link.slice(1)+'"'),link);
  for (const path of ['/free-tarot-reading','/tarot-spreads','/career-tarot','/money-tarot','/love-tarot']) assert.ok(hrefs(guide).includes(path),path);
  const stories = [...guide.matchAll(/<article id="three-example-\d">(.*?)<\/article>/gs)];
  assert.equal(stories.length,3);
  stories.forEach(([,story],i)=>{
    const links = hrefs(story);
    assert.equal(links.length,3);
    assert.equal(story.match(/class="reversed"/g)?.length ?? 0,[0,2,3][i]);
    for (const href of links) assert.ok(story.includes('/cards/'+href.split('/').pop()+'.webp'));
  });
  const count = html => html.replace(/<[^>]*>|&[a-z]+;/g,' ').match(/[a-z]+(?:[’'-][a-z]+)*/gi).length;
  const total = count(guide), shown = count(guide.replace(/(<details>.*?<\/summary>).*?<\/details>/gs,'$1'));
  assert.ok(total>=4500 && total<=5000 && shown>=3650 && shown<=4600, [total,shown].join('/'));
  assert.deepEqual(JSON.parse(read('dist/three-context.json')),JSON.parse(read('content/three-card.json')));
  assert.match(read('dist/_headers'),/\/three-context\.json\s+Cache-Control: no-cache\s+X-Robots-Tag: noindex/);
  console.log('Three-card guide including navigation:',total,'words,',shown,'shown by default.');
}
console.log('Checked', pages.size, 'pages, internal links, metadata, sitemap and both draw modes.');
