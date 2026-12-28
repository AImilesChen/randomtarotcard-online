// A reflection question for each position, selected by theme.
const prompts = {
  open: ['What would you enjoy discovering even if you never went on a second date?', 'When did curiosity last give you a different view of someone you already knew?', 'Which small experiment could you try without a promise to do anything more?'],
  pace: ['How much time would you like between an invitation and a firm answer?', 'When did the speed of a decision last change how you felt about it?', 'What could you leave open until you have had a chance to think?'],
  voice: ['Which part of your experience would you most like someone to hear in full?', 'At what point in a conversation do you start choosing your words more carefully?', 'What would the first sentence sound like if you used your everyday voice?'],
  trust: ['Which small sign of reliability helps you feel comfortable opening up to someone?', 'Which part of this experience have you seen more than once for yourself?', 'What would help you feel comfortable enough to take just this first step?'],
  clarity: ['What is the one detail that would make the biggest difference to your understanding?', 'Where does your account of the last exchange move from observation into guesswork?', 'Which part of your impression could you check with a single straightforward question?'],
  care: ['What kind of attention would help you feel looked after at the end of today?', 'Who usually notices first when one of you has had a difficult day?', 'What would a kind version of this step look like on a tiring day?'],
  balance: ['What would a fair share of the effort look like during an ordinary week?', 'When did you last talk about how much effort each person could comfortably give?', 'How could you leave room for both people to suggest a different arrangement?'],
  values: ['Which part of your ideal relationship would still matter if nobody else saw it?', 'Whose example comes to mind when you think about how a relationship should work?', 'What would you choose if you could set aside everyone else’s expectations for today?'],
  space: ['What becomes easier to hear in yourself when you have an hour to spare?', 'How do you tell the difference between a refreshing pause and avoiding a conversation?', 'What could you set aside for an hour to give yourself some breathing room?'],
  repair: ['What would you want acknowledged before you felt ready to revisit a difficult moment?', 'What usually happens in the minute just before the conversation changes direction?', 'Which part of this experience could you name without assigning anyone a motive?'],
  limits: ['Which choice would you like to keep in your own hands as you get closer?', 'When is it easiest to lose track of what you originally felt comfortable offering?', 'What would a comfortable stopping point look like if you tried this today?'],
  change: ['What would you like to carry forward from an earlier chapter of your life?', 'Which part of an old routine still suits the way you live today?', 'What would make a small change feel possible without deciding everything at once?'],
  hope: ['Which recent experience makes a small possibility feel worth considering on your own terms?', 'How does your past experience shape what you allow yourself to look forward to?', 'What small sign of ease could you look for the next time you try?'],
  joy: ['When did you last feel completely at ease enjoying a moment with someone?', 'Which little detail made a recent shared moment feel worth coming back to?', 'How could you make this enjoyable even if you only had ten minutes?'],
} as const;

type Topic = keyof typeof prompts;
type Context = [topic: Topic, need: string, pattern: string, step: string, scene: string, action: string];
type Contexts = Record<string, Context>;

export function validateLove(value: unknown, ids: Set<string>): Contexts {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== ids.size * 2) throw Error('Missing love context');
  for (const id of ids) for (const orientation of ['upright', 'reversed']) {
    const row = (value as Contexts)[id + ':' + orientation];
    if (!Array.isArray(row) || row.length !== 6 || !Object.hasOwn(prompts, row[0]) ||
        row.some(s => typeof s !== 'string' || !s.trim() || /[<>]/.test(s)))
      throw Error('Invalid love context');
  }
  return value as Contexts;
}

// When the cards speak to different themes, return to the need in position one.
const connections: Record<Topic, string> = {
  open: 'When that happens, is there still room to be curious about what you might discover together?',
  pace: 'Does that leave you enough time to decide what feels right before you commit to a plan?',
  voice: 'At that point in the conversation, how easy is it to say what you really mean?',
  trust: 'Think of a recent example. What did you learn about which actions you can count on?',
  clarity: 'Did the last exchange leave you with a clearer picture or with another gap to fill in?',
  care: 'When you think back to the last time, whose needs got the most attention in that moment?',
  balance: 'What part of the effort falls to you then, and what would you like to share?',
  values: 'How closely does that fit the kind of relationship you would choose on your own terms?',
  space: 'When that happens, how much quiet time do you have to notice your own response?',
  repair: 'Would you feel able to bring up what hurt if the same situation came up again?',
  limits: 'What happens to your ability to say yes or no freely when this comes up?',
  change: 'How well does that habit fit the way you want your life to look now?',
  hope: 'Does that make a fresh start feel a little more possible, or would you prefer more time?',
  joy: 'Think about the last time this happened. How easy was it to enjoy the moment together?',
};

function bridge(a: Topic, b: Topic, c: Topic) {
  const pause = ['space', 'pace', 'limits'];
  const approach = ['open', 'joy', 'care', 'voice'];
  if (pause.includes(a) && approach.includes(c))
    return 'How could you make room for connection while keeping the time or distance that feels right to you?';
  if (approach.includes(a) && pause.includes(c))
    return 'Would a little breathing room make it easier to tell what kind of closeness you actually want?';
  if (a === b || b === c)
    return 'Think of the last time this came up. Which part would you keep and which part would you change?';
  if (b === 'clarity' || b === 'trust')
    return 'How much of that impression comes from something you observed, and how much still needs checking?';
  if (b === 'repair' || b === 'voice')
    return 'In your last conversation, did that bring you any closer to saying what you needed?';
  return connections[a];
}

export function loveReading(cards: {key: string, name: string}[], context: Contexts) {
  const rows = cards.map(c => context[c.key]);
  const [a, b, c] = rows;
  const [first, second, third] = cards.map(card =>
    (/ of (Wands|Pentacles|Cups|Swords)$/.test(card.name) ? 'The ' : '') + card.name +
    (card.key.endsWith(':reversed') ? ' reversed' : ''));
  const together = [
    first + ' suggests you may need ' + a[1] + '.',
    second + ' invites you to consider a possible pattern in your relationships, such as ' + b[2] + '.',
    bridge(a[0], b[0], c[0]),
    'With ' + third.replace(/^The (.+ of .+)$/, 'the $1') + ' in the last position, you could try ' + c[3] + '.',
  ].join(' ');
  return {
    together,
    action: c[5],
    notes: rows.map(([topic,,,, scene], i) => ({
      scene, prompt: prompts[topic][i],
    })),
  };
}
