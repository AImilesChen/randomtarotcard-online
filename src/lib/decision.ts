import type { Deck } from './content';
import type { Picked } from './model';
import type { SingleGuide } from './one-card';
import { threads, type Thread } from './card-threads.ts';
import { picture, inSentence } from './reading-depth.ts';
import { moments, paths, type TimelineFocus } from './timeline-scenes.ts';

const positions = ['self','want','fear','support','obstacle','outcome'] as const;
const themes:Record<Thread,{wish:string; fear:string; help:string; difficulty:string; move:string}> = {
  clarity:{
    wish:'a decision you can explain and defend', fear:'making a choice on incomplete information',
    help:'separating what you observed from what you inferred', difficulty:'a missing fact that makes both options look equally plausible',
    move:'Write down the question whose answer would change your mind. Identify one person or document that could settle it.'
  },
  change:{
    wish:'a chance to leave an old arrangement behind', fear:'losing something familiar when circumstances shift',
    help:'remembering how you adjusted the last time plans changed', difficulty:'an old arrangement that no longer fits',
    move:'Sketch the smallest version of the change. Circle one familiar part of your routine that you would like to carry over.'
  },
  discovery:{
    wish:'room to try something unfamiliar', fear:'finding out too late what an unfamiliar situation requires',
    help:'trying a small experiment before committing', difficulty:'a gap between a promising idea and the work of getting started',
    move:'Give yourself ten minutes to try one piece of the idea privately. At the end, note what you want to learn next.'
  },
  care:{
    wish:'a connection in which your needs also have a place', fear:'disappointing someone whose opinion matters to you',
    help:'asking someone what kind of help would be welcome', difficulty:'the pressure to anticipate another person’s needs',
    move:'Complete the sentence “What I could offer right now is…” Give yourself a moment to decide what you would need in return.'
  },
  limits:{
    wish:'more say over what you agree to carry', fear:'being left with more responsibility than you can manage',
    help:'setting a clear stopping point', difficulty:'a commitment with no clear end',
    move:'Write down what a reasonable yes would include. Add one sentence naming what would require a separate conversation.'
  },
  choice:{
    wish:'a choice that fits your own priorities', fear:'closing off a possibility you might want later',
    help:'naming the value you most want to protect', difficulty:'two priorities competing for the same space',
    move:'Finish “Even if I had to give up one benefit, I would still want…” Keep that answer beside you when comparing the possibilities.'
  },
  pace:{
    wish:'a pace you could sustain on an ordinary day', fear:'running out of time or energy before you finish',
    help:'allowing yourself a pause before answering', difficulty:'a pace that leaves little time to reconsider',
    move:'Find a quiet ten-minute window before your next commitment. Use it to check what actually needs an answer today and what can wait.'
  },
  appreciation:{
    wish:'recognition for something you have worked to build', fear:'seeing an important contribution go unnoticed',
    help:'taking stock of what has already worked', difficulty:'a reward that may be hard to recognize or measure',
    move:'Name one result you would still value if nobody else noticed it. Think of the smallest sign that it was starting to happen.'
  }
};
const focusText = {
  general:['a personal decision','Imagine an ordinary day after the decision. Which part of your routine would you want to protect?','Choose one part of the decision you can revisit tomorrow. Give yourself enough time to notice the difference.'],
  love:['a relationship decision','Think of your last conversation. Which words did you hear, and what meaning did you supply yourself?','Try the words privately first. Leave the other person free to give an answer you didn’t expect.'],
  career:['a decision about work','Picture a normal workday after saying yes. What changes in your responsibilities, who can help, and how much control would you have over your time?','Use a real task or an upcoming conversation as your test. Keep any commitments provisional.'],
  money:['a choice about money','Picture the moment just before you feel pressure to spend. What feeling are you hoping the decision will leave you with?','Keep this exercise on paper. You can explore the feeling without buying anything, moving money or disclosing amounts.']
} as const;
const exercises = [
  'Recall the last time you faced a similar choice. Give the part you played then a name. Check whether anyone is asking you to play it again.',
  'Picture the day after getting what you want. Pay attention to the ordinary detail you would enjoy most once the initial excitement wears off.',
  'Give this worry a fair hearing. Put one thing you have actually seen beside a detail that makes the outcome less certain.',
  'Consider what it would take to use this resource. A small, specific request can tell you whether the support you pictured is available.',
  'Describe the difficulty without assigning anyone a motive. A concrete description gives you something you can check before deciding how to respond.',
  'Imagine a week in which the present pattern continues. Then change one condition in that picture. Notice which parts of the outcome still seem likely and which ones depend on the change.'
];
const suits = {
  cups:'feelings and the quality of an exchange',wands:'initiative and the energy to follow through',
  swords:'the way a decision is framed in words',pentacles:'the time, effort and resources behind an idea'
};
const ranks:Record<string,string> = {
  ace:'beginnings',two:'balance',three:'cooperation',four:'stability',five:'friction',
  six:'adjustment',seven:'assessment',eight:'sustained effort',nine:'maturity',ten:'completion'
};
function pattern(cards:Picked[]) {
  const minors=cards.filter(c=>c.id.includes('-of-') && Object.hasOwn(suits,c.id.split('-of-')[1]));
  const options:string[]=[];
  if(minors.length<=3) options.push(`${6-minors.length} Major Arcana cards give this spread a wider perspective. Ask which part of the choice touches a lasting value, then bring it back to one decision you can actually make today.`);
  for(const [suit,subject] of Object.entries(suits)) {
    const count=minors.filter(c=>c.id.endsWith('-of-'+suit)).length;
    if(count>=3) options.push(`${count} cards in ${suit[0].toUpperCase()+suit.slice(1)} draw attention to ${subject}. Compare their positions. Where does the same quality act as an advantage in one place and a strain in another?`);
  }
  const reversed=cards.filter(c=>c.reversed).length;
  if(reversed>=3) options.push(`${reversed} reversed cards invite a check on timing. Choose one of those positions and ask what may already be changing in private, before any result becomes visible to other people.`);
  for(const [rank,subject] of Object.entries(ranks)) {
    const matches=minors.flatMap(c=>c.id.startsWith(rank+'-of-')?[cards.indexOf(c)+1]:[]);
    if(matches.length>=2) {
      options.push(`The matching ranks in positions ${matches[0]} and ${matches[1]} give you a way to compare ${subject} across two suits. Look at what the figures or objects are doing differently in the two pictures.`);
      break;
    }
  }
  // Highlight one strong pattern so a rare combination never crowds the reading.
  return options[0];
}
export function interpretDecision(cards:Picked[],deck:Deck,guides:Record<string,SingleGuide>,focus:TimelineFocus) {
  const faces=cards.map(({id,reversed},i)=>{
    const key=id+':'+(reversed?'reversed':'upright');
    const guide=guides[key], thread=threads[id][reversed?1:0];
    const lead=deck.interpretations[key+':six:'+positions[i]];
    if(!lead || !guide || !thread) throw Error('Missing decision guide');
    return { ...deck.sides[key], key, guide, lead, thread, ...themes[thread] };
  });
  const [self,want,fear,support,obstacle,end]=faces;
  const [subject,lens,practice]=focusText[focus];
  const name=(face:typeof self)=>inSentence(face);
  const start=(face:typeof self)=>inSentence(face,true);
  const notes=faces.map((face,i)=>{
    const area=focus==='general'?null:face.guide[focus];
    return { lead:face.lead, picture:picture(face),
      scene:area ? area.reading+' '+area.practice : face.guide.story,
      application:exercises[i], prompt:i===4 ? 'Which part of the difficulty could you clarify in one conversation?' : face.question };
  });
  const tension=`${start(want)} points toward ${want.wish}. With ${name(fear)} in the fear position, part of the hesitation may come from ${fear.fear}.`;
  const overview=[
    `Start with ${name(self)}. ${self.meaning} For ${subject}, that gives you a useful place to pause. ${lens}`,
    `The turning point lies between ${name(support)} and ${name(obstacle)}. You could start by ${support.help}. ${start(end)} offers a possible direction. ${end.meaning}`,
    moments[focus][obstacle.thread]
  ];
  const connection=[
    `Put ${name(want)} beside ${name(fear)}. ${want.thread===fear.thread?'The same concern appears on both sides of the choice. You may be trying to protect the very thing you want to gain.':'Imagine for a moment that the worry has been addressed. Would the original attraction still be as strong?'} ${want.meaning} Now give the worry a specific condition. Finish “I could welcome this if…” and check whether the last few words describe a need you can express or a guarantee nobody could give.`,
    `${start(obstacle)} highlights ${obstacle.difficulty}. Read ${name(support)} as a resource for that particular difficulty. ${support.meaning} ${support.key.endsWith(':reversed')?'A reversed support card can point to a resource you hesitate to use. Try asking for a smaller version of the help you imagined.':'Try putting that support to work on the smallest piece of the problem. A single attempt will tell you more about its usefulness than a promise of help in principle.'} What becomes easier, and what still needs attention?`,
    `Move from ${name(self)} to ${name(end)}. What changes between the two pictures, and what stays in place? If you keep responding in the same way, which detail in the last image feels familiar? Now picture a second path where ${paths[end.thread][2]}. Identify the first moment when the two paths would look different. That moment gives you a place to test your expectations while you can still change course.`
  ];
  const step=`${obstacle.move} ${practice} Before you try it, write down what you think will happen. Come back tomorrow and record one detail that surprised you. If the obstacle still looks the same, consider what you need to learn before making a bigger commitment.`;
  return {together:tension,action:step,notes,check:obstacle.question,depth:{
    headline:paths[obstacle.thread][0], tension, overview, connection, step, pattern:pattern(cards),
    pairTitles:['Desire and fear','Support and challenge','Your situation and a possible outcome'],
    offer:'Use the six cards you picked to compare two possible paths. Add your question for a personal reading, words to try in a conversation and a seven-day plan.'
  }};
}
