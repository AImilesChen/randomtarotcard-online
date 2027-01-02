import { threads } from './card-threads.ts';
import { moments, paths, type TimelineFocus } from './timeline-scenes.ts';
import { inSentence, picture } from './reading-depth.ts';
import type { SingleGuide } from './one-card';
export type { TimelineFocus } from './timeline-scenes';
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

export function timelineReading(cards: Picked[], deck: Deck, rows: Timeline, expanded = false) {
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
    expanded ? now.label + ' brings the question back to today. ' + now.meaning :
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

const matters = {
  major:'the larger choice behind the immediate question', cups:'the feelings people express or keep to themselves',
  swords:'the words and assumptions shaping the conversation', wands:'the energy to begin something and follow it through',
  pentacles:'the practical cost in time, effort or resources'
};
const angles = {
  general:'Try it once in a familiar situation where you can see what changes.',
  love:'In a relationship, begin with what you can say or ask without guessing how someone else feels.',
  career:'At work, look for one observable change in how a task or conversation goes.',
  money:'For a money question, start with a habit you can observe without spending anything.'
};
const trials = {
  general:'Try it at a moment when you usually run on autopilot. Even one small interruption to the routine can give you something to compare.',
  love:'Pick a moment when you both have time to listen. If the moment never comes, rehearse your opening sentence privately and notice how it feels.',
  career:'Choose a single handoff, meeting or work session. Make the change small enough to try before your next break and easy enough to describe afterwards.',
  money:'Try this on paper with a familiar example. Keep the amounts private and leave any real decisions for a separate conversation with a qualified professional.'
};

export function deepenTimeline(cards: Picked[], deck: Deck, rows: Timeline, guides: Record<string, SingleGuide>, focus: TimelineFocus) {
  const base = timelineReading(cards, deck, rows, true);
  const positions = ['past','present','future'];
  const [past, now, next] = cards.map(({id,reversed},i) => {
    const key = id + (reversed ? ':reversed' : ':upright');
    const face = { key, ...deck.sides[key] };
    const thread = threads[id][reversed ? 1 : 0];
    const suit = (id.match(/-of-(cups|pentacles|swords|wands)$/)?.[1] ?? 'major') as keyof typeof exercises;
    const guide = guides[key];
    const topic = focus === 'general' ? null : guide[focus];
    const position = deck.interpretations[key + ':three:' + positions[i]];
    return { ...face, present:rows[id][reversed ? 'reversed' : 'upright'].present, position, topic, guide, thread, path:paths[thread], suit, reversed, exercise:exercises[suit] };
  });
  const shared = past.suit === now.suit ? past : now.suit === next.suit ? next : null;
  const pair = shared
    ? `${inSentence(now,true)} and ${inSentence(shared)} both draw attention to ${matters[now.suit]}. Read the two pictures side by side. Where does the same concern look easier to handle? Compare the space and movement in each picture before you answer.`
    : `${inSentence(past,true)} turns your attention to ${matters[past.suit]}. As you move to ${inSentence(now)}, the emphasis shifts toward ${matters[now.suit]}. Which of those two concerns has had more influence on your decisions lately?`;
  const turn = now.reversed
    ? 'The reversal in the center invites a pause. Consider whether the change has already begun in private, even if no one around you can see it yet.'
    : next.reversed
    ? 'The final reversal gives you a reason to check the conditions around the outcome. What might need more time or a quieter setting before you can see progress?'
    : past.reversed
    ? 'The turn from a reversed past to an upright present suggests a useful comparison. What can you name openly today that was harder to acknowledge back then?'
    : 'All three pictures stand upright. Follow the direction of each figure or object. A change in where your eye travels can reveal a shift in what feels important.';
  const scene = (card:typeof past) => card.topic ? card.topic.reading + ' ' + card.topic.practice : card.guide.story;
  const notes = [
    { lead:past.position, picture:picture(past), scene:scene(past),
      application:past.exercise.memory + ' Look for ' + past.path[1] + '. What did that response protect at the time?',
      prompt:past.exercise.recall },
    { lead:now.position, picture:picture(now), scene:scene(now),
      application:now.exercise.today + ' Compare that experience with the one you recalled for ' + inSentence(past) + '. Pay attention to the moment before you respond. That brief interval is where you can keep a useful habit or interrupt one that has outlived its purpose.',
      prompt:now.question },
    { lead:next.position, picture:picture(next), scene:scene(next),
      application:next.exercise.possibility + ' Decide what would count as evidence against this possibility, too. Leave room to change your mind when new information arrives.',
      prompt:next.exercise.lookAhead },
  ];
  const depth = {
    headline: now.path[0],
    tension: `${inSentence(now,true)} asks you to consider ${now.present}. ${angles[focus]}`,
    overview: [base.together, moments[focus][now.thread] + ' Try placing yourself in that moment. What would you carry forward from the past card, and what could you leave there?'],
    connection: [pair, turn,
      `Now read ${inSentence(now)} beside ${inSentence(next)}. Think of a situation you expect to face again soon. If you repeat your usual response, what do you expect will happen? Try changing just one detail and watch for a different possibility, one where ${next.path[2]}. Which version leaves you with more room to act?`],
    step: base.action + ' ' + trials[focus] + ' Before you begin, write one sentence about what you expect. Afterwards, record one thing you actually noticed. Read the two sentences together before you decide whether to repeat the experiment.',
    offer: `Keep these three cards in order. Compare what might happen if you follow the pattern in ${inSentence(now)} or try a different response, with a seven-day plan for testing your next step.`
  };
  return { ...base, notes, depth, check:next.question };
}
