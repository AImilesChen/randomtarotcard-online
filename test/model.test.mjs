import test from 'node:test';
import assert from 'node:assert/strict';
import {
  uniform,
  shuffle,
  encode,
  decode,
  entries,
  save,
  forget,
  historyKey,
  dailyKey,
  todaysCard,
} from '../src/lib/model.ts';
const ids = Array.from({ length: 78 }, (_, i) => 'card-' + i);
const allowed = new Set(ids);
test('Fisher-Yates preserves all 78 IDs, honours orientation and supports every first card', () => {
  for (let i = 0; i < 78; i++) {
    let first = true;
    const d = shuffle(ids, false, (n) => {
      if (first) {
        first = false;
        return i;
      }
      return n - 1;
    });
    assert.equal(d[77].id, ids[i]);
    assert.equal(new Set(d.map((x) => x.id)).size, 78);
    assert.ok(d.every((c) => !c.reversed));
  }
  assert.ok(shuffle(ids, true, () => 1).every((c) => c.reversed));
});
test('bounded random draws reject the uneven tail', () => {
  const stream = [4294967295, 9];
  assert.equal(
    uniform(10, () => stream.shift()),
    9,
  );
  assert.throws(() => uniform(0));
});
test('roundtrips, rejects incomplete, duplicate, unknown or altered readings', () => {
  for (const [spread, n] of Object.entries({ one: 1, three: 3, six: 6, yes: 1 })) {
    const cards = shuffle(ids, true).slice(0, n);
    const key = encode({ spread, cards, question: 'SECRET', time: 8 });
    assert.deepEqual(decode(key, allowed), { spread, cards });
    assert.ok(!key.includes('SECRET'));
  }
  for (const key of [
    'v2.one.card-0~u',
    'v1.one.card-0~r.extra',
    'v1.six.card-0~r',
    'v1.__proto__.card-0~r',
    'v1.one.card-0~z',
    'v1.one.card-99~u',
    'v1.three.card-1~u.card-2~u.card-1~r',
    'v1.one.card-0~u~r',
  ])
    assert.equal(decode(key, allowed), null);
});
test('history is opt-in, deduplicated, deletable and separate from daily', () => {
  const db = new Map();
  const store = {
    getItem: (k) => db.get(k),
    setItem: (k, v) => db.set(k, v),
    removeItem: (k) => db.delete(k),
  };
  const r = { spread: 'one', cards: shuffle(ids, false).slice(0, 1), question: 'SECRET' };
  assert.equal(save(store, allowed, r), true);
  assert.equal(save(store, allowed, r), false);
  assert.equal(entries(store, allowed).length, 1);
  assert.ok(!db.get(historyKey).includes('SECRET'));
  store.setItem(dailyKey, JSON.stringify({ date: '2026-12-27', key: encode(r) }));
  assert.equal(todaysCard(store, allowed, '2026-12-27').cards[0].id, r.cards[0].id);
  assert.equal(todaysCard(store, allowed, '2026-12-28'), null);
  forget(store, allowed, encode(r));
  assert.ok(!db.has(historyKey));
});
