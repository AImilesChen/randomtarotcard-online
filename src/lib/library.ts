export type Direction = 'upright' | 'reversed';
const numerals = '0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');
const ranks = 'zero ace two three four five six seven eight nine ten'.split(' ');
const aliases = new Map(Object.entries({
  coins: 'pentacles', coin: 'pentacles', disks: 'pentacles', discs: 'pentacles',
  rods: 'wands', staves: 'wands', chalices: 'cups', judgment: 'judgement',
  one: 'ace', rev: 'reversed', reverse: 'reversed',
}));

export function parseSearch(input: string) {
  let direction: Direction | undefined;
  let number: number | undefined;
  let invalid = false;
  const terms: string[] = [];
  for (const raw of input.toLowerCase().match(/[a-z]+|\d+/g) || []) {
    const word = aliases.get(raw) ?? raw;
    if (word === 'upright' || word === 'reversed') {
      direction = word;
      continue;
    }
    if (['the', 'of', 'card', 'tarot', 'meaning'].includes(word)) continue;
    const roman = numerals.indexOf(word.toUpperCase());
    if (roman >= 0 || /^\d+$/.test(word)) {
      if (number !== undefined) invalid = true;
      number = roman >= 0 ? roman : Number(word);
    } else {
      terms.push(word);
    }
  }
  if (input.trim() && !/[a-z0-9]/i.test(input)) invalid = true;
  return { direction, terms, number, invalid };
}

export function matchesCard(query: ReturnType<typeof parseSearch>, name: string, major?: number) {
  if (query.invalid) return false;
  const lower = name.toLowerCase();
  if (query.number !== undefined) {
    if (major !== undefined ? major !== query.number : !lower.startsWith(ranks[query.number] + ' of '))
      return false;
  }
  return query.terms.every(term => lower.includes(term));
}
