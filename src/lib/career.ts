// Each theme has an example question for the strength and the challenge,
// a way to scope the exercise, and a question to ask after trying it.
const topics = {
  learn: [
    'Which part of a recent assignment did you learn well enough to explain to a beginner?',
    'When did you last put a lesson to use before looking for more material?',
    'Keep the first attempt small enough to repeat with a single change.',
    'What would you want to learn from a second attempt at the same task?',
  ],
  craft: [
    'Which small detail in your work would show someone the skill behind the finished piece?',
    'Where did the last round of polishing help the person who will use the work?',
    'Save the first version so you have something concrete to compare afterward.',
    'Which small detail would you keep exactly as it is in a second version?',
  ],
  communication: [
    'When has the way you phrased a question helped a conversation move forward?',
    'What might a listener still need to know before they could act on your words?',
    'Try your wording in private first. Listen for any part you would need to explain.',
    'Which word would you change if you were speaking to someone new to the task?',
  ],
  evidence: [
    'What could you show someone to make this ability visible in a piece of work?',
    'Which part of your account would a person who was there be able to confirm?',
    'Use a public or invented example if the original material belongs to someone else.',
    'What would you need to check before applying this observation to a bigger piece of work?',
  ],
  limits: [
    'When has a clear limit helped you protect the quality of a particular piece of work?',
    'What else had to wait the last time you agreed to take on something extra?',
    'Name a stopping point before you begin. Leave yourself room to reconsider the arrangement.',
    'How would you explain the scope of your part to someone joining the work tomorrow?',
  ],
  process: [
    'Which small part of a familiar routine have you made easier for the next person?',
    'Where in the sequence did you last have to stop and ask for clarification?',
    'Walk through a single example on paper before changing a routine that others rely on.',
    'Which step would you want to see in writing if you took over this task?',
  ],
  options: [
    'What difference between two apparently similar choices have you noticed that others might miss?',
    'Which assumption about the alternatives would make the biggest difference if it proved wrong?',
    'Use the same example and the same amount of time for each option you consider.',
    'What practical difference would you like to investigate before narrowing the options any further?',
  ],
  focus: [
    'When did you last give a broad assignment a finish point that people could recognize?',
    'Which part of the original request has received the least attention so far?',
    'Write down the question you want to answer and keep it visible during the exercise.',
    'What would you be willing to leave out if you tried this a second time?',
  ],
  teamwork: [
    'Which part of a recent collaboration became easier because of something you contributed?',
    'Where could two people working from the same plan reasonably expect different things?',
    'Choose one small shared task. A sample handoff can stand in for a live project.',
    'What would you want the next person to know before they take over from you?',
  ],
  time: [
    'What change in the pace of a task have you learned to notice early?',
    'How much of the last session went into finding your place or waiting for information?',
    'Keep a brief record of what actually happened during one ordinary stretch of work.',
    'If you repeated the exercise on a busier day, what would you compare first?',
  ],
  review: [
    'When has looking back at a particular choice changed how you handled a later task?',
    'Which piece of feedback can you check against a specific moment in the work?',
    'Choose a finished example you can revisit without having to reopen the whole assignment.',
    'What would you want to remember the next time you review a similar piece?',
  ],
  change: [
    'Which part of an earlier transition did you handle well enough to try again?',
    'Where have expectations from an earlier role stayed in place after the work changed?',
    'Use a copy of the plan and keep the original arrangement available for comparison.',
    'Which part of the old approach would still be worth keeping in a different setting?',
  ],
  values: [
    'What have you learned about the conditions that help you do work you care about?',
    'How well does a typical week reflect the part of this role that attracted you?',
    'Pick an ordinary working day and describe the parts you would happily do again.',
    'Which detail would you ask about if you visited a team doing this kind of work?',
  ],
} as const;

type Topic = keyof typeof topics;
type Context = [topic: Topic, strength: string, obstacle: string, trial: string, scene: string, check: string];
type Contexts = Record<string, Context>;

export function validateCareer(value: unknown, ids: Set<string>): Contexts {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== ids.size * 2)
    throw Error('Incomplete career context');
  for (const id of ids) for (const orientation of ['upright','reversed']) {
    const row = (value as Contexts)[id + ':' + orientation];
    if (!Array.isArray(row) || row.length !== 6 || !Object.hasOwn(topics, row[0]) ||
        row.some(text => typeof text !== 'string' || !text.trim() || /[<>]/.test(text)))
      throw Error('Invalid career context');
  }
  return value as Contexts;
}

function connect(skill: Topic, obstacle: Topic, trial: Topic) {
  if (obstacle === 'process' && skill === 'teamwork')
    return 'Which part of a recent handoff could you clear up by bringing the right people into the discussion?';
  if (obstacle === 'communication' && trial === 'evidence')
    return 'When you describe the outcome, how much of the work behind it can your listener actually see?';
  if (obstacle === 'options' && trial === 'options')
    return 'What would help you compare the daily experience of two options that sound equally appealing on paper?';
  if (skill === obstacle)
    return 'Think of the point where a useful habit starts getting in your way. What changes there?';
  if (obstacle === trial)
    return 'What small difference would you expect to see if you addressed that difficulty for just one task?';
  if (obstacle === 'limits' || obstacle === 'time')
    return 'Where would that strength be easiest to use if you had to work within the time already available?';
  if (obstacle === 'teamwork' || obstacle === 'communication')
    return 'How could you use that strength to check what each person understood before the work moves on?';
  if (trial === 'options' || trial === 'change')
    return 'What would you want to compare before deciding whether a different approach deserves more of your time?';
  if (skill === trial)
    return 'How could you put that skill to work on a small part of the problem you can influence?';
  return 'In your most recent attempt, where could that skill have made a difference to the work?';
}

export function careerReading(cards: {key: string, name: string}[], context: Contexts, action: string) {
  const rows = cards.map(card => context[card.key]);
  const [a,b,c] = rows;
  const [first,second,third] = cards.map(card =>
    (/ of (Wands|Pentacles|Cups|Swords)$/.test(card.name) ? 'The ' : '') + card.name +
    (card.key.endsWith(':reversed') ? ' reversed' : ''));
  const together = [
    first + ' points to your ability to ' + a[1] + '.',
    second + ' invites you to check for a possible obstacle, such as ' + b[2] + '.',
    connect(a[0], b[0], c[0]),
    third + ' suggests a small experiment. Try ' + c[3] + '.',
  ].join(' ');
  return {
    together, action, check: c[5],
    notes: rows.map(([topic,,,,scene], i) => ({
      scene, prompt: topics[topic][i === 2 ? 3 : i],
      lead: i === 2 ? topics[topic][2] : undefined,
    })),
  };
}
