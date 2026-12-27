import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spreads, themeFor, validateTheme, encode, decode, entries, save, forget, dailyKey } from '../src/lib/model.ts';

const ids = new Set(JSON.parse(readFileSync('content/cards.json')).map(c => c.id));
const career = JSON.parse(readFileSync('public/career-readings.json'));
const love = JSON.parse(readFileSync('public/love-readings.json'));
const link = 'v1.career3.three-of-pentacles~u.two-of-swords~r.the-emperor~u';

test('All 468 work prompts are specific to the spread and the example matches live positions', () => {
  assert.equal(ids.size,78);
  assert.equal(Object.keys(validateTheme(career,ids)).length,156);
  const texts = [...Object.values(love), ...Object.values(career)].flat().map(t=>t.trim());
  assert.equal(new Set(texts).size,936);
  const article = readFileSync('content/en/career.md','utf8');
  const reading = decode(link,ids);
  assert.equal(themeFor('career'),reading.spread);
  assert.equal(spreads[reading.spread].readings,'/career-readings.json');
  reading.cards.forEach(({id,reversed},i)=>{
    assert.ok(article.includes(career[id+(reversed?':reversed':':upright')][i]));
    assert.ok(article.includes(spreads.career3.slots[i]));
  });
  for(const bad of [null,{},love['the-fool:upright'],{...career,'justice:upright':['a','b']},
    {...career,'the-star:reversed':['abc','  ','<html>']}]) assert.throws(()=>validateTheme(bad,ids));
});

test('Career, love and timeline retain independent history and link identities for identical cards',()=>{
  const store = new Map([[dailyKey,'untouched']]);
  const storage = {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const links=['three','love3','career3'].map(key=>link.replace('career3',key));
  for(const value of links) {
    const r=decode(value,ids);
    assert.equal(encode(r),value);
    assert.equal(save(storage,ids,{...r,question:'private notes'}),true);
    assert.equal(save(storage,ids,r),false);
  }
  assert.doesNotMatch([...store.values()].join(''),/private notes/);
  assert.deepEqual(entries(storage,ids).map(e=>e.key),[...links].reverse());
  forget(storage,ids,link);
  assert.deepEqual(entries(storage,ids).map(e=>e.key),[links[1],links[0]]);
  assert.equal(store.get(dailyKey),'untouched');
  for(const invalid of [link.replace('the-emperor','two-of-swords'),link.replace('~r','~x'),
    link.replace('career3','career'),link.split('.').slice(0,-1).join('.'),link+'.strength~r']) {
    assert.equal(decode(invalid,ids),null);
  }
});
