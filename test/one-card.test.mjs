import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {areas,validateGuides} from '../src/lib/one-card.ts';

const read = file => JSON.parse(readFileSync(file));
const ids = new Set(read('content/cards.json').map(card => card.id));
const entries = read('content/one-card.json');
test('All 78 card pairs have original observations, two stories and six distinct topical additions', () => {
  assert.deepEqual(new Set(Object.keys(entries)),ids);
  const seen = new Set();
  for (const id of ids) {
    const row = entries[id];
    for (const item of [row.contrast,row.observation, ...['upright','reversed'].flatMap(face =>
      ['story', ...areas].map(field => row[face][field]))]) {
      assert.ok(item.trim().length > 20 && !seen.has(item), id + ' ' + item);
      assert.doesNotMatch(item,/[<>]|\b(guaranteed|you must|you will|destined|buy now|your soulmate)\b/i);
      seen.add(item);
    }
  }
  assert.equal(seen.size,780);
});

test('The guide loader rejects empty, malformed and unsafe fields and incomplete orientation pairs', () => {
  const area = {reading:'reading',practice:'practice'};
  const entry = {story:'story',picture:'picture',pictureQuestion:'what?',love:area,career:area,money:area};
  const valid = {'x:upright':entry,'x:reversed':entry};
  const one = new Set(['x']);
  assert.equal(validateGuides(valid,one),valid);
  for (const side of [null, {}, {...entry, story:''}, {...entry, picture:'<img>'},
    {...entry, career:{reading:'test',practice:'  '}}, {...entry, love:{reading:'<script>',practice:'abc'}}])
    assert.throws(()=>validateGuides({...valid,'x:upright':side},one));
  assert.throws(()=>validateGuides({'x:upright':entry},one));
});
