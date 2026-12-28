import test from 'node:test';
import assert from 'node:assert/strict';
import { browseDeck, pageOffset, selectedCard, swipeAction } from '../src/lib/generator.ts';
import { shuffle } from '../src/lib/model.ts';

const ids = Array.from({ length:78 }, (_,i) => 'card-' + i);
for (const step of [5, 7]) {
  test('Every position can be reached in both directions with ' + step + ' cards per page', () => {
    const seen = [];
    let start = 0;
    for (let page = 0; page < Math.ceil(ids.length / step); page++) {
      seen.push(...ids.slice(start, start + step));
      const next = pageOffset(start, step, ids.length, true);
      assert.equal(pageOffset(next, step, ids.length, false), start);
      start = next;
    }
    assert.equal(start, 0);
    assert.deepEqual(seen, ids);
  });
}
test('Switching reversals cannot change a position or its underlying direction', () => {
  const deck = shuffle(ids, true, n => n-1);
  const before = structuredClone(deck);
  for (const card of deck) {
    assert.equal(selectedCard(card, true).reversed, true);
    assert.deepEqual(selectedCard(card, false), {id:card.id,reversed:false});
    assert.deepEqual(selectedCard(card, true),card);
  }
  assert.deepEqual(deck,before);
  assert.equal(selectedCard({id:'x',reversed:false}, true).reversed,false);
});
test('Swipe navigation distinguishes taps, short drags, vertical scroll and both directions', () => {
  assert.equal(swipeAction(4,-3),'tap');
  assert.equal(swipeAction(27,8),'cancel');
  assert.equal(swipeAction(46,60),'cancel');
  assert.equal(swipeAction(-70,13),'next');
  assert.equal(swipeAction(52,-3),'prev');
});

test('A swipe advances once and its follow-up click cannot turn over a card', () => {
  const picker = new EventTarget();
  const events = new EventTarget();
  const pages = [];
  picker.closest = selector => selector === '.fan';
  browseDeck(picker, events, forward => pages.push(forward));
  function send(target,type,x=0,y=0,detail=1) {
    const event = new Event(type, {cancelable:true});
    Object.assign(event,{pointerId:1, isPrimary:true, button:0, clientX:x, clientY:y, detail});
    return target.dispatchEvent(event);
  }
  for (const [x,y,allowed] of [[-90,2,false],[75,0,false],[29,0,false],[6,80,false],[3,3,true]]) {
    send(picker,'pointerdown');
    send(events,'pointerup',x,y);
    assert.equal(send(picker,'click'),allowed);
  }
  send(picker,'pointerdown');
  send(events,'pointercancel');
  send(events,'pointerup',110,0);
  assert.equal(send(picker,'click',0,0,0),true);
  assert.deepEqual(pages,[true,false]);
});
