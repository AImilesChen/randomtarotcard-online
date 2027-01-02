import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

const source = stripTypeScriptTypes(readFileSync('src/scripts/analytics.ts', 'utf8')).replaceAll(
  'export function',
  'function',
);
const site = 'https://randomtarotcard.online/';
const saved = JSON.stringify({ allow: true, until: Date.now() + 60000 });

test('Spread choices use categories only and respect consent and private links', () => {
  const { metric } = visit({ preference: saved });
  for (const key of ['one','three','six','love3','career3','money3','next3']) {
    assert.ok(metric('spread_opened', 'spreads', key));
    assert.equal(visit().metric('spread_opened', 'spreads', key), false);
  }
  assert.ok(metric('reading_completed', 'career', 'career3', 'pick'));
  assert.equal(visit().metric('draw_started', 'career', 'career3', 'pick'), false);
  assert.equal(visit({ preference: saved, url: site + '#reading=v1.career3.x' }).metric('tool_view', 'career'), false);
  assert.ok(metric('draw_completed', 'love', 'love3', 'pick'));
  assert.equal(metric('spread_opened', 'spreads', 'the-lovers'), false);
  assert.equal(visit().metric('spread_opened', 'spreads', 'love3'), false);
  assert.equal(visit({ preference: saved, url: site + '#reading=x' }).metric('tool_view', 'love'), false);
});

test('Generator interaction events require permission and carry no selection or switch value', () => {
  for (const event of ['draw_mode_selected','deck_shuffled','deck_browsed','reversal_toggled','draw_settings_opened']) {
    const url = site + 'tarot-card-generator';
    const opted = visit({url,preference:saved});
    assert.equal(visit({url}).metric(event,'generator','one','pick'),false);
    assert.ok(opted.metric(event,'generator','one','pick'));
    const fields = opted.window.dataLayer.at(-1)[2];
    assert.deepEqual(Object.keys(fields).sort(),['draw_mode','entry_type','send_to','spread','tool']);
    assert.equal(fields.tool,'generator');
    assert.equal(fields.draw_mode,'pick');
    opted.nodes['#decline'].onclick();
    assert.equal(opted.metric(event,'generator','one','pick'),false);
  }
});

test('Single reading depth is opt-in and carries no reading content', () => {
  for (const event of ['single_topics_viewed','single_practice_viewed']) {
    for (const options of [{}, {privatePage:true,preference:saved}, {preference:saved,url:site+'#reading=v1.one.the-fool~u'},
      {preference:saved,url:site+'#saved=xyz'}]) assert.equal(visit(options).metric(event,'home','one','random'),false);
    const {window,nodes,metric} = visit({preference:saved});
    assert.ok(metric(event,'home','one','random'));
    const payload = window.dataLayer.at(-1)[2];
    assert.deepEqual(Object.keys(payload).sort(),['draw_mode','entry_type','send_to','spread','tool']);
    assert.equal(payload.spread,'one');
    nodes['#decline'].onclick();
    assert.equal(metric(event,'home','one','random'),false);
  }
});

test('Offer activity uses consent and excludes private routes and identifiers', () => {
  for(const event of ['report_offer_viewed','report_sample_opened','report_checkout_started']){
    const v=visit({preference:saved});
    assert.ok(v.metric(event,'home','one'));
    assert.deepEqual(Object.keys(v.window.dataLayer.at(-1)[2]).sort(),['entry_type','send_to','spread','tool']);
    for(const opts of [{},{privateTool:true,preference:saved},{url:site+'#saved=abc',preference:saved}]){
      assert.equal(visit(opts).metric(event,'home','one'),false);
    }
    v.nodes['#decline'].onclick();
    assert.equal(v.metric(event,'home','one'),false);
  }
});

function visit({ url = site, privatePage = false, privateTool = false, preference = null, blocked = false } = {}) {
  const timers = [], scripts = [],
    listeners = {},
    nodes = {},
    cookies = [];
  const location = new URL(url);
  const window = {
    setTimeout(fn) { return timers.push(fn); },
    addEventListener(name, cb) {
      listeners[name] = cb;
    },
  };
  location.reload = () => {
    window.reloaded = true;
  };
  const localStorage = {
    getItem() {
      if (blocked) throw Error();
      return preference;
    },
    setItem(_, value) {
      if (blocked) throw Error();
      preference = value;
    },
  };
  const document = {
    head: {
      append(script) {
        scripts.push(script);
      },
    },
    createElement() {
      return { dataset: {} };
    },
    get cookie() {
      return '_ga=abc; _clsk=test; other=untouched';
    },
    set cookie(value) {
      cookies.push(value);
    },
    querySelector(selector) {
      if (selector === '[data-private-tool]') return privateTool;
      if (selector.includes('#question')) return privatePage;
      if (selector === '#find') return location.pathname === '/tarot-card-meanings' ? {} : null;
      if (selector.startsWith('link')) return { href: location.origin + location.pathname };
      if (selector === '#ahrefs-tag')
        return {
          content: {
            querySelector: () => ({
              src: 'https://analytics.ahrefs.com/analytics.js',
              dataset: { key: 'test' },
            }),
          },
        };
      return (nodes[selector] ??= {
        setAttribute() {},
        focus() {},
        querySelector() {
          return {};
        },
      });
    },
  };
  const history = {
    replaceState(_, __, path) {
      location.href = new URL(path, site).href;
    },
  };
  const {metric,scheduleLibrarySearch} = runInNewContext(source + '\nsetupAnalytics(); ({metric,scheduleLibrarySearch});', {
    window,
    document,
    localStorage,
    location,
    URL,
    history,
  });
  return { window, nodes, scripts, cookies, listeners, metric, location, scheduleLibrarySearch, timers };
}

test('Combination events omit private data and exclude shared visits and replay',()=>{
  const url=site+'tarot-card-combinations';
  for(const hash of ['#pair=v1.the-sun~u.the-moon~r','#card=the-sun~u']){
    const page=visit({url:url+hash,preference:saved});
    assert.equal(page.scripts.length,0);
    assert.equal(page.metric('pair_viewed','combinations'),false);
  }
  const {window,nodes,scripts,metric}=visit({url});
  assert.equal(metric('pair_started','combinations'),false);
  nodes['#allow'].onclick();
  assert.equal(window.clarity,undefined);
  assert.equal(scripts.length,2);
  for(const mode of ['manual','random','example']){
    assert.ok(metric('pair_viewed','combinations',undefined,mode));
    assert.deepEqual(Object.keys(window.dataLayer.at(-1)[2]).sort(),['draw_mode','entry_type','send_to','tool']);
  }
  assert.equal(metric('pair_viewed','combinations',undefined,'the-moon'),false);
});

test('Directory searches only send result ranges with consent and never start replay', () => {
  const url = site + 'tarot-card-meanings';
  const {window, nodes, scripts, scheduleLibrarySearch, timers} = visit({url});
  scheduleLibrarySearch(1);
  assert.equal(timers.length,0);
  nodes['#allow'].onclick();
  assert.equal(window.clarity,undefined);
  assert.equal(scripts.length,2);
  for (const [n,label] of [[0,'none'],[1,'one'],[2,'two_to_four'],[4,'two_to_four'],[5,'five_plus'],[78,'five_plus']]) {
    scheduleLibrarySearch(n);
    timers.shift()();
    const [,event,payload] = window.dataLayer.at(-1);
    assert.equal(event,'library_search');
    assert.deepEqual(Object.keys(payload).sort(),['result_bucket','send_to','tool']);
    assert.equal(payload.result_bucket,label);
  }
  scheduleLibrarySearch(0);
  nodes['#decline'].onclick();
  const len = window.dataLayer.length;
  timers.shift()();
  scheduleLibrarySearch(1);
  assert.equal(timers.length,0);
  assert.equal(window.dataLayer.length,len);
});

test('Money has consent-gated category events without session replay, and private links stay excluded', () => {
  const url = site + 'money-tarot';
  const denied = visit({url});
  denied.nodes['#decline'].onclick();
  assert.equal(denied.scripts.length,0);
  assert.equal(denied.metric('tool_view','money'),false);
  assert.ok(visit({preference:saved}).metric('spread_opened','spreads','money3'));
  for (const preference of [null,saved]) {
    const {window,nodes,scripts,metric} = visit({url,preference});
    if (!preference) {
      assert.equal(scripts.length,0);
      nodes['#allow'].onclick();
    }
    assert.equal(scripts.length,2);
    assert.equal(window.clarity,undefined);
    assert.ok(scripts.every(s=>!s.src.includes('clarity')));
    for (const event of ['tool_view','money_topic_selected','draw_started','reading_completed','money_follow_up','report_checkout_started','reading_saved','reading_shared'])
      assert.ok(metric(event,'money','money3','pick'));
    assert.equal(metric('reading_completed','money','seven-of-cups','pick'), false);
    assert.doesNotMatch(JSON.stringify(window.dataLayer), /seven-of-cups|#reading|~u/);
    nodes['#decline'].onclick();
    assert.equal(metric('draw_started','money','money3','pick'),false);
  }
  for (const base of [site,url]) {
    const link = visit({url:base+'#reading=v1.money3.seven-of-cups~u.four-of-pentacles~r.temperance~u', preference:saved});
    assert.equal(link.scripts.length,0);
    assert.equal(link.metric('tool_view','money'),false);
  }
});

test('Private tools never initializes analytics, even with stored consent, campaign tags or a restored page', () => {
  for (const options of [
    { url: site + 'birth-tarot-card' },
    { url: site + 'birth-tarot-card?utm_source=campaign' },
    { url: site + 'birth-tarot-card/' },
    { url: site + 'yes-or-no-tarot' },
    { url: site + 'yes-or-no-tarot/' },
    { url: site + 'yes-or-no-tarot?utm_source=campaign' },
    { url: site + 'yes-or-no-tarot', preference: null },
    { url: site + 'yes-no-tarot' },
    { url: site + 'free-tarot-reading' },
    { url: site + 'free-tarot-reading/' },
    { url: site + 'free-tarot-reading?utm_source=campaign' },
    { url: site + 'free-tarot-reading', preference: null },
    { privateTool: true },
    { privateTool: true, preference: null },
    { privateTool: true, blocked: true },
    { privateTool: true, preference: JSON.stringify({allow: false, until: Date.now()+60000}) },
  ]) {
    const v = visit({ preference: saved, ...options });
    assert.equal(v.scripts.length, 0);
    assert.equal(v.window.gtag, undefined);
    assert.equal(v.nodes['#analytics'], undefined);
    assert.equal(v.metric('tool_view', 'home'), false);
    assert.equal(v.cookies.length, 0);
    assert.deepEqual(Object.keys(v.listeners), []);
  }
});

test('event categories are opt-in, strip campaign values and stop on withdrawal', () => {
  const { metric, nodes, window, location } = visit({ url: site + '?utm_source=private&utm_medium=email' });
  assert.equal(metric('draw_started', 'home'), false);
  nodes['#allow'].onclick();
  assert.equal(location.href, site);
  assert.ok(metric('draw_completed', 'daily', 'daily', 'random'));
  assert.equal(metric('draw_completed', 'daily', 'private'), false);
  assert.equal(window.dataLayer.at(-1)[2].entry_type, 'campaign');
  assert.ok(!JSON.stringify(window.dataLayer).includes('private'));
  nodes['#decline'].onclick();
  assert.equal(metric('draw_completed', 'daily'), false);
});

test('no requests on first visit, denial, expiry, bad or blocked storage', () => {
  for (const options of [
    {},
    { blocked: true },
    { preference: 'bad' },
    { preference: JSON.stringify({ allow: true, until: Date.now() - 1 }) },
  ]) {
    const { nodes, scripts } = visit(options);
    assert.equal(nodes['#analytics'].hidden, false);
    assert.equal(scripts.length, 0);
    nodes['#decline'].onclick();
    assert.equal(scripts.length, 0);
    assert.equal(nodes['#analytics'].hidden, true);
  }
});

test('only after opt-in, one script per vendor, no ads, revoke stops collection', () => {
  const { window, nodes, scripts, cookies } = visit();
  nodes['#allow'].onclick();
  nodes['#privacy-settings'].onclick();
  nodes['#allow'].onclick();
  assert.deepEqual(
    scripts.map((s) => s.src),
    [
      'https://www.googletagmanager.com/gtag/js?id=G-J8ZPZ2V208',
      'https://analytics.ahrefs.com/analytics.js',
      'https://www.clarity.ms/tag/zzmy307udl',
    ],
  );
  assert.equal(scripts[1].dataset.key, 'test');
  assert.equal(window.dataLayer[0][2].ad_storage, 'denied');
  assert.equal(window.clarity.q[0][1].ad_Storage, 'denied');
  nodes['#decline'].onclick();
  assert.equal(window['ga-disable-G-J8ZPZ2V208'], true);
  assert.equal(window.clarity.q.at(-1)[0], 'stop');
  assert.ok(window.reloaded);
  assert.ok(cookies.some((c) => c.startsWith('_clsk=; Max-Age=0')));
  assert.ok(!cookies.some((c) => c.includes('other')));
});

test('Restored readings keep analytics off and settings available without a banner', () => {
  for (const suffix of ['#reading=v1.yes.the-sun~u', '#saved=example', '?view=saved#saved=example']) {
    const {nodes, scripts} = visit({url:site + suffix});
    assert.equal(nodes['#analytics'].hidden, true);
    assert.equal(nodes['#privacy-settings'].hidden, false);
    nodes['#privacy-settings'].onclick();
    assert.equal(nodes['#analytics'].hidden, false);
    nodes['#allow'].onclick();
    assert.equal(scripts.length, 0);
  }
  assert.equal(visit({}).nodes['#analytics'].hidden, false);
});

test('remember opt-in only on clean public production visits', () => {
  assert.equal(visit({ preference: saved }).scripts.length, 3);
  for (const options of [
    { privatePage: true },
    { url: site + '#reading=x' },
    { url: site + '#saved=x' },
    { url: site + '?view=saved#saved=x' },
    { url: site + '?q=x' },
    { url: 'https://preview.workers.dev/' },
  ]) {
    const { scripts } = visit({ preference: saved, ...options });
    assert.equal(scripts.length, 0);
  }
});

test('Next Step uses only opt-in category events and excludes replay and private links',()=>{
  const url=site+'next-step-tarot';
  const v=visit({url,preference:saved});
  assert.equal(v.scripts.length,2);
  assert.equal(v.window.clarity,undefined);
  for(const event of ['draw_started','reading_completed','report_offer_viewed','report_sample_opened','report_checkout_started']){
    assert.ok(v.metric(event,'next','next3','pick'));
    assert.deepEqual(Object.keys(v.window.dataLayer.at(-1)[2]).sort(),['draw_mode','entry_type','send_to','spread','tool']);
  }
  assert.equal(visit({url}).metric('reading_completed','next','next3','pick'),false);
  assert.equal(visit({url:site+'#reading=v1.next3.the-star~r.the-sun~u.strength~u',preference:saved}).scripts.length,0);
});
