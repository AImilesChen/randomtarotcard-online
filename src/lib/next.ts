import type { Deck } from './content';
import type { ThemeReadings } from './model';

type Card = { key: string; name: string };
const label = (card: Card) => card.name + (card.key.endsWith(':reversed') ? ' reversed' : '');
function suit(card: Card) {
  return /-of-(cups|wands|pentacles|swords):/.exec(card.key)?.[1] ?? 'major';
}
const approaches:Record<string,string> = {
  wands:'Use that energy for a short trial you can stop at any point.',
  swords:'Choose one detail you can check before drawing a conclusion.',
  cups:'Give yourself time to notice how the experiment feels.',
  pentacles:'Try something small enough to fit the time and materials you have.',
  major:'Try the idea once before making a lasting commitment.',
};
const signals:Record<string,string> = {
  wands:'what you have the energy to continue',
  swords:'what you can explain more clearly',
  cups:'how you feel about repeating the experience',
  pentacles:'what changes in your everyday routine',
  major:'whether your view of the situation shifts',
};

export function validatePictures(value:unknown,ids:Set<string>) {
  const pictures = value as Record<string,string>;
  if (!pictures || Object.keys(pictures).length!==ids.size*2) throw Error('Missing picture notes');
  for (const id of ids) for (const direction of ['upright','reversed']) {
    const note=pictures[id+':'+direction];
    if (typeof note!=='string' || !note.trim() || /[<>]/.test(note)) throw Error('Invalid picture note');
  }
  return pictures;
}

export function nextReading(cards:Card[], readings:ThemeReadings, sides: Deck['sides'], pictures:Record<string,string>) {
  const [a,b,c]=cards;
  const [first,second,last]=cards.map(suit);
  const intro = first===second && second!=='major'
    ? 'The first two cards share a suit. Start with something already within reach.'
    : approaches[second];
  return {
    together: [
      label(a)+' sets the scene. '+readings[a.key][0],
      label(b)+' suggests a small experiment. '+intro,
      'Afterward, '+label(c)+' invites you to notice '+signals[last]+'.',
    ].join(' '),
    action:readings[b.key][1],
    check:readings[c.key][2],
    notes:cards.map(({key},i)=>({
      lead:sides[key].meaning,
      scene:pictures[key],
      prompt:[sides[key].question, 'How could you adapt this step to the time you have today?', 'When could you look back to see what actually changed?'][i],
    })),
  };
}
