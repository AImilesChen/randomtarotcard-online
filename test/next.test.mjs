import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {decode,encode,validateTheme} from '../src/lib/model.ts';
import {nextReading} from '../src/lib/next.ts';
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const theme=json('public/next-readings.json'),ids=new Set(json('content/cards.json').map(c=>c.id));
const {sides}=json('content/deck.json');
const guides=Object.fromEntries(Object.keys(theme).map(k=>[k,{story:'Look at '+k}]));
test('Next Step has 468 distinct position cues, including reversals',()=>{
  validateTheme(theme,ids);
  assert.equal(new Set(Object.values(theme).flat()).size,468);
  const keys=Object.keys(theme);
  for(let i=0;i<keys.length;i++){
    const cards=[0,2,4].map(n=>{const key=keys[(i+n)%keys.length];return {key,name:sides[key].name}});
    const [a,b,c]=cards.map(v=>v.key);
    const result=nextReading(cards,theme,sides,guides,'general');
    assert.ok(result.together.includes(theme[a][0]));
    assert.equal(result.action,theme[b][1]);
    assert.equal(result.depth.headline,result.action);
    assert.ok(result.notes.every(n=>n.picture && n.application && n.prompt));
    assert.ok(result.depth.avoid && result.depth.step);
    assert.equal(result.check,theme[c][2]);
    assert.ok(result.check.endsWith('?'));
    assert.doesNotMatch(JSON.stringify(result),/undefined|<script/);
    assert.deepEqual(result.notes.map(n=>n.scene),cards.map(t=>guides[t.key].story));
  }
});
test('Next Step and timeline can share cards without sharing identity',()=>{
  const cards='.the-star~r.the-sun~u.strength~u';
  for(const spread of ['next3','three']){
    const key='v1.'+spread+cards;
    assert.equal(encode(decode(key,ids)),key);
    assert.equal(decode(key,ids).spread,spread);
  }
  for(const key of ['v1.next3.the-star~r.the-star~u.strength~u','v1.next3'+cards+'.extra','v1.next3.the-sun~u','v1.other'+cards])
    assert.equal(decode(key,ids),null);
});