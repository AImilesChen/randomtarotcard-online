import type { Situation, LoveTopic } from './love-focus';
import type { validateLove } from './love';

type Context = ReturnType<typeof validateLove>;
type Theme = Context[string][0];
// The pattern supplies a question. The next step supplies an independent exercise.
// Neither depends on the words entered in the private question box.
export const angles = {
  single: {
    open: ['Where did you last feel curious enough to stay a little longer?', 'Choose one event you would enjoy even if you never exchanged numbers.'],
    pace: ['When does looking for a date start to feel like another job?', 'Give yourself a short window for dating apps and leave the evening free.'],
    voice: ['Which part of yourself tends to go missing in a first introduction?', 'Write a profile line about something you actually did last Sunday.'],
    trust: ['Which small gestures make it easier for you to relax with someone new?', 'List two signs of reliability you could notice over several meetings.'],
    clarity: ['What do you miss most about a relationship on an ordinary weekday?', 'Finish this sentence twice. “I’d love to have someone to share ___ with.”'],
    care: ['Where in your life do you already feel looked after?', 'Ask a friend for one small thing you usually wait for a partner to offer.'],
    balance: ['How much space do you have for meeting people in a week you enjoy?', 'Choose one evening you could offer a date and one you want to keep.'],
    values: ['Which parts of your life would you hope a new partner could understand?', 'Write down a value and one everyday action that would show it on a date.'],
    space: ['When do you enjoy your own company most?', 'Keep one favorite solo plan on the calendar while you explore dating.'],
    repair: ['What expectation from a past disappointment follows you into new introductions?', 'Write a kinder ending to the story you tell yourself about a date that went poorly.'],
    limits: ['When do you feel tempted to say yes just to keep a possibility open?', 'Practice a simple decline. “Thanks for asking. I’m going to pass this time.”'],
    change: ['Where has your idea of a good match shifted in the last year?', 'Cross out one old dating rule that no longer fits the life you want.'],
    hope: ['What would make meeting someone feel possible again, even briefly?', 'Pick one low-pressure way to meet new people this week, with permission to leave early.'],
    joy: ['What activity makes conversation come easily to you?', 'Look up a small gathering built around an interest you already love.'],
  },
  dating: {
    open: ['Which detail about this person would you like to understand better?', 'Follow up on one story they started last time and give them room to finish it.'],
    pace: ['How do you feel about another date once the pressure to reply quickly fades?', 'Suggest a short walk or coffee with a clear end time. Notice whether you want more time afterward.'],
    voice: ['How often have you said “either is fine” when you had a preference?', 'Name a preference in your next plan. “I’d enjoy somewhere quiet enough to talk.”'],
    trust: ['When a plan changes, who takes the trouble to suggest another time?', 'Recall one promise, however small, and whether the next action matched it.'],
    clarity: ['Which part of their last message did you fill in for yourself?', 'Replace a guess with a small question. “Would you like to meet again this week?”'],
    care: ['When you share something small about your day, what happens next?', 'Ask how something they mentioned went. After you listen, share a detail of your own. Notice whether curiosity goes both ways.'],
    balance: ['Who has been turning warm messages into actual plans?', 'Offer one day that works for you and leave room for them to suggest the place.'],
    values: ['What have their ordinary choices shown you about the way they treat people?', 'Ask what makes a weekend feel well spent. Compare the answer with your own.'],
    space: ['How easy is it to put your phone down between conversations?', 'Keep your original plans today. Decide when you would actually enjoy replying.'],
    repair: ['What happened the last time the two of you misunderstood something small?', 'Try one clarification. “I think I read that differently. What did you mean?”'],
    limits: ['When did you last feel free to slow things down?', 'Try naming your pace. “I’m enjoying this, and I’d like to take it slowly.”'],
    change: ['What has changed since the first meeting, beyond how often you text?', 'Change one part of a familiar date and notice which side of you comes out.'],
    hope: ['What have you noticed about this person that surprises you in a good way?', 'If you want another date, offer one simple invitation. Leave room for a clear answer either way.'],
    joy: ['Which moment would you still smile about if you never went on another date?', 'Suggest doing something together that made you both laugh last time.'],
  },
  partners: {
    open: ['What have you stopped asking because you assume you know the answer?', 'Ask what your partner has been looking forward to lately. Let the answer surprise you.'],
    pace: ['When do your conversations feel rushed before either person has finished?', 'Agree on ten quiet minutes for one topic and a time to come back to it if needed.'],
    voice: ['What request is hiding inside a complaint you keep repeating?', 'Try “When plans change late, I feel left out. Could we check in before deciding?”'],
    trust: ['Which small agreements can you count on without checking?', 'Choose one promise small enough to keep this week and agree when it will happen.'],
    clarity: ['Where might you be using the same word to mean different things?', 'Each describe what “more time together” would look like on an ordinary Wednesday.'],
    care: ['When one of you has a hard day, which kind of support actually helps?', 'Before offering a solution, ask “Would you like company, ideas, or some time alone?”'],
    balance: ['Who notices that a recurring task needs doing in the first place?', 'Pick one shared task and agree who will remember, plan and finish it this week.'],
    values: ['Which shared priority gets the least time in your actual week?', 'Choose a small calendar change that would make one shared value visible.'],
    space: ['What happens when one of you asks for time alone?', 'Offer a clear return point. “I’d like an hour to unwind, then I’d love to have tea together.”'],
    repair: ['Where does the familiar argument usually turn into two separate conversations?', 'If it feels safe, name your part in one exchange and invite a correction before explaining further.'],
    limits: ['Which recurring yes leaves you wishing you had paused?', 'Try “I can help for an hour tonight. The rest will have to wait.”'],
    change: ['Which arrangement suited an earlier chapter of your life together?', 'Test one small change in a shared routine for a week, then compare how it felt.'],
    hope: ['What recent effort made a difficult part of the relationship feel a little easier?', 'Name one change you appreciated and ask whether it felt sustainable for both of you.'],
    joy: ['When did you last talk about something entirely unrelated to logistics?', 'Bring back a small ritual you both enjoyed, even if you only have ten minutes.'],
  },
  breakup: {
    open: ['Which interests have room to return now that your week looks different?', 'Spend twenty minutes on something you set aside during the relationship.'],
    pace: ['Whose timetable are you using to decide how you should feel by now?', 'Give yourself one evening without a decision about the future. Plan something gentle for that time.'],
    voice: ['Which part of your experience still feels hard to put into words?', 'Write three sentences beginning “I wish I could have said…” Keep them private.'],
    trust: ['What would count as sustained change if you looked only at actions?', 'Make two private columns for promises and follow-through. Leave gaps where you do not know.'],
    clarity: ['What do you miss about that person, and what do you miss about having company?', 'Write one vivid memory alongside one ordinary day from the same period. Give both equal space.'],
    care: ['When does missing a familiar routine feel most like missing the relationship?', 'Write down one thing you miss and one boundary you still need. Keep that note for yourself tonight.'],
    balance: ['Which part of keeping the relationship going took more energy than you realized?', 'Give one reclaimed stretch of time to something that restores you.'],
    values: ['What did the relationship teach you about a need you want to take seriously?', 'Write down one quality you want to protect in future relationships and an everyday example.'],
    space: ['Which reminders leave you feeling unsettled long after you see them?', 'Move one reminder out of sight for a day and see how the room feels.'],
    repair: ['What can you take responsibility for without taking responsibility for everything?', 'Write one lesson you can carry forward and one burden you can put down. No message is needed.'],
    limits: ['What helps you respect the distance either of you has asked for?', 'Plan a different response to the urge to check in, such as taking a walk with a friend.'],
    change: ['Which part of your old routine leaves the most noticeable gap?', 'Give that time a new purpose this week, even something as small as a different route home.'],
    hope: ['What has become a little easier since the first days apart?', 'Save one small sign of progress in a private note to reread on a harder day.'],
    joy: ['Which small pleasure has started to feel like yours again?', 'Make a short plan with someone you trust, with an easy way to head home early.'],
  },
} satisfies Record<Situation, Record<Theme, [string, string]>>;

const frames = {
  single: 'As you think about meeting someone,',
  dating: 'As you look for signs of mutual interest,',
  partners: 'In the rhythm of a shared week,',
};

// Some of the general next steps suggest contact. In this situation replace
// those invitations at both levels, including the individual position notes.
const recovery = {
  open: ['room to discover what you enjoy on your own', 'try something unfamiliar just for yourself'],
  pace: ['time to feel like yourself again', 'let your energy set the pace for today'],
  voice: ['a place to say what you held back', 'put your feelings into words that you keep private'],
  trust: ['evidence that a change can last', 'check a hopeful memory against what happened over time'],
  clarity: ['a fuller picture of what you miss', 'separate a vivid memory from a typical day'],
  care: ['a dependable source of comfort', 'practice giving yourself the care you miss most'],
  balance: ['a fairer share of your own energy', 'notice which responsibilities you can set down'],
  values: ['a clearer sense of what matters to you now', 'name a value you want to carry into your next chapter'],
  space: ['some quiet away from reminders', 'give yourself a little distance from a painful reminder'],
  repair: ['a way to learn from the past without reliving it', 'be precise about which part was yours to change'],
  limits: ['a boundary you can rely on', 'respect any request for distance, including your own'],
  change: ['a new rhythm for familiar parts of the day', 'give one part of your routine a fresh start'],
  hope: ['a reason to look forward to ordinary days again', 'look for a small sign that healing is underway'],
  joy: ['permission to enjoy a good moment', 'give a small pleasure a place in your week'],
} satisfies Record<Theme, [string, string]>;

const prompts = {
  single: ['What part of your life do you want to protect as you meet people?', 'When was the last time you made a different choice?', 'How could you try this even without a date planned?'],
  dating: ['What would help you feel comfortable being yourself on another date?', 'What actually happened the last time you noticed this?', 'What response would leave you feeling comfortable with the pace?'],
  partners: ['How would you describe this need in a single sentence?', 'Where could one of you interrupt that familiar pattern?', 'What would tell you both that the change was helping?'],
  breakup: ['When during the day do you notice this need most?', 'What part of this pattern can you leave in the past?', 'What would make this manageable on a difficult day?'],
};

// More specific questions still use the original 3 cards. Keep contact and
// reconciliation prompts private and safe even when a general card suggests outreach.
const specific = {
  thoughts: {
    opening: 'A warm reply can mean several things. Look for a pattern of making time for you before drawing a conclusion about their feelings.',
    frame: 'When a signal is hard to read,',
    check: 'What did you actually see or hear, and which part did you supply yourself?',
    action: 'Write down one thing they did. Give it two possible explanations that would fit the same facts.',
    prompts: ['Which answer are you most hoping for?', 'Would a friend describe the moment the same way?', 'What could you ask instead of guessing?'],
    follow: ['What would clarify things?', 'A clear response to a simple question tells you more than the timing of a text. If it feels comfortable, ask “How did that conversation feel to you?”'],
    pause: 'If you’re rereading one message for the fifth time, put it away until you have new information.',
  },
  repair: {
    opening: 'Missing someone is a reason to reflect. Trying again takes willingness on both sides and a change you can actually see. Respect any request for distance.',
    frame: 'As you look back at what you valued,',
    check: 'What specific change would keep the same hurt from repeating?',
    action: 'Write down what went wrong, what would have to change and one sign that it really has. Keep this list for yourself.',
    prompts: ['What do you miss about an ordinary day together?', 'What would you be unwilling to repeat?', 'What would change look like over several weeks?'],
    follow: ['What would rebuilding trust take?', 'Look for steady changes in how each person handles the old difficulty. A promise alone cannot tell you whether it will last.'],
    pause: 'If the other person wants distance, or being together felt unsafe, leave contact off the table. Talk it through with someone you trust.',
  },
  feelings: {
    opening: 'A change in affection is worth talking about. One quiet evening tells you very little about how much someone cares.',
    frame: 'When you miss feeling close,',
    check: 'What has changed in the way you spend time together, and what has stayed steady?',
    action: 'Name one small moment you miss. “I miss our walks after dinner. Would you like to take one this week?”',
    prompts: ['Which gesture makes you feel noticed?', 'When did the distance become a pattern?', 'How could you ask for a little more time together?'],
    follow: ['What if they show care differently?', 'Think of a recent time they made your day easier. Tell them what you appreciated, then describe one kind of affection you miss.'],
    pause: 'If you find yourself asking for reassurance again and again, pause to name the specific change you need.',
  },
  contact: {
    opening: 'If the last exchange was welcome, a short message can be enough. If they asked for space or your last invitation is unanswered, wait.',
    frame: 'Before you send a message,',
    check: 'What happened the last time you waited for an answer?',
    action: 'Draft one sentence without sending it. If you need an immediate answer to feel okay, leave it in drafts today.',
    prompts: ['What do you hope a reply will give you?', 'Did the last exchange leave room for another message?', 'What will you do today whether or not you hear back?'],
    follow: ['What could I write?', 'Only if contact is welcome, try “I enjoyed our conversation. Would you like to catch up next week?” Leave the next move to them.'],
    pause: 'A request for space or a message still awaiting a reply is enough reason to stop. Keep your plans for today.',
  },
};

export function focusedLove(cards: {key:string, name:string}[], context: Context, focus: LoveTopic, promptIndex?: number) {
  const rows = cards.map(card => context[card.key]);
  const [need, pattern, step] = rows;
  const [first, second, third] = cards.map(card =>
    (/ of (Wands|Pentacles|Cups|Swords)$/.test(card.name) ? 'the ' : '') + card.name +
    (card.key.endsWith(':reversed') ? ' reversed' : ''));
  if (focus === 'thoughts' || focus === 'repair' || focus === 'feelings' || focus === 'contact') {
    const guide = specific[focus];
    const distance = focus === 'repair' || focus === 'contact';
    const lens = angles[distance ? 'breakup' : focus === 'feelings' ? 'partners' : 'dating'];
    const needLine = 'You may be looking for ' + need[1] + '.';
    const patternLine = 'One habit to consider is ' + pattern[2] + '.';
    const nextLine = distance ? 'Give yourself a moment to ' + recovery[step[0]][1] + '.' : lens[step[0]][1];
    const leads = [needLine, patternLine, nextLine];
    return {
      opening: guide.opening,
      together: guide.frame + ' ' + first + ' points to a need for ' + need[1] + '. With ' + second +
        ', notice whether you find yourself ' + pattern[2] + '. ' + guide.check +
        ' Let ' + third + ' guide a small experiment. ' + nextLine,
      action: guide.action,
      notes: guide.prompts.map((prompt,i) => ({scene:'',prompt,lead:leads[i]})),
      followUps: [
        ['What should I notice?', 'Consider ' + second + ' in the context of your last interaction. ' + lens[pattern[0]][0]],
        guide.follow,
        ['When should I pause?', guide.pause + ' ' + lens[step[0]][0]],
      ],
    };
  }
  const lens = angles[focus];
  const introduction = {
    dating: 'Look at who makes the next plan. If one of you cancels, does that person suggest another time?',
    partners: 'A useful clue to your direction is whether the changes you talk about show up in an ordinary week.',
    single: 'Start with a place you would happily visit twice. A second encounter gives curiosity a chance to grow.',
    breakup: 'You can miss someone and still keep a boundary. Start with what would make today easier to get through.',
  }[focus];
  // Only explicit example selections have an answer key. A private draft is never parsed.
  const opening = promptIndex === undefined ? introduction : {
    dating: [
      introduction,
      'Look for a small step they took on their own. Did they remember something you mentioned or suggest a time to see you again?',
      'Choose a short activity you already enjoy, somewhere you can hear each other and leave when you want.',
    ],
    single: [
      'Look for someone whose everyday actions make room for ' + need[1] + '. Imagine how that would feel on an ordinary Tuesday.',
      introduction,
      'Keep one plan that helps you feel like yourself. Make room for a date around that commitment.',
    ],
    partners: [
      'Choose a calm moment. Start with one thing you noticed and one small request, then give your partner time to answer.',
      'Think of a moment when you felt overlooked. What would you have liked your partner to do differently?',
      'Name the effort involved in making that decision. You could take turns organizing it and check in after two weeks.',
    ],
    breakup: [
      'If either of you asked for distance, keep it. Otherwise, consider whether you could accept no reply without feeling a need to try again.',
      'Put one ordinary day alongside a favorite memory. What would you need to change before living that ordinary day again?',
      'Think of a friend who listens without pushing you to decide. Ask if they have time for a short walk or call.',
    ],
  }[focus][promptIndex] ?? introduction;
  const together = [
    focus === 'breakup'
      ? 'After a breakup, ' + first + ' can point to a need for ' + recovery[need[0]][0] + '.'
      : frames[focus] + ' ' + first + ' suggests you may need ' + need[1] + '.',
    'With ' + second + ', look for a familiar habit, such as ' + pattern[2] + '.',
    lens[pattern[0]][0],
    focus === 'breakup'
      ? 'For your next step, ' + third + ' invites you to ' + recovery[step[0]][1] + '.'
      : 'One way to put ' + third + ' into practice is ' + step[3] + '.',
  ].join(' ');
  const notes = rows.map((row, i) => ({
    scene: i === 0 && row[0] !== pattern[0] && focus !== 'breakup' ? lens[row[0]][0] : '',
    prompt: prompts[focus][i],
    lead: focus !== 'breakup' ? undefined : [
      'Think back to a time when you wanted ' + need[1] + '. What could meet a little of that need in your life today?',
      'Looking back, you may recognize a habit of ' + pattern[2] + '. A pattern is easier to see when you recall more than one moment.',
      'Imagine ' + step[3] + ' in a future relationship. You can explore what that would take in a private journal.',
    ][i],
  }));
  const action = lens[step[0]][1];
  const follow = {
    single: ['Where could I start?', 'Look for a recurring activity with a built-in reason to talk. At a class, try “How did you get into this?”'],
    dating: ['What could I say?', 'If contact is welcome, try “I’d like to see you again. Would Thursday work?” Give them room to decline.'],
    partners: ['How do I bring it up?', 'Try “When you picture us a few months from now, what would you like us to do more often?” Take turns answering.'],
    breakup: ['What if I miss them?', 'Write what you wish you could say, keep it unsent and make a plan for the next hour. Respect any request for distance.'],
  }[focus];
  return {opening, together, action, notes, followUps: [
    ['What should I notice?', 'Take a closer look at ' + second + '. ' + lens[pattern[0]][1]],
    [follow[0], 'Keep your need for ' + (focus === 'breakup' ? recovery[need[0]][0] : need[1]) + ' in mind. ' + follow[1]],
    ['When should I pause?', 'Before acting on ' + third + ', ask yourself this. ' + lens[step[0]][0] + ' If you or the other person needs space, let that boundary guide you.'],
  ]};
}
