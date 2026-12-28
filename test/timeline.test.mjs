import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode, encode } from '../src/lib/model.ts';
import { timelineReading, validateTimeline } from '../src/lib/timeline.ts';

const json = file => JSON.parse(readFileSync('content/' + file + '.json', 'utf8'));
const deck = json('deck');
const ids = json('cards').map(row => row.id);
const rows = validateTimeline(json('three-card'), new Set(ids));

test('Timeline rejects missing cards, incomplete faces and unsafe markup before rendering', () => {
  for (const value of [null, {}, { ...rows, extra: true }]) {
    assert.throws(() => validateTimeline(value, new Set(ids)));
  }
  for (const key of ['past','present','future']) {
    const copy = structuredClone(rows);
    assert.equal(new Set(ids.flatMap(id => [rows[id].upright[key],rows[id].reversed[key]])).size,156);
    for (const value of ['',null, '<b>markup is not allowed</b>']) {
      copy[ids[3]].reversed[key] = value;
      assert.throws(() => validateTimeline(copy, new Set(ids)));
    }
  }
});

test('780 distinct timelines cover every position, direction, word budget and share round trip', () => {
  const results = new Set(), notes = new Set(), seen = new Set();
  for (let pattern = 0; pattern < 5; pattern++) for (let i = 0; i < ids.length; i++) for (const flip of [0,1]) {
    const cards = [0,1,2].map(slot => ({
      id: ids[(i + (pattern + 1)*slot) % ids.length],
      reversed: Boolean(flip ^ ((pattern >> slot) & 1)),
    }));
    const reading = {spread:'three',cards};
    const encoded = encode(reading);
    results.add(encoded);
    const restored = decode(encoded,new Set(ids));
    assert.deepEqual(restored, reading);
    const r = timelineReading(cards,deck,rows);
    assert.deepEqual(timelineReading(restored.cards,deck,rows),r);
    assert.doesNotMatch(JSON.stringify(r),/undefined|<|>|guaranteed|destined|certainly will/i);
    const words = r.together.split(/\s+/).length;
    assert.ok(words >= 55 && words <= 85, r.together);
    cards.forEach(({id,reversed},slot) => {
      const direction = reversed ? 'reversed' : 'upright';
      const key = id + ':' + direction;
      seen.add(key + ':' + slot);
      const note = Object.values(r.notes[slot]).join(' ');
      notes.add(note);
      assert.ok(note.includes(rows[id].image) && note.includes(deck.sides[key].meaning));
      assert.ok(note.split(/\s+/).length >= 45 && note.split(/\s+/).length <= 70,note);
      assert.ok(r.together.includes(rows[id][direction][['past','present','future'][slot]]));
      if (slot === 1) assert.equal(r.action, deck.daily[key]);
      if (slot === 2) assert.ok(r.check.startsWith(deck.sides[key].question));
    });
  }
  assert.equal(results.size,780);
  assert.equal(notes.size,468);
  assert.equal(seen.size,468);
});

test('The old v1.three link and illustrated examples retain their order and conditional future', () => {
  for (const tokens of [
    'the-empress~u.knight-of-pentacles~r.the-fool~r',
    'two-of-swords~r.page-of-cups~r.temperance~r',
    'eight-of-pentacles~u.four-of-cups~u.page-of-wands~u',
    'the-high-priestess~u.the-tower~u.three-of-wands~u',
  ]) {
    const id = 'v1.three.' + tokens;
    const reading = decode(id,new Set(ids));
    assert.equal(encode(reading),id);
    const r = timelineReading(reading.cards,deck,rows);
    assert.match(r.together,/might you notice if /);
    assert.equal(r.together.match(/ reversed/g)?.length ?? 0, tokens.match(/~r/g)?.length ?? 0);
  }
});
