import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSearch, matchesCard } from '../src/lib/library.ts';
import { majorIds } from '../src/lib/birth.ts';

const cards = JSON.parse(readFileSync('content/cards.json','utf8'));
function search(input) {
  const q = parseSearch(input);
  return cards.filter(c => matchesCard(q, c.name, c.suit === 'Major Arcana' ? majorIds.indexOf(c.id) : undefined)).map(c => c.id);
}

test('All 78 names resolve uniquely in both directions', () => {
  assert.equal(cards.length,78);
  for (const c of cards) {
    for (const d of ['upright','reversed']) {
      const input = '  ' + c.name.toUpperCase() + '  ' + d;
      assert.deepEqual(search(input),[c.id],input);
      assert.equal(parseSearch(input).direction,d);
    }
  }
});

test('Numeric search includes major numbers and exact suit ranks, never partial Roman numerals', () => {
  for (const [n,id] of majorIds.entries()) {
    const found = search(String(n));
    assert.equal(found[0],id);
    assert.equal(found.length,n>=1 && n<=10 ? 5 : 1);
  }
  for (const suit of ['cups','wands','swords','pentacles']) {
    for (const [i,n] of ['I','II','III','IV','V','VI','VII','VIII','IX','X'].entries()) {
      const result = search(n + ' of ' + suit);
      assert.equal(result.length,1);
      assert.deepEqual(result,search((i+1) + suit));
    }
  }
  assert.deepEqual(search('XVIII reversed'),['the-moon']);
  assert.deepEqual(search('XXI'),['the-world']);
  assert.deepEqual(search('XIIX'),[]);
  assert.deepEqual(search('22'),[]);
});

test('Alternate decks, short queries, word order and empty input', () => {
  for (const s of ['two cups','2 cups','II chalices','2 of cups','CUPS 02','two-of-cups'])
    assert.deepEqual(search(s),['two-of-cups']);
  for (const s of ['2 disks','two of coins','II discS'])
    assert.deepEqual(search(s),['two-of-pentacles']);
  assert.deepEqual(search('judgment'),['judgement']);
  assert.deepEqual(search('moon reversed'),['the-moon']);
  assert.deepEqual(search('magici'),['the-magician']);
  assert.deepEqual(search('knight rods'),['knight-of-wands']);
  assert.deepEqual(search('5 7 swords'),[]);
  assert.deepEqual(search('???'),[]);
  assert.equal(search('  ').length,78);
});
