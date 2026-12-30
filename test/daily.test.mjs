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
  forget,
  historyKey,
  parseDrawDate,
  save,
} from '../src/lib/model.ts';

const read = (file) => JSON.parse(readFileSync('content/' + file, 'utf8'));
const ids = new Set(read('cards.json').map((c) => c.id));
const a = { id: 'the-star', reversed: true };
const b = { id: 'the-moon', reversed: false };

test('daily draws remain separate for guests and different accounts in one browser', () => {
  const db = new Map();
  const storage = { getItem: k => db.get(k), setItem: (k,v) => db.set(k,v) };
  const day = '2027-1-3';
  dailyDraw(storage, ids, a, day);
  assert.equal(todaysCard(storage, ids, day, 'member1'), null);
  dailyDraw(storage, ids, b, day, 'member1');
  assert.deepEqual(todaysCard(storage, ids, day).cards, [a]);
  assert.deepEqual(dailyDraw(storage, ids, a, day, 'member1').reading.cards, [b]);
  assert.equal(todaysCard(storage, ids, day, 'member2'), null);
});

test('daily examples and evening reflections cover 156 sides and remain plain text', () => {
  const deck = read('deck.json');
  const notes = read('daily-guide.json');
  assert.deepEqual(Object.keys(notes).sort(), Object.keys(deck.sides).sort());
  for (const field of ['context','evening']) {
    assert.equal(new Set(Object.values(notes).map(n=>n[field])).size, 156);
  }
  for (const [key, note] of Object.entries(notes)) {
    const copy = [deck.daily[key],deck.sides[key].meaning,note.context,note.evening].join(' ');
    assert.doesNotMatch(copy, /[<>]|\b(guaranteed|definitely|destined)\b/i);
    assert.match(note.evening, /\?$/);
    const count = copy.split(/\s+/).length;
    assert.ok(count >= 55 && count <= 85, key);
  }
});

test('the same daily card can be kept on two dates and deleted independently', () => {
  const db = new Map();
  const storage = {getItem:k=>db.get(k), setItem:(k,v)=>db.set(k,v), removeItem:k=>db.delete(k)};
  const first = dailyDraw(storage, ids, a, '2026-12-31').reading;
  const link = encode(first);
  const old = {key:link, time:1700000000000};
  storage.setItem(historyKey, JSON.stringify([old]));
  for (const date of ['2026-12-31','2027-1-1']) {
    const draw = dailyDraw(storage, ids, a, date).reading;
    assert.equal(save(storage, ids, draw, date), true);
    assert.equal(save(storage, ids, draw, date), false);
    assert.equal(encode(draw), link);
  }
  const list = entries(storage, ids);
  assert.deepEqual(list.map(e=>e.drawDate), ['2027-1-1','2026-12-31',undefined]);
  forget(storage, ids, list[1].ref);
  assert.deepEqual(entries(storage, ids), [list[0],list[2]]);
  assert.deepEqual(todaysCard(storage, ids, '2027-1-1'), first);
  assert.equal(save(storage, ids, {...first, spread:'one'}),true);
  assert.equal(save(storage, ids, {...first, spread:'one'}),false);
  assert.equal(entries(storage, ids)[0].drawDate, undefined);
});

test('travel follows the local calendar, keeping only the latest automatic draw', () => {
  const db = new Map();
  const storage = {getItem:k=>db.get(k), setItem:(k,v)=>db.set(k,v)};
  const first = dailyDraw(storage, ids, a, '2027-1-1');
  save(storage, ids, first.reading, '2027-1-1');
  assert.equal(todaysCard(storage, ids, '2026-12-31'), null);
  assert.equal(dailyDraw(storage, ids, b, '2026-12-31').kind, 'return');
  assert.equal(todaysCard(storage, ids, '2027-1-1'), null);
  assert.equal(entries(storage, ids)[0].drawDate, '2027-1-1');
  assert.equal(localDate(parseDrawDate('2028-2-29')), '2028-2-29');
  for (const bad of ['2027-2-29','2026-13-1','2026-12-1x',null]) {
    assert.equal(parseDrawDate(bad), undefined);
  }
});

test('older automatic one-card records restore as daily without changing shared or saved single cards', () => {
  const single = {spread:'one', cards:[a]};
  const value = JSON.stringify({key:encode(single),date:'2027-1-1'});
  const storage = {getItem:()=>value};
  assert.deepEqual(todaysCard(storage, ids, '2027-1-1'), {spread:'daily',cards:[a]});
  assert.deepEqual(dailyDraw(storage,ids,b,'2027-1-1').reading, {spread:'daily',cards:[a]});
  assert.deepEqual(decode(encode(single),ids), single);
});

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
