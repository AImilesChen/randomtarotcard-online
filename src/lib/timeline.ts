import type { Picked } from './model';
import type { Deck } from './content';

type Angle = { past: string; present: string; future: string };
type Timeline = Record<string, { image: string; upright: Angle; reversed: Angle }>;
type Note = { lead: string; scene: string; prompt: string };

export function validateTimeline(value: unknown, ids: Set<string>): Timeline {
  const rows = value as Timeline;
  const valid = (s: unknown) => typeof s === 'string' && s.trim().length > 10 && !/[<>]/.test(s);
  if (!rows || Object.keys(rows).length !== ids.size) throw Error('Incomplete timeline');
  for (const id of ids) {
    const row = rows[id];
    if (!valid(row?.image) || [row.upright, row.reversed].some(side =>
      !valid(side?.past) || !valid(side?.present) || !valid(side?.future))) throw Error('Missing timeline position');
  }
  return rows;
}

// Each position uses the drawn face, its picture and a different exercise.
// Reserve the three time-specific phrases for the connection above the cards.
const exercises = {
  wands: {
    memory: 'Look back at the moment you first felt drawn to the project. Think of the first thing you actually did.',
    recall: 'Which part of that early energy do you recognize in your approach today?',
    today: 'Notice where your attention goes when you get a few minutes to yourself. Pick one idea you can try with the time available.',
    possibility: 'Imagine coming back to this idea after your next attempt. Notice which part you feel curious enough to try again.',
    lookAhead: 'What might help you keep going if the initial excitement wears off?',
  },
  swords: {
    memory: 'Recall the words you used to describe the situation when it first came up. Try to remember one exact phrase.',
    recall: 'Which part came from what you saw, and which part was your interpretation?',
    today: 'Take a thought that keeps coming back today. Write down one fact that supports it and one detail that leaves room for another reading.',
    possibility: 'Picture a later conversation in which you have one more fact than you do today. Try describing the situation again.',
    lookAhead: 'Which new detail might lead you to change your mind about it?',
  },
  cups: {
    memory: 'Go back to a moment when the feeling in the room shifted. Notice what you wanted to say at the time.',
    recall: 'How does the memory feel to you now, with a little distance?',
    today: 'Give the feeling that is easiest to name a moment of attention. See whether a second, quieter feeling needs room as well.',
    possibility: 'Imagine the next time you find yourself in a similar situation. Give yourself a moment to notice your reaction before responding.',
    lookAhead: 'What change in your own response would tell you something had shifted?',
  },
  pentacles: {
    memory: 'Look back at the time and effort you used to put into this. A calendar entry or a finished piece of work might help.',
    recall: 'What did you get from that investment of time that still matters now?',
    today: 'Choose a familiar task and walk through the steps you usually take. Notice where you spend the most time or effort today.',
    possibility: 'Picture the result of repeating one small choice over the next few days. Look for a difference you could actually see.',
    lookAhead: 'What could you compare with today’s starting point to tell whether it helped?',
  },
  major: {
    memory: 'Think of an earlier moment that the picture reminds you of. Try telling the story using only what you knew then.',
    recall: 'What did you learn later that changed how you understood that experience?',
    today: 'Bring this theme down to the size of one choice you have today. Consider what you could do differently just this once.',
    possibility: 'Imagine two versions of the next chapter. In one you carry on as usual. In the other you change one thing.',
    lookAhead: 'What would be the first visible difference between those two possibilities?',
  },
};

export function timelineReading(cards: Picked[], deck: Deck, rows: Timeline) {
  const [past, now, next] = cards.map(({ id, reversed }) => {
    const direction = reversed ? 'reversed' : 'upright';
    const key = id + ':' + direction;
    const face = deck.sides[key];
    const suit = (id.match(/-of-(cups|pentacles|swords|wands)$/)?.[1] ?? 'major') as keyof typeof exercises;
    const article = suit === 'major' && id !== 'wheel-of-fortune' ? '' : 'The ';
    const label = article + face.name + (reversed ? ' reversed' : '');
    return { ...face, ...rows[id][direction], image: rows[id].image, action: deck.daily[key],
      label, inSentence: label.replace(/^The /, 'the '), exercise: exercises[suit], suit, reversed };
  });
  const bridge = now.suit === 'major' && past.suit === 'major'
    ? 'Which part of that earlier experience affects how you see the choice in front of you today?'
    : past.suit === now.suit
    ? 'Both cards belong to the same suit. Which part of that earlier experience is still playing out today?'
    : now.reversed && !past.reversed
      ? 'If you could go back to that earlier moment, what would you do differently with what you know now?'
      : past.reversed && !now.reversed
        ? 'Where might you have a little more room to choose now than you did back then?'
        : 'Look for one concrete difference between that earlier moment and the situation in front of you today.';
  const together = [
    past.label + ' invites you to look back on ' + past.past + '.',
    'In the present, ' + now.inSentence + ' suggests ' + now.present + '.',
    bridge,
    'Looking at ' + next.inSentence + ', what might you notice if ' + next.future + '?',
  ].join(' ');
  const notes: Note[] = [
    { lead: past.image + ' ' + past.meaning, scene: past.exercise.memory, prompt: past.exercise.recall },
    { lead: now.image + ' ' + now.meaning, scene: now.exercise.today, prompt: now.question },
    { lead: next.image + ' ' + next.meaning, scene: next.exercise.possibility, prompt: next.exercise.lookAhead },
  ];
  return {
    together, notes, action: now.action,
    check: next.question + ' Notice whether your answer changes after you try the step above.',
  };
}
