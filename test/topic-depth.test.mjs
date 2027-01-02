import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loveReading,validateLove} from '../src/lib/love.ts';
import {focusedLove} from '../src/lib/love-situations.ts';
import {topics} from '../src/lib/love-focus.ts';
import {loveDepth} from '../src/lib/love-depth.ts';
import {moneyReading,validateMoney,focusedMoney} from '../src/lib/money.ts';
import {moneyDepth} from '../src/lib/money-depth.ts';

const read = file => JSON.parse(readFileSync(file+'.json'));
const sides = read('content/deck').sides;
const ids = new Set(read('content/cards').map(c=>c.id));
const images = read('content/card-illustrations');
const symbols = read('content/reflection-symbols');
const words = s => s.match(/[a-z]+(?:['’-][a-z]+)*/gi).length;
const card = key => ({key, name:sides[key].name});
const love = validateLove(read('public/love-context'),ids);
const theme = read('public/love-readings');
const money = validateMoney(read('public/money-context'),ids);
const mt = read('public/money-readings');
const cases = [
  ['love',topics,love,(cards,area,preset)=>loveDepth(cards,love,theme,
      area ? focusedLove(cards,love,area,preset) : loveReading(cards,love),area)],
  ['money',Object.keys(read('content/money-topics')),money,(cards,area,preset)=>moneyDepth(cards,money,
      area ? focusedMoney(cards,money,area,preset) : moneyReading(cards,money,mt),area)]
];

test('78 images match the deck, with a different reading in each direction',()=>{
  assert.deepEqual(new Set(Object.keys(images)),ids);
  assert.deepEqual(new Set(Object.keys(symbols)),ids);
  assert.equal(new Set(Object.values(symbols).flatMap(s=>[s.upright,s.reversed])).size,156);
});

for (const [kind,areas,context,make] of cases) {
  test(kind+' · three positions, both directions, eight scenes and the general reading',()=>{
    assert.equal(areas.length,8);
    const keys = Object.keys(context);
    assert.equal(keys.length,156);
    const leads = [new Set(),new Set(),new Set()];
    for(let i=0;i<keys.length;i++){
      const cards = [0,5,11].map(j=>card(keys[(i+j)%keys.length]));
      assert.equal(new Set(cards.map(c=>c.name)).size,3);
      const titles = new Set(), exercises = new Set(), offers = new Set();
      for(const area of [...areas,undefined]){
        const r = make(cards,area);
        const d = r.depth;
        titles.add(d.headline);
        exercises.add(d.connection[1]);
        offers.add(d.offer);
        const output = JSON.stringify(r);
        assert.doesNotMatch(output,/undefined|\[object Object\]|<|>|guaranteed|soulmate|they secretly|will contact you|will make money|buy now|investment advice|\$\d/i);
        assert.equal(new Set(r.followUps.map(pair=>pair[1])).size,3);
        assert.ok(words(d.connection.join(' '))>=85);
        assert.equal(r.notes.length,3);
        assert.equal(new Set(r.notes.map(n=>n.scene)).size,3);
        assert.ok(d.step && r.check && d.tension);
        assert.ok(words(d.offer)>13);
        assert.ok(words([d.tension,...d.overview,...d.connection,d.step,r.check,...r.notes.flatMap(n=>Object.values(n))].join(' '))>=600);
        cards.forEach(({key,name},j)=>{
          const [id,side] = key.split(':');
          const note = r.notes[j];
          assert.equal(note.picture,images[id]+' '+symbols[id][side]);
          const match = name.toLowerCase()+(side==='reversed'?' reversed':'');
          for(const section of [d.overview,d.connection])
            assert.ok(section.join(' ').toLowerCase().includes(match),match);
          assert.ok(words(Object.values(note).join(' '))>=115,kind+' '+area+' '+key+' '+j);
          if(!area) leads[j].add(note.lead);
        });
        if(['contact','repair','breakup'].includes(area)){
          assert.match(r.notes[2].lead,/without acting on it/);
          assert.doesNotMatch(d.step,/reach out|send them|call them|ask them/i);
        }
      }
      for(const set of [titles,exercises,offers])assert.equal(set.size,9);
    }
    for(const entries of leads) assert.equal(entries.size,156);
  });

  test(kind+' · flipping one card changes its interpretation, not its neighbors',()=>{
    for(const area of areas){
      const hand=['the-star','ten-of-swords','three-of-cups'].map(id=>card(id+':upright'));
      const base=make(hand,area);
      for(let i=0;i<3;i++){
        const next=make(hand.map((c,j)=>i===j?card(c.key.replace('upright','reversed')):c),area);
        assert.notDeepEqual(next.depth.connection,base.depth.connection);
        for(let j=0;j<3;j++){
          if(i===j) assert.notEqual(next.notes[j].picture,base.notes[j].picture);
          else assert.deepEqual(next.notes[j],base.notes[j]);
        }
      }
    }
  });
}
