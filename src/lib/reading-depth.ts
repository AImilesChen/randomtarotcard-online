import images from '../../content/card-illustrations.json' with {type:'json'};
import symbols from '../../content/reflection-symbols.json' with {type:'json'};

export type Card = {key:string; name:string};
export type BaseReading = {
  together:string; opening?:string; action:string; check?:string;
  notes:{scene:string; prompt:string; lead?:string}[];
  followUps?:string[][];
};

export type Depth = {
  headline:string; tension:string; overview:string[]; connection:string[]; pairTitles?:string[]; pattern?:string; avoid?:string; step:string; offer:string;
};

// Only bundled editorial text and validated card keys enter the HTML renderer.
export function inSentence(card:Card, start = false) {
  const article = / of (Wands|Pentacles|Cups|Swords)$/.test(card.name) ? (start ? 'The ' : 'the ') : '';
  const name = start ? card.name : card.name.replace(/^The /,'the ');
  return article + name + (card.key.endsWith(':reversed') ? ' reversed' : '');
}

export function picture(card:Card) {
  const [id, side] = card.key.split(':');
  const key = id as keyof typeof images;
  return images[key] + ' ' + symbols[key][side === 'reversed' ? 'reversed' : 'upright'];
}
