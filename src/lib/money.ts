import type { ThemeReadings } from './model';

// The three positions of a single card can describe different situations.
const angles = {
  security: [
    'Remember the part of the choice that made the outcome feel more predictable.',
    'Which detail felt dependable even before you knew how things would turn out?',
    'How much of the appeal would remain if the day went exactly as expected?',
    'Picture a day when everything goes to plan, then one with a small surprise.',
    'Which part of the choice would feel reassuring in either version of the day?',
  ],
  options: [
    'Picture the moment one possibility began to stand out from the others.',
    'What did you notice first, before you started comparing the possibilities?',
    'What becomes easier to see when you leave one possibility out of the picture?',
    'Describe two versions of that choice using a different priority for each one.',
    'What can you see from this second angle that you missed at first?',
  ],
  time: [
    'Go back to the pace of the day when this choice came up.',
    'Would the same detail have caught your eye on a slower day?',
    'Where did the timing of the choice make the biggest difference to you?',
    'Replay the moment with ten extra minutes and no one waiting for an answer.',
    'Which detail attracts more of your attention when you take the hurry away?',
  ],
  use: [
    'Think about where this would fit between the things you already do.',
    'What part of an ordinary day did you picture most clearly?',
    'Which part of the experience would you notice after the first few times?',
    'Walk through the familiar task in your head, from the beginning to the end.',
    'At what point does this choice make a difference you can actually describe?',
  ],
  people: [
    'Keep your own experience of the exchange in view as you read.',
    'Which part of that moment would you most want someone else to understand?',
    'Where would you want to leave room for someone to express a different preference?',
    'Recall your first response and imagine putting it into words for a friend.',
    'Which part sounds like your own preference and which like an expectation?',
  ],
  feeling: [
    'Start with the feeling you remember most clearly from the original moment.',
    'What did you hope the experience would feel like at the time?',
    'How did the mood of the moment affect which side felt more important?',
    'Find a word for the feeling before the choice and one for the feeling afterward.',
    'Where did the feeling change, even if the practical details stayed the same?',
  ],
} as const;
type Angle = keyof typeof angles;
type Row = [Angle, Angle, Angle, string, string, string, string, string, string];
type Context = Record<string, Row>;
type Card = { key: string; name: string };

export function validateMoney(value: unknown, ids: Set<string>): Context {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== ids.size * 2)
    throw Error('Incomplete money context');
  const context = value as Context;
  for (const id of ids) for (const side of ['upright', 'reversed']) {
    const row = context[id + ':' + side];
    if (!Array.isArray(row) || row.length !== 9 ||
        row.some((s,i) => typeof s !== 'string' || !s.trim() || /[<>]/.test(s) ||
          (i < 3 && !Object.hasOwn(angles, s)))) throw Error('Invalid money context');
  }
  return context;
}

function title(card: Card) {
  const article = / of (Wands|Pentacles|Cups|Swords)$/.test(card.name) ? 'The ' : '';
  return article + card.name + (card.key.endsWith(':reversed') ? ' reversed' : '');
}

const finishingLines = {
  security: 'Name the part that you hope will stay the same.',
  options: 'Name one alternative way to describe what appealed to you.',
  feeling: 'Give the feeling a name without judging it.',
  use: 'Pick one detail that would be visible to a person watching.',
  people: 'Put your own preference into a sentence someone else could understand.',
  time: 'Mark the instant when you first felt ready to decide.',
};
// These exercises can transfer between topics without importing a new situation.
const portable = new Set([
  'temperance:upright', 'the-high-priestess:upright', 'the-lovers:upright', 'the-hermit:upright',
  'the-hanged-man:reversed', 'judgement:upright', 'the-star:upright',
  'two-of-wands:upright', 'ace-of-wands:upright', 'five-of-wands:reversed',
  'page-of-cups:upright', 'page-of-cups:reversed', 'knight-of-cups:reversed',
  'two-of-swords:reversed', 'nine-of-swords:upright', 'ace-of-pentacles:upright',
]);
export function moneyReading(cards: Card[], context: Context, theme: ThemeReadings) {
  const [a,b,c] = cards.map(card => context[card.key]);
  const [first,second,third] = cards.map(title);
  const cue = a[0], trade = b[1], trial = c[2];
  const same = cue === trade;
  const direct = trial === cue || portable.has(cards[2].key);
  const bridge = same ? 'Both can matter in the very same moment. Which one was easier to name at the time?'
    : trial === trade ? 'In the moment you remember, did one of those needs leave less room for the other?'
    : angles[cue][0] + ' Which of those priorities mattered more to you then?';
  const together = [
    first + ' draws attention to ' + a[3] + '.',
    second + ' asks you to weigh ' + b[4] + '.',
    bridge,
    third + ' offers a way to explore the same choice. Pay attention to ' + c[8] + '.',
  ].join(' ');
  const action = direct
    ? 'Think back to that moment. ' + c[5] + ' You can do this in your head or on a scrap of paper.'
    : angles[cue][3] + ' ' + finishingLines[trial] + ' Keep the example as close to your day as possible.';
  const check = direct ? c[7] : angles[trial][4];
  const detail = direct ? 'Try the idea above with just one moment from your day. This example shows what to look for.'
    : 'Here is an example of the card’s theme in a different setting. Keep only the parts that fit your experience.';
  const habit = theme[cards[0].key][0];
  const comparison = theme[cards[1].key][1];
  return {
    together, action, check,
    notes: [
      { lead: habit, scene: a[6], prompt: habit.includes('?') ? 'One moment is enough to explore, even if you have never noticed it before.' : angles[cue][1] },
      { lead: same ? comparison : 'For example, ' + comparison[0].toLowerCase() + comparison.slice(1),
        scene: b[6], prompt: same ? 'Which side of this trade-off would be easier for someone else to see?' : angles[trade][2] },
      { lead: detail,
        scene: c[6], prompt: trial === cue && trial !== trade ? angles[trial][2] : trial !== cue ? angles[trial][1] : 'What part of the example fits your experience, and what would you change?' },
    ],
  };
}
