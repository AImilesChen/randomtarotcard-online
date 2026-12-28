import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encode, decode, shuffle, spreads} from '../src/lib/model.ts';

const content = name => JSON.parse(readFileSync('content/' + name + '.json','utf8'));
const sides = content('deck').sides;
const notes = content('yes-next');
const ids = new Set(content('cards').map(c=>c.id));

test('Every drawn side has a distinct practical consideration and next step', () => {
  assert.equal(ids.size,78);
  assert.deepEqual(Object.keys(notes).sort(),Object.keys(sides).sort());
  for (const field of ['consider','next']) {
    const lines = Object.values(notes).map(pair=>pair[field]);
    assert.equal(new Set(lines).size,156);
    for(const line of lines) {
      assert.ok(line.length > 22 && line.length < 160, line);
      assert.doesNotMatch(line, /[<>]|\b(?:guarantee|definitely|certainly|will happen)\b|100%/i);
    }
  }
  assert.match(notes['four-of-wands:upright'].next, /agree/);
  assert.match(notes['two-of-swords:upright'].next, /detail/);
  assert.match(notes['eight-of-swords:reversed'].next, /assumption/);
});

test('Yes or No keeps all existing outcomes and restores each side without the question', () => {
  assert.equal(spreads.yes.url,'/yes-or-no-tarot');
  for (const reversed of [false, true]) {
    const totals = {Yes:0,No:0,Maybe:0};
    for (const id of ids) {
      const card = {id,reversed};
      const reading = {spread:'yes', cards:[card]};
      const key = encode({...reading,question:'PRIVATE'});
      assert.doesNotMatch(key,/PRIVATE/);
      assert.deepEqual(decode(key,ids), reading);
      const side = sides[id + ':' + (reversed ? 'reversed' : 'upright')];
      assert.ok(side.reason && side.question);
      totals[side.answer]++;
    }
    assert.deepEqual(totals,reversed ? {Yes:6,No:14,Maybe:58} : {Yes:48,No:9,Maybe:21});
  }
  assert.ok(shuffle([...ids],false).every(c => !c.reversed));
});
