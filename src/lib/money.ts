import topics from '../../content/money-topics.json' with {type:'json'};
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

// Card-specific imagery comes from the validated 156 orientations. Keep examples,
// actions and follow-ups within the selected situation, even for a mixed spread.
type Area = keyof typeof topics;
type Trio = [string,string,string];
type Scene = { start: string; bridge: string; examples: Trio; exercise: string; check:string; questions:Trio; replies:Trio };
const scenes: Record<Area,Scene> = {
  impulse:{
    start:'Picture the instant an interesting item became something you wanted right away.',
    bridge:'Imagine the same item waiting on a quiet shelf tomorrow. What remains appealing?',
    examples:['A timer can make a color you barely noticed feel like your last chance to get it.','Wanting to finish a decision can feel very similar to wanting the item.','Cover the countdown in your mind. Bring back the first detail you liked.'],
    exercise:'Describe the item in one sentence without mentioning a deadline, discount or how many are left.',
    check:'Which words describe the item itself, and which describe the relief of deciding?',
    questions:['What set off the urge?','What do I hope to feel?','How could I pause?'],
    replies:['Replay the ten seconds before you reached for the button. Was your attention on an object, a message or a clock?','Complete “Once I have decided, I can finally…” and listen for the need at the end.','Look away and sketch the item from memory. See which details come back before the offer does.']
  },
  mood:{
    start:'Return to a moment when a small treat felt especially inviting. What had the day asked of you?',
    bridge:'The comfort might begin as early as imagining a quiet moment to yourself.',
    examples:['An unusually long afternoon may make even a familiar café feel like a refuge.','The taste of a pastry and the pleasure of sitting down can both matter.','Picture the same pause with your favorite song playing at home.'],
    exercise:'Name the feeling before, during and after the treat. Give each its own word.',
    check:'When did your mood begin to shift, and what was happening then?',
    questions:['What was I feeling?','Where did the comfort come from?','What else could feel good?'],
    replies:['Think of the message you might have sent a close friend just before that moment. What would the first line say?','Recall the light, sound and company. Which one would you miss if it changed?','Recreate one detail with something nearby, like a sunny seat or a familiar mug. Notice how it feels.']
  },
  saving:{
    start:'Picture a day when your goal felt close enough to imagine in detail.',
    bridge:'A distant plan can fade when a more immediate wish takes up the same space.',
    examples:['A photo of a train station may bring a trip to life more vividly than a date on a calendar.','A busy week can make an important plan feel strangely abstract.','A small sketch in a notebook can bring the reason for a goal back into focus.'],
    exercise:'Describe one ordinary hour you hope the goal will make possible. Give it a short title.',
    check:'What part of that hour still feels meaningful on a busy day?',
    questions:['Why does this goal matter?','When do I lose sight of it?','What could remind me?'],
    replies:['Imagine telling someone about the first morning after reaching the goal. Listen for the freedom, connection or experience you describe.','Compare a day when the idea felt vivid with a day when you forgot about it. What else needed your attention?','Pair the title of your imagined hour with a routine you already have. Notice what comes to mind the next time.']
  },
  friends:{
    start:'Think of the moment a friendly invitation began to feel like a commitment.',
    bridge:'Try separating the pleasure of seeing the group from the details of this particular plan.',
    examples:['A quick round of enthusiastic replies can make it hard to hear your own preference.','You might be excited to see everyone and wish the evening were shorter.','A simple question about joining for part of the evening can make a preference visible.'],
    exercise:'Draft a reply that names one part of the invitation you like and one detail you would change.',
    check:'Could a friend tell what you want without having to guess?',
    questions:['Whose expectations do I hear?','Where is my boundary?','What could I say?'],
    replies:['Recall the exact words in the invitation. Which part of the expectation did you supply yourself?','Imagine nobody else had replied yet. What would feel easy to agree to?','Try “I’d love to catch up. Could I join you for the walk afterwards?” Change the details to fit your gathering.']
  },
  subscriptions:{
    start:'Think of the last time you opened the service. What did you actually do first?',
    bridge:'A feature you might explore someday can feel as vivid as one you used yesterday.',
    examples:['You may open the same short lesson every morning even with a whole library available.','A collection can feel reassuring simply because you have room to change interests.','Compare a quiet weekend in your imagination with the week you just had.'],
    exercise:'Make two lists, “I already use this” and “I’d like to try this.” Put a familiar feature on the first and an imagined activity on the second.',
    check:'Which feature fits into an ordinary week without changing your routine?',
    questions:['What do I return to?','Why do the extras appeal?','How can I check my impression?'],
    replies:['Reconstruct the last session from opening the app to putting it away. Which feature did you spend time with?','Describe the person you imagine using every feature. How does their day differ from yours?','Without opening the service, name a moment when you used a feature and remember what you did immediately afterward.']
  },
  everyday:{
    start:'Recall a choice so familiar that you can make it on a busy day almost without thinking.',
    bridge:'A routine can save a task, a decision or a few minutes of uncertainty.',
    examples:['A late train might send you straight to a familiar takeout menu.','Knowing exactly what to expect can matter more than the time a shortcut saves.','Replay the same evening with a little more energy and see what changes.'],
    exercise:'Map three moments in order. What happened just before the routine, what got easier and what happened next?',
    check:'Which part of the routine would you still enjoy on a slower day?',
    questions:['What starts the routine?','What gets easier?','What could I change?'],
    replies:['Trace the chain back one step. Look for a place, a time or a familiar notification.','Name the least enjoyable task the routine takes off your mind. What do you get to do instead?','Imagine rearranging one part of the day while keeping the rest familiar. Where would you like a little breathing room?']
  },
  gifts:{
    start:'Recall the moment you thought of doing something generous, before anyone knew about it.',
    bridge:'What you want someone to feel may be quite different from what you think you have to provide.',
    examples:['A detail from a conversation might suggest a gift that says “I remembered.”','Being the person who organized the last birthday can quietly become a standing role.','You might enjoy choosing the card while someone else gathers the messages.'],
    exercise:'Write the sentence you hope the gift will communicate. Think of a gesture that would carry the same message.',
    check:'Which part would you still enjoy if nobody knew who arranged it?',
    questions:['What do I want to express?','What feels expected?','How could I share the effort?'],
    replies:['Think of one detail you remember about the recipient. What does it say about the connection you value?','Recall who first suggested the arrangement. Did anyone ask for the part you now feel responsible for?','Try “I’d love to collect everyone’s stories. Who would like to coordinate the rest?” Adapt it to the occasion.']
  },
  purchase:{
    start:'Picture an ordinary day with the item, long after the excitement of unpacking it.',
    bridge:'A feature that looks impressive in a demonstration might matter most in one very specific moment.',
    examples:['A camera might catch your attention because of a photo taken in dim light.','You may love the extra controls and also enjoy carrying very little on a walk.','Walk through your last outing and picture the exact moment a different tool would have helped.'],
    exercise:'Describe a familiar task twice, once as you do it now and once with the imagined upgrade. Underline the first difference.',
    check:'Which difference comes from experience, and which still needs a real example?',
    questions:['What first drew me in?','What else do I value?','How could I picture daily use?'],
    replies:['Recall the first image or description that caught your eye. What were you imagining yourself doing?','Name one thing your current setup makes easy. Would that still be true in the scene you pictured?','Mime the task from start to finish, including setup and putting everything away. What small detail surprises you?']
  }
};

// Pick the closing prompt from the last card's lens so repeated readings
// on the same topic can suggest different observations.
const checkByLens: Record<Area,Record<Angle,string>> = {
  impulse:{
    security:'What kind of certainty did the offer seem to promise?',
    options:'How does the offer feel when you imagine it being available next week?',
    time:'When did the clock start to matter more than the item?',
    use:'What is the first ordinary task you pictured doing with it?',
    people:'Whose reaction were you picturing when it caught your attention?',
    feeling:'How did your mood change when you took away the deadline?'
  },
  mood:{
    security:'Which familiar detail made the moment feel safe?',
    options:'What other kind of break sounded inviting that day?',
    time:'Was it the anticipation, the pause itself or the memory you enjoyed most?',
    use:'What did you actually do in the most comforting minute?',
    people:'Did you want company or a few minutes when nobody needed anything?',
    feeling:'Which feeling was the most difficult to put into words?'
  },
  saving:{
    security:'What would feel steadier in the day you imagined?',
    options:'Which part of the goal would still matter if your plans changed?',
    time:'When in your week is it easiest to remember that scene?',
    use:'What would you be doing in that hour that you rarely do now?',
    people:'Who, if anyone, would you want to share that moment with?',
    feeling:'Which feeling makes this goal feel like your own?'
  },
  friends:{
    security:'Which detail would you like to know before replying?',
    options:'Is there another way of joining in that you would enjoy?',
    time:'What would you say if you could reply after a quiet evening?',
    use:'What part of the gathering do you most want to be there for?',
    people:'Which expectation did someone voice and which did you imagine?',
    feeling:'Which words in your draft make you feel most at ease?'
  },
  subscriptions:{
    security:'Which feature do you like knowing is there, even on days you never open it?',
    options:'What possibility would you miss, even if you rarely use it?',
    time:'When in your week do you actually find time for the extras?',
    use:'Which feature can you remember using without checking the app?',
    people:'Which feature did you discover for yourself and which came recommended?',
    feeling:'How does the pleasure of exploring compare with using one favorite feature?'
  },
  everyday:{
    security:'What uncertainty does the familiar routine remove?',
    options:'Where in that sequence did you still feel free to choose?',
    time:'How did you use the minutes you gained?',
    use:'Which task became easier to finish?',
    people:'Who else benefits from the routine or helps make it possible?',
    feeling:'At what point did the day feel a little lighter?'
  },
  gifts:{
    security:'Which tradition would you enjoy keeping exactly as it is?',
    options:'What other gesture could express that same thought?',
    time:'How much of the gesture is the time you spend together?',
    use:'Which detail would the recipient recognize as meant especially for them?',
    people:'What would you offer if the recipient were the only person who knew?',
    feeling:'What emotion do you hope the other person remembers?'
  },
  purchase:{
    security:'Which part of your familiar setup feels dependable?',
    options:'Which possibilities do you enjoy imagining more than doing?',
    time:'When in an ordinary week would you notice the difference?',
    use:'Which movement or task would actually change?',
    people:'What would still appeal if nobody else saw the upgrade?',
    feeling:'What appeal remains when you picture the item a year from now?'
  }
};

export function focusedMoney(cards: Card[], context: Context, area: Area, promptIndex?: number) {
  const scene = scenes[area], topic = topics[area];
  const rows = cards.map(c => context[c.key]);
  const [a,b,c] = rows, names = cards.map(title);
  const emphasis = promptIndex !== undefined && [0,1,2].includes(promptIndex) ? promptIndex : undefined;
  const cues = ['Think of ' + a[3], 'Consider the balance between ' + b[4], 'Look for ' + c[8]];
  const together = [
    names[0] + ' draws attention to ' + a[3] + '.',
    names[1] + ' brings two priorities into view: ' + b[4] + '.',
    scene.bridge,
    names[2] + ' invites you to notice ' + c[8] + '.'
  ].join(' ');
  return {
    opening: emphasis === undefined ? scene.start : scene.examples[emphasis],
    together, action: scene.exercise, check: checkByLens[area][c[2]],
    notes: rows.map((row,i) => ({
      lead: row[6], scene: emphasis === i ? scene.start : scene.examples[i], prompt: i === 2 ? scene.check : topic.picks[i]
    })),
    followUps: scene.questions.map((q,i) => [q, names[i] + ' · ' + topic.slots[i] + '. ' + cues[i] + '. ' + scene.replies[i]]),
  };
}
