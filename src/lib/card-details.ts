// Build-time only. Keep long-form material out of the draw and sharing payloads.
import { cards, deck } from './content';
import { pairs, singleGuides, exercises } from './guides';
import { areas } from './one-card';
import notes from '../../content/card-details.json';
import sample from '../../content/two-of-pentacles.json';

type Card = typeof cards[number];
type Face = 'upright' | 'reversed';
const faces: Face[] = ['upright','reversed'];
const positions = ['past','present','future'];
const ranks = ['Ace','II','III','IV','V','VI','VII','VIII','IX','X','Page','Knight','Queen','King'];
const labels = ['Love and relationships','Work and career','Money and everyday spending'];

export function heading(card: Card) {
  const i = cards.filter(c => c.suit === card.suit).findIndex(c => c.id === card.id);
  const major = card.suit === 'Major Arcana';
  const noun = card.name.replace(/^The /, 'the ');
  const subject = major && card.id !== 'wheel-of-fortune' ? noun : 'the ' + noun;
  return {
    subject,
    group: major ? ['Major Arcana', String(i)] : ['Minor Arcana', card.suit, ranks[i]],
    directory: '/tarot-card-meanings#' + card.suit.toLowerCase().replace(' ','-')
  };
}

export function cardDetail(card: Card) {
  const { id, name } = card;
  if (id === 'two-of-pentacles') return {
    ...sample,
    scene: '',
    points: [[54,41],[72,90],[85,68]],
    alt: 'A juggler holds two coins inside a green loop. Behind him, two ships ride the waves.',
    spreadIntro: '“How can I make space for a project I care about?” See how the reading changes depending on where this card lands.'
  };
  const row = notes[id as keyof typeof notes];
  const pair = pairs.get(id)!;
  const key = (face: Face) => id + ':' + face;
  const side = (face: Face) => deck.sides[key(face)];
  const six = (face: Face, pos: string) => deck.interpretations[key(face) + ':six:' + pos];
  const {subject} = heading(card);
  const entry = (face: Face) => ({
    title: row[face],
    intro: side(face).meaning + ' ' + side(face).question,
    summary: deck.daily[key(face)],
    copy: [face === 'upright' ? row.up : row.down, singleGuides[key(face)].story],
    prompt: side(face).question
  });
  const picture = singleGuides[key('upright')].picture;
  return {
    intro: row.intro, scene: row.scene, points: row.points,
    upright: entry('upright'), reversed: entry('reversed'),
    alt: name + ' with three marked details. ' + [row.detail,row.second.title,row.third.title].join('. ').replace('?.','?') + '.',
    symbols: [{title: row.detail, copy: picture.replace(/^No\. /,'')}, row.second, row.third],
    topics: areas.map((_,i) => {
      const lens = exercises[i];
      return {
        title: labels[i],
        upright: lens[key('upright')].slice(0,2).join(' '),
        reversed: lens[key('reversed')].slice(0,2).join(' '),
        practice: lens[key('upright')][2]
      };
    }),
    yesNo: '',
    spreadIntro: '“What can I learn from the situation I’m in?” Read each position first upright, then reversed.',
    spread: positions.map((pos,i) => ({
      label: sample.spread[i].label,
      copy: deck.interpretations[key('upright') + ':three:' + pos],
      reverse: deck.interpretations[key('reversed') + ':three:' + pos]
    })),
    related: [
      {id: pair.related.id, copy: pair.contrast},
      ...row.compare
    ],
    faq: [
      [row.question, row.answer],
      ['What might ' + subject + ' say about how I see myself?', six('upright','self') + ' ' + six('upright','want')],
      ['What could get in the way?', six('upright','obstacle') + ' ' + six('upright','support')],
      ['What can help if I draw ' + subject + ' reversed?', six('reversed','obstacle') + ' ' + six('reversed','support')],
      ['How might this pattern change over time?', ...faces.map(f => deck.interpretations[key(f) + ':six:outcome'])]
    ]
  };
}
