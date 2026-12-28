import { readFileSync } from 'node:fs';
import writing from '../../content/one-card.json';
import { cards, source, blocks } from './content';
import { areas, validateGuides } from './one-card';
import type { SingleGuide } from './one-card';

// Reuse the existing topic exercises as optional practice, separate from the single-card interpretation.
export const exercises: Record<string, [string,string,string]>[] = areas.map(area =>
  JSON.parse(readFileSync('public/' + area + '-readings.json','utf8'))
);
const guides: Record<string, SingleGuide> = {};
export const pairs = new Map<string, {contrast:string; related: typeof cards[number]}>();
for (const card of cards) {
  const copy = blocks(source({file:'en/cards/' + card.id + '.md'}));
  const row = writing[card.id as keyof typeof writing];
  const related = cards.find(other => copy[23].includes('(' + other.href + ')'));
  if (!row?.contrast || !related || !copy[11].startsWith('### ')) throw Error('Missing card comparison ' + card.id);
  pairs.set(card.id, {contrast: row.contrast, related});
  for (const [index, face] of (['upright','reversed'] as const).entries()) {
    const key = card.id + ':' + face;
    const entry = row[face];
    const [love, career, money] = areas.map((area, i) => {
      const original = copy[14 + 3*i + index];
      const [label, lead] = original.split('\n');
      if (label.trim().toLowerCase() !== '**' + face + '**' || !lead) throw Error('Unexpected topic ' + key);
      return {reading: lead.trim() + ' ' + entry[area], practice: exercises[i][key][2]};
    });
    guides[key] = {
      story: entry.story, pictureQuestion: copy[11].slice(4), picture: copy[12] + " " + row.observation, love, career, money
    };
  }
}
export const singleGuides = validateGuides(guides, new Set(cards.map(c => c.id)));
