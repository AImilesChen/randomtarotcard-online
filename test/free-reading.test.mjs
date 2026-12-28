import test from 'node:test';
import assert from 'node:assert/strict';
import {undoLastPick, readTogether} from '../src/lib/free-reading.ts';

test('Undo restores every card, orientation and page after multiple picks and viewport changes', () => {
  const cards = Array.from({length:78},(_,i)=>({id:'card-'+i, reversed:!!(i%2)}));
  const pile = cards.slice(), chosen = [], positions = [], snapshots = [];
  for (const index of [77, 18, 0, 53, 73, 72]) {
    snapshots.push(pile.slice());
    positions.push(index);
    chosen.push(pile.splice(index, 1)[0]);
  }
  for (const batch of [6, 13, 9, 6, 13, 6]) {
    const index = positions.at(-1);
    const card = chosen.at(-1);
    assert.deepEqual(undoLastPick(pile, chosen, positions, batch), {index, offset:Math.floor(index/batch)*batch});
    assert.equal(pile[index], card);
    assert.deepEqual(pile, snapshots.pop());
  }
  assert.equal(undoLastPick(pile, chosen, positions, 6), undefined);
  assert.deepEqual(pile,cards);
});

test('Connections use the drawn sides and pair the appropriate positions', () => {
  const sides = Array.from({length:6}, (_,i)=>({name:'Card '+i,keywords:'theme'+i+', another'}));
  assert.deepEqual(readTogether(sides.slice(0,1)), []);
  const three = readTogether(sides.slice(0,3));
  assert.match(three[0][1], /theme0.*theme1/);
  assert.match(three[1][1], /theme2/);
  const six = readTogether(sides);
  assert.match(six[0][1], /theme1.*theme2/);
  assert.match(six[1][1], /theme3.*theme4/);
  assert.match(six[2][1], /theme0.*theme5/);
});
