import {careerDepth} from '../src/lib/career-depth.ts';
import {focusedCareer} from '../src/lib/career-situations.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCareer, careerReading } from '../src/lib/career.ts';
import { spreads, themeFor, validateTheme, encode, decode, entries, save, forget, dailyKey } from '../src/lib/model.ts';

const ids = new Set(JSON.parse(readFileSync('content/cards.json')).map(c => c.id));
const career = JSON.parse(readFileSync('public/career-readings.json'));
const love = JSON.parse(readFileSync('public/love-readings.json'));
const link = 'v1.career3.three-of-pentacles~u.two-of-swords~r.the-emperor~u';
const context = JSON.parse(readFileSync('public/career-context.json'));
const sides = JSON.parse(readFileSync('content/deck.json')).sides;
const words = s => s.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g).length;
const face = key => ({key, name:sides[key].name});
const combine = cards => careerReading(cards, context, career[cards[2].key][2]);

test('Career context is complete, unique and safe to render', () => {
  const rows = Object.values(validateCareer(context, ids));
  assert.equal(new Set(rows.flatMap(row => row.slice(1,4))).size,468);
  for (const i of [4,5]) assert.equal(new Set(rows.map(row=>row[i])).size,156);
  const key = 'the-star:upright';
  const { [key]: row, ...rest } = context;
  assert.throws(() => validateCareer(rest, ids));
  for (const value of [null, [], career[key], ['unknown',...row.slice(1)],
    [...row.slice(0,5),'<br>'], [...row.slice(0,5),' ']])
    assert.throws(() => validateCareer({...rest,[key]:value}, ids));
});

test('Every direction in each slot contributes to the reading, action and check across 780 distinct spreads', () => {
  const keys = Object.keys(career);
  const output = new Set();
  for (let i=0; i<keys.length; i++) for (const step of [3,19,41,95,144]) {
    const cards = [0,1,2].map(p => face(keys[(i+p*step)%keys.length]));
    assert.equal(new Set(cards.map(c=>c.key.split(':')[0])).size,3);
    const r = combine(cards);
    output.add(r.together);
    assert.equal(r.action,career[cards[2].key][2]);
    assert.equal(r.check,context[cards[2].key][5]);
    assert.ok(r.action && r.check && r.notes.every(note=>note.scene && note.prompt));
    assert.match(r.check,/\?$/);
    assert.doesNotMatch(JSON.stringify(r), /undefined|\bguarantee[ds]?\b|you will (get|earn|be hired)|you should (resign|quit)/i);
    assert.ok(words(r.together)>=55 && words(r.together)<=82);
    let total = words(r.together)+words(r.action)+words(r.check);
    cards.forEach(({key,name},p)=>{
      const note = r.notes[p];
      assert.ok(r.together.includes(name+(key.endsWith(':reversed')?' reversed':'')));
      assert.ok(r.together.includes(context[key][p+1]));
      assert.equal(note.scene,context[key][4]);
      assert.match(note.prompt,/\?$/);
      assert.equal(!!note.lead,p===2);
      const n = words([note.lead??career[key][p],note.scene,note.prompt].join(' '));
      assert.ok(n>=45 && n<=65);
      total += n;
    });
    assert.ok(total>=225 && total<=320);
  }
  assert.equal(output.size,780);
});

test('All four editorial cases use real position text and restore the same combined reading', () => {
  const sections=readFileSync('content/en/career.md','utf8').split('## Four Example Career Tarot Readings')[1].split('## Ten Tarot Cards')[0].split('### ').slice(1);
  const store = new Map();
  const storage = {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const faces = reading=>reading.cards.map(c=>face(c.id+(c.reversed?':reversed':':upright')));
  const keys=[link, 'v1.career3.judgement~u.strength~u.the-world~u',
    'v1.career3.page-of-pentacles~u.seven-of-cups~u.two-of-wands~u','v1.career3.the-magician~u.ten-of-wands~u.temperance~u'];
  assert.equal(sections.length,4);
  keys.forEach((key,i)=>{
    const reading=decode(key,ids);
    const cards=faces(reading);
    cards.forEach((card,j)=>assert.ok(sections[i].includes(career[card.key][j])));
    assert.ok(save(storage,ids,{...reading,question:'private prompt'}));
    assert.doesNotMatch([...store.values()].join(''),/private prompt/);
    assert.deepEqual(combine(faces(decode(entries(storage,ids)[0].key,ids))),combine(cards));
    assert.deepEqual(combine(faces(decode(encode(reading),ids))),combine(cards));
  });
});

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

test('Eight topics preserve every career cue and vary the reading, exercise and replies',()=>{
  const topics = JSON.parse(readFileSync('content/career-topics.json'));
  const keys=Object.keys(career);
  assert.equal(Object.keys(topics).length,8);
  for (let i=0;i<keys.length;i++){
    const hand=[0,5,11].map(j=>face(keys[(i+j)%keys.length]));
    const variants=Object.keys(topics).map(area=>focusedCareer(hand,context,career,area));
    for(const field of ['action','together','check','opening'])assert.equal(new Set(variants.map(r=>r[field])).size,8);
    for(const r of variants){
      assert.equal(new Set(r.followUps.map(([q])=>q)).size,3);
      assert.doesNotMatch(JSON.stringify(r).replace("An undefined word",""), /undefined|<|you will get hired|you should (resign|quit)/i);
      hand.forEach(({key},j)=>{
        assert.equal(r.notes[j].lead,career[key][j]);
        assert.ok(r.together.includes(context[key][j+1]));
        assert.ok(r.followUps[j][1].includes(context[key][5]));
      });
    }
  }
});

test('Every orientation has its own picture reading and all eight career topics use the actual spread',()=>{
  const illustrations = JSON.parse(readFileSync('content/card-illustrations.json'));
  const images = JSON.parse(readFileSync('content/career-images.json'));
  const areas = Object.keys(JSON.parse(readFileSync('content/career-topics.json')));
  assert.deepEqual(new Set(Object.keys(images)),ids);
  const pictures=new Set();
  const keys=Object.keys(career);
  for(let i=0;i<keys.length;i++){
    const hand=[0,5,11].map(j=>face(keys[(i+j)%keys.length]));
    const openings=new Set();
    for(const area of areas){
      const base=focusedCareer(hand,context,career,area);
      const r=careerDepth(hand,context,career,base,area);
      openings.add(r.depth.headline);
      assert.equal(r.followUps.length,3);
      assert.doesNotMatch(JSON.stringify(r.depth), /undefined|<|you will get hired|guaranteed/i);
      assert.ok(r.depth.offer.length>45);
      assert.ok(words(r.depth.connection.join(' '))>45);
      hand.forEach(({key,name},j)=>{
        assert.ok(r.depth.overview.join(' ').includes(name));
        const n=r.notes[j];
        const [id,orientation]=key.split(':');
        assert.ok(n.picture.includes(images[id][orientation]));
        assert.ok(n.picture.startsWith(illustrations[id]));
        pictures.add(n.picture);
        assert.doesNotMatch(JSON.stringify(n).replace('An undefined word',''),/undefined|<|>/i);
        assert.ok(words(Object.values(n).join(' '))>=115,area+' '+key+' '+j);
      });
    }
    assert.equal(openings.size,8);
  }
  assert.equal(pictures.size,156);
});

test('Interview example connects hidden skill, workload and shared credit without requiring private text',()=>{
  const hand=['the-magician:reversed','ten-of-wands:upright','three-of-cups:upright'].map(face);
  const read=h=>careerDepth(h,context,career,focusedCareer(h,context,career,'interview'),'interview');
  const r=read(hand);
  const story=r.depth.overview.join(' ');
  assert.match(story,/Magician reversed.*Ten of Wands.*Three of Cups/);
  assert.match(story,/deadline/);
  assert.match(r.depth.connection.join(' '),/teammate.*launch/);
  assert.match(r.depth.step,/“we” and “I”/);
  assert.match(r.depth.offer,/two ways.*seven-day/);
  for (const [i,symbol] of ['pentacle','staffs','circle'].entries()){
    assert.ok(r.notes[i].picture.includes(symbol));
    const changed=read(hand.map((card,j)=>i===j?face(card.key.replace(/:.+$/,i===0?':upright':':reversed')):card));
    assert.notEqual(changed.notes[i].picture,r.notes[i].picture);
    assert.notDeepEqual(changed.depth.overview,r.depth.overview);
  }
  const total=words([r.depth.headline,r.depth.tension,story,...r.notes.flatMap(n=>Object.values(n)),...r.depth.connection,r.depth.step,r.check].join(' '));
  assert.ok(total>=760 && total<=1090,total);
});
