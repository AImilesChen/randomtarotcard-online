// Guide questions use four broad relationship stages. The tool offers eight specific topics.
export const situationKeys = ['single', 'dating', 'partners', 'breakup'] as const;
export type Situation = typeof situationKeys[number];
export const situations = {
  thoughts: {
    title: 'On their mind',
    topic: 'What could their signals mean?',
    hint: 'What did they say or do that left you wondering?',
    slots: ['Your hopes', 'Mixed signals', 'A reality check'],
    picks: ['What are you hoping to hear?', 'What did you observe firsthand?', 'How could you check your impression?'],
  },
  partners: {
    title: 'Our future',
    topic: 'Where are we headed?',
    hint: 'What would you like to build together?',
    label: 'In a relationship',
    slots: ['Shared needs', 'Your dynamic', 'Next milestone'],
    picks: ['What would you like more of together?', 'What keeps happening between you?', 'What small change could you suggest?'],
  },
  single: {
    title: 'Finding love',
    topic: 'How can I meet someone new?',
    hint: 'What kind of connection would fit your life?',
    label: 'Single',
    slots: ['What matters', 'Old habits', 'A new opening'],
    picks: ['What do you want to make room for?', 'What gets in the way of meeting people?', 'What could you try on your own terms?'],
  },
  repair: {
    title: 'Getting back together',
    topic: 'Is there room to try again?',
    hint: 'What would need to change before you reconnect?',
    slots: ['What you miss', 'What hurt', 'What must change'],
    picks: ['What did you value about the relationship?', 'Which difficulty could return?', 'What would need to change for both of you?'],
  },
  dating: {
    title: 'My crush',
    topic: 'Is the interest mutual?',
    hint: 'How do you feel when you spend time together?',
    label: 'Early dating',
    slots: ['Attraction', 'Mutual effort', 'A small gesture'],
    picks: ['What pace feels comfortable?', 'What have you actually noticed so far?', 'How could you show interest without rushing?'],
  },
  feelings: {
    title: 'Fading feelings',
    topic: 'Do they still care?',
    hint: 'When did you last feel close to each other?',
    slots: ['Feeling loved', 'The distance', 'Reconnecting'],
    picks: ['What helps you feel cared for?', 'When did the distance become noticeable?', 'What could you ask for directly?'],
  },
  contact: {
    title: 'Reaching out',
    topic: 'Should I send a message?',
    hint: 'What do you hope a message would change?',
    slots: ['Your intention', 'Past contact', 'Send or wait'],
    picks: ['What do you want to say?', 'How did the last exchange end?', 'How would you handle no reply?'],
  },
  breakup: {
    title: 'Moving on',
    topic: 'How do I heal after a breakup?',
    hint: 'What has been the hardest part of letting go?',
    label: 'After a breakup',
    slots: ['What you need', 'What lingers', 'A fresh start'],
    picks: ['What would help you feel steadier?', 'What keeps drawing you back?', 'What could you do for yourself today?'],
  },
};
export type LoveTopic = keyof typeof situations;
export const topics = Object.keys(situations) as LoveTopic[];
