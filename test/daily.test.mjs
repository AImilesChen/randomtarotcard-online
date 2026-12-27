import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  dailyDraw,
  dailyKey,
  decode,
  encode,
  localDate,
  todaysCard,
  entries,
  save,
} from '../src/lib/model.ts';

const read = (file) => JSON.parse(readFileSync('content/' + file, 'utf8'));
const ids = new Set(read('cards.json').map((c) => c.id));
const a = { id: 'the-star', reversed: true };
const b = { id: 'the-moon', reversed: false };

test('one local day, two tabs, next day draw, separate history and share', () => {
  const db = new Map();
  const storage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) };
  const day = localDate(new Date(2026, 11, 31, 23, 59));
  const next = localDate(new Date(2027, 0, 1, 0, 1));
  const first = dailyDraw(storage, ids, a, day);
  assert.equal(first.kind, 'first');
  const second = dailyDraw(storage, ids, b, day);
  assert.equal(second.kind, 'restore');
  assert.deepEqual(first.reading, second.reading);
  assert.equal(todaysCard(storage, ids, next), null);
  assert.equal(save(storage, ids, first.reading), true);
  const tomorrow = dailyDraw(storage, ids, b, next);
  assert.equal(tomorrow.kind, 'return');
  assert.deepEqual(tomorrow.reading.cards, [b]);
  const shared = encode(first.reading);
  assert.equal(shared, entries(storage, ids)[0].key);
  assert.deepEqual(decode(shared, ids), first.reading);
  assert.equal(decode(shared + '.the-moon~u', ids), null);
  assert.equal(shared.includes(day), false);
  storage.setItem(dailyKey, 'malformed');
  assert.equal(dailyDraw(storage, ids, b, next).kind, 'first');
  assert.throws(
    () =>
      dailyDraw(
        {
          getItem: () => null,
          setItem() {
            throw Error('blocked');
          },
        },
        ids,
        a,
        day,
      ),
    /blocked/,
  );
});

test('complete authored daily guidance and three/six position coverage', () => {
  const deck = read('deck.json');
  const seen = new Set();
  for (const id of ids)
    for (const side of ['upright', 'reversed']) {
      const key = id + ':' + side;
      assert.match(deck.daily[key], /^[A-Z][^<>]+\.$/);
      const positions = deck.positions.filter((p) => ['three', 'six'].includes(p.spread));
      assert.equal(positions.length, 9);
      for (const { spread, position_id } of positions) {
        const text = deck.interpretations[[key, spread, position_id].join(':')];
        assert.ok(text && !/[<>]|undefined/.test(text), key);
        assert.notEqual(text, deck.sides[key].meaning);
        seen.add(text);
      }
    }
  assert.equal(seen.size, 1404);
  assert.equal(new Set(Object.values(deck.daily)).size, 156);
});
