// Only the published free deck and interpretation files can enter this cache.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deck } from './content';
import { GET as nextContext } from '../pages/next-context.json';
import { GET as single } from '../pages/single-readings.json';
import { GET as timeline } from '../pages/three-context.json';
import { GET as combinations } from '../pages/combinations.json';

export const readingFiles = new Map<string,string>([
  ['next-context.json', await nextContext().text()],
  ['next-readings.json', readFileSync('public/next-readings.json','utf8')],
  ['deck.json', JSON.stringify(deck)],
  // One-card views never render spread positions. Keep this prefetch small.
  ['quick.json', JSON.stringify({ ...deck, positions: [], interpretations: {} })],
  ['single-readings.json', await single().text()],
  ['three-context.json', await timeline().text()],
  ['combinations.json', await combinations().text()],
]);
for (const topic of ['love', 'career', 'money']) {
  for (const type of ['context', 'readings']) {
    const file = topic + '-' + type + '.json';
    readingFiles.set(file, readFileSync('public/' + file, 'utf8'));
  }
}
const hash = createHash('sha256');
for (const [file, content] of readingFiles) hash.update(file).update(content);
export const dataVersion = hash.digest('hex').slice(0,16);
