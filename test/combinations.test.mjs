import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { combine, fragment, decodePair, validatePairs, faceKey } from '../src/lib/combinations.ts';
import { shuffle } from '../src/lib/model.ts';

const read = (file) => JSON.parse(readFileSync('content/' + file + '.json', 'utf8'));
const deck = read('cards');
const names = new Map(deck.map((c) => [c.id, c.name]));
const ids = new Set(names.keys());
const data = validatePairs(
  Object.fromEntries(['faces', 'bridges', 'featured'].map((f) => [f, read('combinations/' + f)])),
  ids,
);
const sides = [false, true];
const pick = (id, reversed = false) => ({ id, reversed });

test('All ordered pairs preserve their cards in links and produce consistent interpretations', () => {
  let ordered = 0;
  const distinct = new Set(),
    features = new Set(),
    topics = new Set();
  for (const a of ids)
    for (const b of ids)
      for (const u of sides)
        for (const v of sides) {
          const x = pick(a, u),
            y = pick(b, v);
          if (a === b) {
            assert.throws(() => combine(x, y, data, names));
            assert.equal(fragment([x, y]), '');
            continue;
          }
          const story = combine(x, y, data, names);
          assert.deepEqual(story, combine(y, x, data, names));
          assert.deepEqual(decodePair(fragment([x, y]), ids), [x, y]);
          assert.ok(story.title && story.body.length > 80 && story.question.endsWith('?'));
          assert.doesNotMatch(story.body, /undefined|null|<|\bguarantee[s]?\b|will definitely/i);
          if (story.featured) features.add(story.body);
          else {
            const faces = [x, y].map((c) => data.faces[faceKey(c)]);
            for (const [, action] of faces) assert.ok(story.body.includes(action));
            topics.add(
              faces
                .map(([topic]) => topic)
                .sort()
                .join('|'),
            );
          }
          ordered++;
          distinct.add(story.body);
        }
  assert.deepEqual([ordered, distinct.size, features.size, topics.size], [24024, 12012, 96, 55]);
});
test('Featured texts follow editorial order independently of card order', () => {
  for (const {
    ids: [a, b],
    states,
  } of data.featured)
    for (const u of sides)
      for (const v of sides) {
        const { title, body, question } = combine(pick(b, v), pick(a, u), data, names);
        assert.deepEqual([title, body, question], states[2 * Number(u) + Number(v)]);
      }
});
test('Reject altered states, incomplete content and invalid single cards', () => {
  assert.deepEqual(decodePair('#card=the-sun~r', ids), [pick('the-sun', true), null]);
  for (const hash of [
    '#card=the-sun~r~',
    '#card=x~u',
    '#pair=v2.the-moon~u.the-sun~r',
    '#pair=v1.the-sun~r.the-sun~u',
    '#pair=v1.the-moon~u.the-sun~x',
    '#pair=v1.the-sun~u',
    '#pair=v1.the-sun~r.the-moon~u.extra',
    '#reading=v1.one.the-sun~u',
  ])
    assert.equal(decodePair(hash, ids), null);
  for (const part of ['faces', 'bridges', 'featured']) {
    const bad = structuredClone(data);
    delete bad[part][Object.keys(bad[part])[0]];
    assert.throws(() => validatePairs(bad, ids));
  }
  for (let i = 0; i < 100; i++) {
    const [a, b] = shuffle([...ids], false);
    assert.ok(a.id !== b.id && !a.reversed && !b.reversed);
  }
});
