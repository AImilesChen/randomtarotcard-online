import type { Picked } from './model';

export type Sample = ReportContent & {
  id: string;
  topic: string;
  title: string;
  hook: string;
  question: string;
  context: string;
  cards: string[];
  art: number[];
};
export type ReportContent = {
  insight: string;
  ask: string;
  notes: string[];
  want: string[];
  support: string[];
  pattern: string[];
  paths: string[][];
  scriptsTitle: string;
  scripts: string[][];
  check: string[];
  week: string[];
  closing: string;
};

export const chapters = [
  'Personal insight',
  'Your six cards',
  'Want & fear',
  'Support & obstacle',
  'The pattern',
  'Two ways forward',
  'Words to use',
  'Seven-day plan',
];

export function sampleCards(sample: Sample, ids: Set<string>): Picked[] {
  const sections: [unknown[], number][] = [
    [sample.cards, 6],
    [sample.notes, 6],
    [sample.art, 3],
    [sample.want, 3],
    [sample.support, 3],
    [sample.pattern, 5],
    [sample.paths, 2],
    [sample.scripts, 2],
    [sample.check, 3],
    [sample.week, 7],
  ];
  for (const row of sample.paths) sections.push([row, 4]);
  for (const row of sample.scripts) sections.push([row, 2]);
  if (sections.some(([a, n]) => a.length !== n || a.some((t) => typeof t === 'string' && !t.trim())))
    throw Error('Incomplete report ' + sample.id);
  if (sample.art.some((i) => !Number.isInteger(i) || i < 0 || i > 5)) throw Error('Unknown artwork');
  const chosen = sample.cards.map((code) => {
    const [id, side] = code.split('~');
    if (!ids.has(id) || (code !== id && code !== id + '~r')) throw Error('Bad report card ' + code);
    return { id, reversed: side === 'r' };
  });
  if (new Set(chosen.map((c) => c.id)).size !== 6) throw Error('Duplicate card');
  return chosen;
}
