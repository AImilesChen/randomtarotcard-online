import { spreads } from './model';

type DirectoryKey = 'one' | 'three' | 'six' | 'love3' | 'career3' | 'money3' | 'next3';
type Layout = {
  [K in DirectoryKey]: {
    key: K;
    name: string;
    purpose: string;
    action: string;
    question: string;
    tip: string;
    prompts: Record<(typeof spreads)[K]['slots'][number], string>;
  }
}[DirectoryKey];

const entries: Layout[] = [
  {
    key: 'one', name: 'One Card', purpose: 'Find one focus', action: 'Try one card',
    question: 'What needs my attention today?',
    tip: 'Start with the detail that catches your eye. Give it a name before you look up the card.',
    prompts: { 'One card': 'What stands out right now?' },
  },
  {
    key: 'three', name: 'Three-Card Timeline', purpose: 'Past, present, future', action: 'Try three cards',
    question: 'How did my morning routine change?',
    tip: 'Read from left to right. The last card suggests one possible direction you can still influence.',
    prompts: {
      Past: 'What set this in motion?',
      Present: 'What do you notice now?',
      Future: 'What could follow if this continues?',
    },
  },
  {
    key: 'six', name: 'Six-Card Decision', purpose: 'Weigh a choice', action: 'Explore a decision',
    question: 'Should I take on another project?',
    tip: 'Compare cards three and five. A worry might feel very real even when the obstacle is something else.',
    prompts: {
      Self: 'How do you see your role?',
      Want: 'What are you hoping for?',
      Fear: 'What are you worried about?',
      Support: 'Who or what could help?',
      Obstacle: 'What is already in the way?',
      Direction: 'What could you explore next?',
    },
  },
  {
    key: 'love3', name: 'Love', purpose: 'Understand a relationship', action: 'Explore love',
    question: 'What would help us talk more openly?',
    tip: 'Keep the focus on your side of the conversation. Leave space for the other person to speak for themselves.',
    prompts: {
      'What You Need': 'What matters to you here?',
      'The Pattern': 'What keeps happening between you?',
      'Your Next Step': 'What could you ask or say?',
    },
  },
  {
    key: 'career3', name: 'Career', purpose: 'Try a new approach at work', action: 'Explore work',
    question: 'How can I prepare for a new responsibility?',
    tip: 'Picture one task on your calendar and choose a small change you could try just once.',
    prompts: {
      'Strength to Use': 'Which skill could you draw on?',
      'What Gets in the Way': 'Where do you get stuck?',
      'A Small Experiment': 'What could you test this week?',
    },
  },
  {
    key: 'next3', name: 'Next Step', purpose: 'Try one small action', action: 'Find a next step',
    question: 'How could I reopen a difficult conversation?',
    tip: 'Read the final card as a sign to look for after trying the middle card. Pick a moment to check back.',
    prompts: {
      Situation: 'What needs attention right now?',
      Action: 'What could you try once?',
      'Possible Outcome': 'What would tell you the action helped?',
    },
  },
  {
    key: 'money3', name: 'Money', purpose: 'Notice a spending habit', action: 'Explore spending',
    question: 'What makes an offer hard to pass up?',
    tip: 'Think of the moment you noticed a sale. You can explore the feeling without using any financial details.',
    prompts: {
      'Your Current Habit': 'What do you usually do?',
      'The Trade-off': 'Which priorities compete for attention?',
      'One Small Change': 'What could you notice next time?',
    },
  },
];

export const layouts = entries.map(({key, prompts, ...copy}) => {
  const {slots, url} = spreads[key];
  const questions: Record<string, string> = prompts;
  return {
    ...copy, key, url, topic: 'readings' in spreads[key],
    positions: slots.map(slot => ({slot, label: key === 'one' ? 'Focus' : slot, prompt: questions[slot]})),
  };
});
