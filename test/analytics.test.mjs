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
  assert.ok(metric('spread_opened', 'spreads', 'love3'));
  assert.ok(metric('spread_opened', 'spreads', 'career3'));
  assert.ok(metric('reading_completed', 'career', 'career3', 'pick'));
  assert.equal(visit().metric('draw_started', 'career', 'career3', 'pick'), false);
  assert.equal(visit({ preference: saved, url: site + '#reading=v1.career3.x' }).metric('tool_view', 'career'), false);
  assert.ok(metric('draw_completed', 'love', 'love3', 'pick'));
  assert.equal(metric('spread_opened', 'spreads', 'the-lovers'), false);
  assert.equal(visit().metric('spread_opened', 'spreads', 'love3'), false);
  assert.equal(visit({ preference: saved, url: site + '#reading=x' }).metric('tool_view', 'love'), false);
});

function visit({ url = site, privatePage = false, privateTool = false, preference = null, blocked = false } = {}) {
  const scripts = [],
    listeners = {},
    nodes = {},
    cookies = [];
  const location = new URL(url);
  const window = {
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
      if (selector === '#find') return null;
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
  const metric = runInNewContext(source + '\nsetupAnalytics(); metric;', {
    window,
    document,
    localStorage,
    location,
    URL,
    history,
  });
  return { window, nodes, scripts, cookies, listeners, metric, location };
}

test('Birth page never initializes analytics, even with stored consent, campaign tags or a restored page', () => {
  for (const options of [
    { url: site + 'birth-tarot-card' },
    { url: site + 'birth-tarot-card?utm_source=campaign' },
    { url: site + 'birth-tarot-card/' },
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
