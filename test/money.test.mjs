import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spreads, themeFor, validateTheme, encode, decode, entries, save, forget, dailyKey } from '../src/lib/model.ts';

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
