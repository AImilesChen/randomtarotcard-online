import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spreads, themeFor, validateTheme, encode, decode, entries, save, forget, dailyKey } from '../src/lib/model.ts';

import { validateMoney, moneyReading, focusedMoney } from '../src/lib/money.ts';

const ids = new Set(JSON.parse(readFileSync('content/cards.json')).map(c => c.id));
const money = JSON.parse(readFileSync('public/money-readings.json'));
const career = JSON.parse(readFileSync('public/career-readings.json'));
const love = JSON.parse(readFileSync('public/love-readings.json'));
const link = 'v1.money3.seven-of-cups~u.four-of-pentacles~r.temperance~u';

test('All 468 money prompts are specific to the spread and the example matches live positions', () => {
  assert.equal(ids.size,78);
  assert.equal(Object.keys(validateTheme(money,ids)).length,156);
  const texts = [...Object.values(career), ...Object.values(love), ...Object.values(money)].flat().map(t=>t.trim());
  assert.equal(new Set(texts).size,1404);
  for (const row of Object.values(money)) for (const text of row) {
    assert.doesNotMatch(text,/\b(?:guaranteed?|windfall|profit|bankruptcy|debt|borrow|invest|gamble|lottery|you will|you must|buy now|sell now)\b|[$€£]/i);
    assert.equal(text.trim(), text);
  }
  const article = readFileSync('content/en/money.md','utf8');
  const reading = decode(link,ids);
  assert.equal(themeFor('money'),reading.spread);
  assert.equal(spreads[reading.spread].readings,'/money-readings.json');
  reading.cards.forEach(({id,reversed},i)=>{
    assert.ok(article.includes(money[id+(reversed?':reversed':':upright')][i]));
    assert.ok(article.includes(spreads.money3.slots[i]));
  });
  for(const bad of [null,{},love['the-fool:upright'],{...money,'justice:upright':['a','b']},
    {...money,'the-star:reversed':['abc','  ','<html>']}]) assert.throws(()=>validateTheme(bad,ids));
});

test('Money, career, love and timeline retain independent history and link identities for identical cards',()=>{
  const store = new Map([[dailyKey,'untouched']]);
  const storage = {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const links=['three','love3','career3','money3'].map(key=>link.replace('money3',key));
  for(const value of links) {
    const r=decode(value,ids);
    assert.equal(encode(r),value);
    assert.equal(save(storage,ids,{...r,question:'private notes'}),true);
    assert.equal(save(storage,ids,r),false);
  }
  assert.doesNotMatch([...store.values()].join(''),/private notes/);
  assert.deepEqual(entries(storage,ids).map(e=>e.key),[...links].reverse());
  forget(storage,ids,link);
  assert.deepEqual(entries(storage,ids).map(e=>e.key),[links[2],links[1],links[0]]);
  assert.equal(store.get(dailyKey),'untouched');
  for(const invalid of [link.replace('temperance','four-of-pentacles'),link.replace('~r','~x'),
    link.replace('money3','money'),link.split('.').slice(0,-1).join('.'),link+'.strength~r']) {
    assert.equal(decode(invalid,ids),null);
  }
});

const context = JSON.parse(readFileSync('public/money-context.json'));
const sides = JSON.parse(readFileSync('content/deck.json')).sides;
const face = key => ({key, name:sides[key].name});
const interpret = r => moneyReading(r.cards.map(c => face(c.id+(c.reversed?':reversed':':upright'))),context,money);
const words = text => text.match(/[a-z]+(?:['’-][a-z]+)*/gi).length;

test('Money themes, exercises and imagery cover both orientations with no unsafe or missing fields',()=>{
  const rows = Object.values(validateMoney(context,ids));
  for(let i=3;i<9;i++) assert.equal(new Set(rows.map(row=>row[i])).size,156);
  assert.equal(new Set(rows.flatMap(row=>row.slice(3,6))).size,468);
  const key='the-star:upright';
  const {[key]:row,...partial}=context;
  assert.throws(()=>validateMoney(partial,ids));
  for(const invalid of [null,[],money[key],['unknown',...row.slice(1)],[...row.slice(0,8),'  '],[...row.slice(0,8),'<br>']])
    assert.throws(()=>validateMoney({...partial,[key]:invalid},ids));
});

test('780 combinations preserve three distinct positions, both directions, one exercise and a check',()=>{
  const output=new Set(), keys=Object.keys(money);
  for(let i=0;i<keys.length;i++) for(const step of [3,19,41,95,144]){
    const cards=[0,1,2].map(j=>face(keys[(i+step*j)%keys.length]));
    assert.equal(new Set(cards.map(c=>c.key.split(':')[0])).size,3);
    const r=moneyReading(cards,context,money);
    output.add(r.together);
    assert.ok(words(r.together)>=55 && words(r.together)<=90);
    assert.ok(words(r.action+' '+r.check)>=32 && words(r.action+' '+r.check)<=60);
    assert.match(r.check,/\?$/);
    assert.equal(new Set([r.check,...r.notes.map(n=>n.prompt)]).size,4);
    assert.doesNotMatch(JSON.stringify(r),/undefined|\b(?:guaranteed?|windfall|profit|bankruptcy|debt|borrow|invest|gamble|lottery|you will|you must|buy now|sell now)\b|[$€£]/i);
    let total=words([r.together,r.action,r.check].join(' '));
    cards.forEach(({key,name},pos)=>{
      assert.ok(r.together.includes(name+(key.endsWith(':reversed')?' reversed':'')));
      assert.ok(r.together.includes(context[key][[3,4,8][pos]]));
      const n=r.notes[pos];
      assert.equal(n.scene,context[key][6]);
      const length=words(Object.values(n).join(' '));
      assert.ok(length>=43 && length<=68);
      total+=length;
    });
    assert.ok(total>=230 && total<=320);
  }
  assert.equal(output.size,780);
});

test('A premium product, a concrete use and a personal connection do not turn into a gift exercise',()=>{
  const r=interpret(decode('v1.money3.king-of-pentacles~r.ace-of-pentacles~u.page-of-cups~u',ids));
  assert.match(r.together,/sturdiest/);
  assert.match(r.action,/I can picture myself using this/);
  assert.doesNotMatch(JSON.stringify(r),/gift|present for|spontaneous gesture/i);
});

test('Guide cases reproduce all nine original lines and keep the selected question out of links and storage',()=>{
  const copy=readFileSync('content/en/money.md','utf8').split('## Five Example Money Tarot Readings')[1].split('## 15 Tarot Cards')[0].split('### ').slice(1);
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const links=[link,'v1.money3.ten-of-wands~u.six-of-pentacles~u.justice~r','v1.money3.eight-of-pentacles~u.four-of-pentacles~u.the-hermit~u'];
  assert.equal(copy.length,5);
  links.forEach((key,i)=>{
    const r={...decode(key,ids),question:'private question'};
    r.cards.forEach(({id,reversed},j)=>assert.ok(copy[i].includes(money[id+(reversed?':reversed':':upright')][j])));
    assert.equal(encode(r),key);
    assert.ok(save(storage,ids,r));
    assert.doesNotMatch([...map.values()].join(''),/private question/);
    assert.deepEqual(interpret(r),interpret(decode(entries(storage,ids)[0].key,ids)));
  });
});

test('Every money topic keeps distinct positions, follow-ups and orientation cues',()=>{
  const topics=JSON.parse(readFileSync('content/money-topics.json'));
  const rows=validateMoney(JSON.parse(readFileSync('public/money-context.json')),ids);
  const sides=JSON.parse(readFileSync('content/deck.json')).sides;
  const labels=new Set(), keys=Object.keys(rows);
  for(let i=0;i<keys.length;i++){
    const cards=[0,2,4].map(offset=>keys[(i+offset)%keys.length]).map(key=>({key,name:sides[key].name}));
    const messages=new Set(),actions=new Set();
    for(const key of Object.keys(topics)){
      const res=focusedMoney(cards,rows,key);
      assert.equal(res.notes.length,3);
      assert.equal(res.followUps.length,3);
      messages.add(res.together);actions.add(res.action);assert.ok(res.check.endsWith("?"));
      for(const [j,[q,reply]] of res.followUps.entries()){
        labels.add(q);
        assert.ok(reply.includes(cards[j].name) && reply.includes(topics[key].slots[j]));
        assert.equal(focusedMoney(cards,rows,key,j).opening,res.notes[j].scene);
      }
      assert.doesNotMatch(JSON.stringify(res),/undefined|<|>|you must|you should invest|guaranteed/i);
    }
    assert.equal(messages.size,8);assert.equal(actions.size,8);
  }
  assert.equal(labels.size,24);
});
