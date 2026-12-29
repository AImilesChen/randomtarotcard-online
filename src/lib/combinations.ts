import type { Picked } from './model';

export interface PairData {
  faces: Record<string, string[]>;
  bridges: Record<string, string[]>;
  featured: { ids: string[]; states: string[][] }[];
}
export type Slots = (Picked | null)[];
export const faceKey = (card: Picked) => card.id + (card.reversed ? ':reversed' : ':upright');
const key = (a: string, b: string) => [a, b].sort().join('|');
const code = (card: Picked) => card.id + (card.reversed ? '~r' : '~u');
export function fragment(cards: Slots) {
  const chosen = cards.filter((c): c is Picked => !!c);
  if (chosen.length === 2 && chosen[0].id !== chosen[1].id) return '#pair=v1.' + chosen.map(code).join('.');
  return chosen.length === 1 ? '#card=' + code(chosen[0]) : '';
}

export function decodePair(hash: string, ids: Set<string>): Slots | null {
  const pair = hash.startsWith('#pair=v1.');
  if (!pair && !hash.startsWith('#card=')) return null;
  const parts = hash.slice(pair ? 9 : 6).split('.');
  if (parts.length !== (pair ? 2 : 1)) return null;
  const cards: Slots = [];
  for (const part of parts) {
    const [id, side, ...extra] = part.split('~');
    if (extra.length || !ids.has(id) || (side !== 'u' && side !== 'r') || cards[0]?.id === id) return null;
    cards.push({ id, reversed: side === 'r' });
  }
  if (!pair) cards.push(null);
  return cards;
}

function row(values: string[], size = 3) {
  if (
    !Array.isArray(values) ||
    values.length !== size ||
    values.some((v) => typeof v !== 'string' || !v.trim())
  )
    throw Error('Incomplete combination entry');
}
export function validatePairs(data: PairData, ids: Set<string>) {
  const { faces, bridges, featured } = data;
  const topics = new Set<string>();
  if (
    ids.size !== 78 ||
    Object.keys(faces).length !== 156 ||
    Object.keys(bridges).length !== 55 ||
    featured.length !== 24
  )
    throw Error('Wrong combination counts');
  for (const id of ids)
    for (const reversed of [false, true]) {
      const face = faces[faceKey({ id, reversed })];
      row(face, 2);
      topics.add(face[0]);
    }
  if (topics.size !== 10) throw Error('Missing topic');
  for (const a of topics) for (const b of topics) row(bridges[key(a, b)]);
  const seen = new Set<string>();
  for (const entry of featured) {
    row(entry.ids, 2);
    const [a, b] = entry.ids;
    if (!ids.has(a) || !ids.has(b) || a === b || seen.has(key(a, b)) || entry.states.length !== 4)
      throw Error('Invalid featured pair');
    seen.add(key(a, b));
    entry.states.forEach((state) => row(state));
    if (new Set(entry.states.map((v) => v[1])).size !== 4) throw Error('Repeated interpretation');
  }
  return data;
}

export function combine(first: Picked, second: Picked, data: PairData, names: Map<string, string>) {
  if (
    first.id === second.id ||
    [first, second].some((c) => !names.has(c.id) || typeof c.reversed !== 'boolean')
  )
    throw Error('Choose two distinct cards');
  const [a, b] = first.id < second.id ? [first, second] : [second, first];
  const item = data.featured.find(({ ids }) => key(ids[0], ids[1]) === key(a.id, b.id));
  if (item) {
    // The four texts follow the editorial order, independent of the two display slots.
    const [x, y] = a.id === item.ids[0] ? [a, b] : [b, a];
    const [title, body, question] = item.states[Number(x.reversed) * 2 + Number(y.reversed)];
    return { featured: true, title, body, question };
  }
  const [topicA, actA] = data.faces[faceKey(a)];
  const [topicB, actB] = data.faces[faceKey(b)];
  const [title, scene, question] = data.bridges[key(topicA, topicB)];
  const label = (card: Picked) => names.get(card.id) + (card.reversed ? ' reversed' : '');
  const lead =
    topicA === topicB
      ? 'With ' +
        label(a) +
        ', the task is to ' +
        actA +
        '. With ' +
        label(b) +
        ', the emphasis shifts to how you might ' +
        actB +
        '.'
      : 'How could you ' + actA + ' (' + label(a) + ') and still ' + actB + ' (' + label(b) + ')?';
  const body = lead + ' ' + scene;
  return { featured: false, title, body, question };
}
