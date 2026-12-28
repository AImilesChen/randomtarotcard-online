import type { Picked } from './model';

// The last pick's index belongs to the pile immediately before it was removed.
export function undoLastPick(pile: Picked[], chosen: Picked[], positions: number[], batch: number) {
  if (!chosen.length || !positions.length) return;
  const index = positions.pop()!;
  pile.splice(index, 0, chosen.pop()!);
  return { index, offset: Math.floor(index / batch) * batch };
}

export function readTogether(sides: { name: string; keywords: string }[]) {
  const [first, second, third, fourth, fifth, sixth] = sides.map(
    ({name, keywords}) => name + ' (' + keywords.split(',')[0] + ')',
  );
  if (sides.length === 3) return [
    ['Past and present', `As you move from ${first} to ${second}, what feels familiar? What has changed?`],
    ['A possible future', `If ${third} describes a path you might take, what would you try today to see if it fits?`],
  ];
  if (sides.length === 6) return [
    ['Want and fear', `Compare ${second} with ${third}. How might a worry be shaping what you want?`],
    ['Support and obstacle', `What part of ${fourth} could help you work around the difficulty in ${fifth}?`],
    ['Self and direction', `Starting with ${first}, what small step could help you explore the possibility in ${sixth}?`],
  ];
  return [];
}
