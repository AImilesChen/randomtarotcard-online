import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateTheme, encode, decode, entries, save, forget, spreads } from '../src/lib/model.ts';

const ids = new Set(JSON.parse(readFileSync('content/cards.json')).map(c => c.id));
const love = JSON.parse(readFileSync('public/love-readings.json'));
const example = 'v1.love3.the-lovers~u.two-of-swords~r.page-of-cups~u';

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
