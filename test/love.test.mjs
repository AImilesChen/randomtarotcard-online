import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loveReading, validateLove } from '../src/lib/love.ts';
import { angles, focusedLove } from '../src/lib/love-situations.ts';
import { situations, situationKeys, topics } from '../src/lib/love-focus.ts';
import { validateTheme, encode, decode, entries, save, forget, spreads } from '../src/lib/model.ts';

const ids = new Set(JSON.parse(readFileSync('content/cards.json')).map(c => c.id));
const love = JSON.parse(readFileSync('public/love-readings.json'));
const example = 'v1.love3.the-lovers~u.two-of-swords~r.page-of-cups~u';
const context = JSON.parse(readFileSync('public/love-context.json'));
const sides = JSON.parse(readFileSync('content/deck.json')).sides;
const face = key => ({key, name: sides[key].name});

test('Eight topics keep distinct prompts, readings and follow-ups for the same hand', () => {
  assert.equal(topics.length, 8);
  const keys = Object.keys(context);
  for (const key of topics) {
    assert.equal(new Set(situations[key].slots).size, 3);
    assert.equal(new Set(situations[key].picks).size, 3);
  }
  for (let i=0; i<keys.length; i++) {
    const hand=[i,(i+18)%keys.length,(i+62)%keys.length].map(n=>face(keys[n]));
    const readings = topics.map(key => focusedLove(hand,context,key));
    for(const field of ['opening','together','action','notes','followUps'])
      assert.equal(new Set(readings.map(r=>JSON.stringify(r[field]))).size,8,field);
    for (const reading of readings) {
      assert.equal(reading.followUps.length,3);
      assert.doesNotMatch(JSON.stringify(reading),/undefined|<|>/);
      for (const card of hand) assert.ok(reading.together.includes(card.name));
    }
  }
});

test('Every situation covers all 14 themes and all 156 faces in each position', () => {
  const keys = Object.keys(context);
  const themes = new Set(Object.values(context).map(row => row[0]));
  assert.equal(themes.size, 14);
  assert.equal(situationKeys.length, 4);
  assert.equal(new Set(Object.values(angles).flatMap(table => Object.values(table).flat())).size, 112);
  for (const situation of situationKeys) {
    const table = angles[situation];
    assert.deepEqual(new Set(Object.keys(table)), themes);
    for (const [i,k] of keys.entries()) {
      const cards = [k, keys[(i+24)%keys.length], keys[(i+62)%keys.length]].map(face);
      const result = focusedLove(cards, context, situation);
      assert.equal(result.action, table[context[cards[2].key][0]][1]);
      assert.ok(result.together.includes(table[context[cards[1].key][0]][0]));
      for (const {name} of cards) assert.ok(result.together.includes(name));
      assert.equal(new Set(result.notes.map(n=>n.prompt)).size, 3);
      assert.doesNotMatch(JSON.stringify(result), /undefined|<|>/);
      if (situation === 'breakup') {
        assert.ok(result.notes.every(n=>n.lead));
        assert.doesNotMatch(result.action, /invite them|contact your ex|ask them|send a message/i);
      }
    }
  }
});

test('Choosing a different situation changes the synthesis and action without changing the cards', () => {
  const cards = ['ace-of-wands:reversed','ten-of-swords:reversed','eight-of-pentacles:upright'].map(face);
  const baseline = loveReading(cards,context);
  const results = situationKeys.map(key=>focusedLove(cards,context,key));
  for (const field of ['together','action']) assert.equal(new Set(results.map(r=>r[field])).size, 4);
  assert.match(results[3].action,/boundary/);
  assert.deepEqual(loveReading(cards,context),baseline);
});
const words = text => text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g).length;

test('Every love face has a scene, a practical action and three distinct position cues', () => {
  const rows = Object.values(validateLove(context, ids));
  assert.equal(new Set(rows.flatMap(row => row.slice(1,4))).size, 468);
  for (const index of [4,5]) assert.equal(new Set(rows.map(row => row[index])).size, 156);
  const key = 'the-star:upright';
  for (const bad of [undefined, [], ['invalid', ...context[key].slice(1)], [...context[key].slice(0,5), '<img>'],
    [...context[key].slice(0,5), ' ']]) assert.throws(() => validateLove({...context, [key]:bad}, ids));
  const { [key]: omitted, ...partial } = context;
  assert.throws(() => validateLove(partial, ids));
});

test('Combined readings reflect all 156 faces in every position, including reversed and mixed draws', () => {
  const keys = Object.keys(love);
  const samples = new Set();
  for (let i = 0; i < keys.length; i++) for (const stride of [3,19,41,95,144]) {
    const cards = [0,1,2].map(p => face(keys[(i + p * stride) % keys.length]));
    const result = loveReading(cards, context);
    samples.add(result.together);
    assert.doesNotMatch(result.together, /undefined|\bguarantees?\b|\bsoulmate\b/i);
    assert.equal(result.action, context[cards[2].key][5]);
    const length = words(result.together);
    assert.ok(length >= 55 && length <= 82);
    let total = length + words(result.action);
    cards.forEach(({key, name}, p) => {
      assert.ok(result.together.includes(name + (key.endsWith(':reversed') ? ' reversed' : '')));
      assert.ok(result.together.includes(context[key][p+1]));
      const {scene, prompt} = result.notes[p];
      assert.equal(scene, context[key][4]);
      assert.match(prompt, /\?$/);
      const count = words([love[key][p], scene, prompt].join(' '));
      assert.ok(count >= 43 && count <= 65);
      total += count;
    });
    assert.ok(total >= 205 && total <= 310);
  }
  assert.equal(samples.size, 780);
});

test('Both example spreads match the guide and regenerate unchanged after saving and sharing', () => {
  const article = readFileSync('content/en/love.md','utf8');
  const store = new Map();
  const storage = {getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v)};
  const combined = reading => loveReading(reading.cards.map(({id,reversed}) =>
    face(id + (reversed ? ':reversed' : ':upright'))), context);
  for (const key of [example, 'v1.love3.the-hermit~u.two-of-pentacles~r.temperance~u']) {
    const reading = decode(key, ids);
    reading.cards.forEach(({id,reversed},i) =>
      assert.ok(article.includes(love[id + (reversed ? ':reversed' : ':upright')][i])));
    assert.ok(save(storage, ids, {...reading, question:'never saved'}));
    assert.doesNotMatch([...store.values()].join(''), /never saved/);
    assert.deepEqual(combined(decode(entries(storage, ids)[0].key, ids)), combined(reading));
    assert.deepEqual(combined(decode(encode(reading), ids)), combined(reading));
  }
});

test('Every face has three distinct love readings and the editorial example is reproducible', () => {
  assert.equal(ids.size, 78);
  assert.equal(Object.keys(validateTheme(love, ids)).length, 156);
  const texts = Object.values(love).flat().map(t => t.trim());
  assert.equal(texts.length, 468);
  assert.equal(new Set(texts).size, 468);
  const article = readFileSync('content/en/love.md', 'utf8');
  decode(example, ids).cards.forEach(({id, reversed}, i) => {
    assert.ok(article.includes(love[id + (reversed ? ':reversed' : ':upright')][i]), id);
  });
  for (const row of [undefined, [], ['a','b',' '], ['a','b','<br>']]) {
    assert.throws(() => validateTheme({...love, 'the-star:upright': row}, ids));
  }
});

test('Love and timeline survive sharing, saving and removal independently', () => {
  const store = new Map();
  const storage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k) };
  const timeline = example.replace('love3', 'three');
  for (const key of [timeline, example]) {
    const reading = decode(key, ids);
    assert.equal(encode(reading), key);
    assert.equal(save(storage, ids, {...reading, question:'private'}), true);
    assert.equal(save(storage, ids, reading), false);
  }
  assert.doesNotMatch([...store.values()].join(''), /private/);
  assert.deepEqual(entries(storage, ids).map(e => e.key), [example, timeline]);
  assert.equal(spreads[decode(example, ids).spread].slots[2], 'Your Next Step');
  assert.equal(spreads[decode(timeline, ids).spread].slots[2], 'Future');
  forget(storage, ids, example);
  assert.deepEqual(entries(storage, ids).map(e => e.key), [timeline]);
  for (const bad of [example + '.the-star~r', example.split('.').slice(0,-1).join('.'),
    example.replace('the-lovers','page-of-cups'), example.replace('the-lovers','unknown'),
    example.replace('~r','~x')]) assert.equal(decode(bad, ids), null);
});
