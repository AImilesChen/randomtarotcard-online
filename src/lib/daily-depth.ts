import type { SingleGuide } from './one-card';
import type { Deck } from './content';
import { picture } from './reading-depth.ts';
import guide from '../../content/daily-guide.json' with {type:'json'};

export const modes = ['general','love','work','money'] as const;
export type Mode = typeof modes[number];
type Thread = 'discovery'|'clarity'|'care'|'limits'|'choice'|'pace'|'change'|'appreciation';

// The same image can shift emphasis when reversed. Both mappings are explicit.
const threads:Record<string,[Thread,Thread]> = {
  'the-fool':['discovery','pace'],
  'the-magician':['discovery','clarity'],
  'the-high-priestess':['clarity','clarity'],
  'the-empress':['care','limits'],
  'the-emperor':['pace','limits'],
  'the-hierophant':['choice','discovery'],
  'the-lovers':['choice','limits'],
  'the-chariot':['choice','pace'],
  'strength':['pace','care'],
  'the-hermit':['pace','care'],
  'wheel-of-fortune':['change','pace'],
  'justice':['clarity','clarity'],
  'the-hanged-man':['pace','pace'],
  'death':['change','change'],
  'temperance':['pace','limits'],
  'the-devil':['limits','change'],
  'the-tower':['change','clarity'],
  'the-star':['appreciation','care'],
  'the-moon':['clarity','clarity'],
  'the-sun':['appreciation','appreciation'],
  'judgement':['clarity','care'],
  'the-world':['change','pace'],
  'ace-of-wands':['discovery','pace'],
  'two-of-wands':['choice','clarity'],
  'three-of-wands':['discovery','change'],
  'four-of-wands':['appreciation','care'],
  'five-of-wands':['limits','clarity'],
  'six-of-wands':['appreciation','appreciation'],
  'seven-of-wands':['limits','care'],
  'eight-of-wands':['pace','clarity'],
  'nine-of-wands':['pace','care'],
  'ten-of-wands':['limits','change'],
  'page-of-wands':['discovery','clarity'],
  'knight-of-wands':['discovery','pace'],
  'queen-of-wands':['appreciation','care'],
  'king-of-wands':['limits','pace'],
  'ace-of-cups':['discovery','care'],
  'two-of-cups':['care','limits'],
  'three-of-cups':['appreciation','limits'],
  'four-of-cups':['pace','discovery'],
  'five-of-cups':['care','change'],
  'six-of-cups':['appreciation','clarity'],
  'seven-of-cups':['choice','clarity'],
  'eight-of-cups':['change','choice'],
  'nine-of-cups':['appreciation','limits'],
  'ten-of-cups':['appreciation','limits'],
  'page-of-cups':['discovery','care'],
  'knight-of-cups':['discovery','clarity'],
  'queen-of-cups':['care','limits'],
  'king-of-cups':['care','clarity'],
  'ace-of-swords':['clarity','clarity'],
  'two-of-swords':['choice','clarity'],
  'three-of-swords':['care','change'],
  'four-of-swords':['pace','pace'],
  'five-of-swords':['limits','clarity'],
  'six-of-swords':['change','change'],
  'seven-of-swords':['clarity','clarity'],
  'eight-of-swords':['limits','choice'],
  'nine-of-swords':['care','clarity'],
  'ten-of-swords':['change','care'],
  'page-of-swords':['discovery','clarity'],
  'knight-of-swords':['choice','pace'],
  'queen-of-swords':['clarity','limits'],
  'king-of-swords':['clarity','limits'],
  'ace-of-pentacles':['discovery','pace'],
  'two-of-pentacles':['pace','limits'],
  'three-of-pentacles':['care','limits'],
  'four-of-pentacles':['limits','change'],
  'five-of-pentacles':['care','care'],
  'six-of-pentacles':['care','limits'],
  'seven-of-pentacles':['pace','pace'],
  'eight-of-pentacles':['discovery','pace'],
  'nine-of-pentacles':['appreciation','limits'],
  'ten-of-pentacles':['appreciation','choice'],
  'page-of-pentacles':['discovery','pace'],
  'knight-of-pentacles':['pace','change'],
  'queen-of-pentacles':['care','limits'],
  'king-of-pentacles':['care','limits'],
};

// A concrete moment, a counterexample and an evening question.
type Scene = [string,string,string];
const scenes:Record<Mode,Record<Thread,Scene>> = {
  general:{
    discovery:[
      'On a familiar walk you notice a gate standing open. Usually you hurry past. Today you stop long enough to see a notice about a neighborhood garden. You may never join, yet you find yourself wondering who grows the herbs there. A little curiosity can change the shape of a familiar afternoon.',
      'Interest can turn into an obligation surprisingly quickly. You can enjoy finding out how something works without deciding whether you have room for another commitment.',
      'What held your attention a little longer than usual?'
    ],
    clarity:[
      'An invitation arrives with the words “come by later.” You picture everyone sitting down to dinner. Your friend may have meant a quick visit afterward. A single question about the time can settle something you could spend half the afternoon trying to work out from the tone of the message.',
      'An explanation that arrives quickly can feel convincing simply because it brings relief. Look for one detail you could check before you build a plan around it.',
      'Which detail was different from the one you imagined?'
    ],
    care:[
      'By late afternoon, even choosing what to make for dinner feels like work. Someone asks how they can help. The automatic answer is “I’m fine.” Imagine naming one thing that would actually ease the evening, even something as small as having company while you get started.',
      'The person who usually makes things easier for others can have trouble recognizing their own fatigue. Give a quiet need as much attention as an urgent request.',
      'When did you feel supported, even briefly?'
    ],
    limits:[
      'You start organizing a shared task because you know how to get it done. Halfway through, someone offers a different approach. Before explaining why your method works, ask what the other person needs from the result. You may discover that each of you is solving a slightly different problem.',
      'Notice when being dependable begins to mean being available for every decision. A clear agreement about who handles one small part can make the whole task feel lighter.',
      'What became easier when you left room for someone else’s choice?'
    ],
    choice:[
      'Two plans compete for the same free hour. One sounds exciting when you describe it to a friend. The other is the one you keep picturing when you are alone. Imagine the hour just after each plan ends. What would you be glad to have made time for?',
      'Comparing the best version of one option with the ordinary version of another can tilt a decision. Give both possibilities the same amount of time and energy in your imagination.',
      'What did your choice make room for today?'
    ],
    pace:[
      'A message arrives just as you are finishing something you care about. You start to answer, forget where you were and return to the task ten minutes later. Imagine leaving yourself a single sentence about the next step before changing gears. Notice how it feels to come back.',
      'A full day can make every request feel equally urgent. Check which one actually depends on you now and which could wait until a natural break.',
      'Where did a small change in timing make a difference?'
    ],
    change:[
      'An arrangement you counted on falls through. You notice yourself trying to rebuild exactly the same afternoon in a smaller space. Pause to ask what you most wanted from the original plan. A quiet conversation, for example, may still be possible even if the outing has to wait.',
      'It can take a while to recognize what an old routine gave you. Allow some disappointment before trying to find a replacement for every part of it.',
      'What could you carry forward even though the plan changed?'
    ],
    appreciation:[
      'At the end of a familiar task you reach for the next thing almost automatically. Imagine taking a moment to look back at what is now easier for someone, yourself included. Perhaps a cleared table means there is finally room to sit down together. That small result counts.',
      'A good moment can disappear into a comparison with someone else’s day. Describe the part you enjoyed before thinking about how it might look to anyone else.',
      'What small detail would you like to remember about today?'
    ]
  },
  love:{
    discovery:[
      'Someone tells you about an interest you have never shared. You could move straight to a topic you both know. Instead, imagine asking what first drew them to it. The answer might reveal a side of their humor or patience that rarely comes through in everyday messages.',
      'Curiosity leaves the other person free to share as little as they like. A short reply gives you a place to pause, especially when you are hoping for more.',
      'What surprised you in a conversation, or in your own reaction to it?'
    ],
    clarity:[
      'A shorter reply than usual catches your eye. You read it once as irritation and once as someone writing on a busy train. Both stories fit the same few words. Look back at the actual exchange. Is there a question you need answered, or would it be enough to let the uncertainty sit for a while?',
      'Silence gives very little evidence about another person’s feelings. If you have already invited a reply, leave the next move with them and keep your own plans.',
      'What did you learn from their words, and what remains unknown?'
    ],
    care:[
      'You mention a difficult afternoon and someone immediately starts offering solutions. Their effort may be welcome, yet what you wanted was a few minutes to tell the whole story. Try putting the kind of attention you would appreciate into one sentence, even if you only rehearse it privately.',
      'An act of care can miss its mark when one person has to guess what would help. Leave space for a different answer from the one you expected.',
      'Which gesture helped you feel understood?'
    ],
    limits:[
      'A plan for the weekend is nearly settled before you realize you have agreed to give up the only quiet morning you had. Picture saying, “I’d love to join you after lunch.” The invitation still matters, and your own need for time has a place in the plan too.',
      'Notice whether a quick yes comes with an unspoken hope that the other person will recognize your sacrifice. A clear limit can save you both that guesswork.',
      'Where did you feel free to express a preference?'
    ],
    choice:[
      'You are deciding whether to suggest another outing. One part of you remembers how easy the conversation felt. Another wonders who has been making the plans. Write down one thing you enjoyed and one sign of effort you saw from the other person. Each answers a different question.',
      'A wish for closeness can make a possibility feel like a promise. Only consider further contact when it is welcome, and respect an unanswered invitation or a request for distance.',
      'Which observation helped you understand what you want next?'
    ],
    pace:[
      'Imagine starting an important conversation five minutes before someone has to leave. Even a warm response could feel rushed. Think about how the same opening might sound during a quiet walk, when both people have room to finish a sentence and ask something in return.',
      'There is a difference between taking time and leaving someone guessing. If a conversation is welcome, a clear time to revisit it can make a pause easier.',
      'When did you feel able to speak at your own pace?'
    ],
    change:[
      'A familiar evening ritual has quietly faded. You may miss the sense of being expected somewhere more than the routine itself. Recall one small part that used to help you feel connected. Consider how you might make space for that feeling today, on your own or with someone you trust.',
      'A good memory can become especially vivid when the present feels unsettled. Hold it alongside an ordinary memory before deciding what you want to repeat.',
      'Which part of an old routine still feels kind to you?'
    ],
    appreciation:[
      'Someone remembers a detail you mentioned in passing. You almost move past it, then notice how good it felt to be remembered. Think about the exact part of the gesture that mattered. “You asked about the interview before I brought it up” says more than a general thank-you.',
      'Allow a warm moment to be valuable on its own. It can tell you what you enjoy without settling the larger question of where a relationship is going.',
      'What ordinary sign of affection did you notice today?'
    ]
  },
  work:{
    discovery:[
      'A teammate shows you a shortcut they use for a familiar task. Before changing your whole routine, try it on an old example where you already know the result. Watch which part feels easier and which detail you still want to check by hand. That difference gives you a useful question to ask.',
      'The first attempt can feel slow simply because you are learning where everything is. Compare the steps you understand with the ones you would have to repeat from memory.',
      'What would you try a second time, and what would you change?'
    ],
    clarity:[
      'Someone asks for a “quick update.” You start outlining everything that happened this week. Imagine asking which decision the update needs to support. If the answer is whether a deadline can move, the most helpful thing might be a single dependency and the date you expect to hear back.',
      'A polished answer can hide an uncertain assumption. Mark the one part of the update that still needs confirmation and say when you expect to know more.',
      'Which question made the assignment clearer?'
    ],
    care:[
      'A colleague goes quiet halfway through a busy morning. You might be tempted to pick up their unfinished work. Imagine checking what would actually help first. Perhaps they need a missing file, someone to listen for five minutes or simply the space to finish without another interruption.',
      'Helping can quietly turn into taking responsibility for an outcome you cannot control. Name what you can offer and when you need to return to your own work.',
      'Where did a small amount of support make a task easier?'
    ],
    limits:[
      'A colleague brings you a draft organized differently from the one you had in mind. You reach for the keyboard to move the headings. Before doing that, ask which question the reader needs answered first. Their layout might serve that reader better, even if it takes you a moment to find your way around it.',
      'Watch for the moment when “this has to be correct” turns into “this has to be done my way.” Name the requirement you can explain to someone else. Leave the remaining choices open where you can.',
      'What happened when you let someone else choose the method?'
    ],
    choice:[
      'Two requests arrive before lunch. One is interesting and the other would unblock someone who has been waiting since yesterday. Instead of silently promising both, describe the order you are considering and the consequence of that order. A detail about someone else’s timeline could change how you set up the afternoon.',
      'The most visible request can overshadow the one with the greater effect on others. Ask who needs the result next and what they can do once they have it.',
      'What did the order you chose make possible for another person?'
    ],
    pace:[
      'You have a short stretch of uninterrupted time. It would be easy to fill it with small replies and leave the difficult paragraph for later. Picture writing a rough version of that paragraph first. Even a clumsy sentence can show you exactly which piece of information you still need.',
      'Watch how many times you restart the same task. Sometimes the tiring part is remembering where you left off each time a new request comes in.',
      'Which part of your work benefited from a little uninterrupted time?'
    ],
    change:[
      'Halfway through a task, the brief changes. The first impulse may be to start over. Before you do, mark what still answers the new question, what needs a small adjustment and what can be set aside. You may have more usable work in front of you than you thought.',
      'Time already spent can make an old approach hard to release. Describe what the next person needs from the result now, even if that has changed since yesterday.',
      'Which piece of your earlier effort was still useful after the change?'
    ],
    appreciation:[
      'A difficult handoff goes smoothly enough that nobody mentions it. Think back to the detail that made the difference. Did someone organize the files, notice a missing step or make a quiet introduction? Naming the contribution makes it easier for the next person to repeat what worked.',
      'A visible finish can hide the patient work that made it possible. Include your own part when you give credit, even if it happened well before the final result.',
      'What contribution would you like to remember the next time you do this work?'
    ]
  },
  money:{
    discovery:[
      'A demonstration makes a new gadget look irresistible. Picture the last time you actually did the task it promises to simplify. Where were you standing? What did you already have within reach? Replay the task with the new feature in place and see at which moment the experience would feel different.',
      'The pleasure of discovering a clever idea can be enjoyable in its own right. Give yourself time to notice whether it is the idea or the everyday use that interests you.',
      'Which detail stayed interesting once the novelty wore off?'
    ],
    clarity:[
      'A list of features catches your attention. One sounds familiar, another is hard to picture and a third reminds you of a project you hope to start someday. Describe the last time you used anything similar. Notice which details belong to a real memory and which belong to a hoped-for afternoon.',
      'A precise description can make an imagined routine feel surprisingly real. Give an ordinary week the same attention you gave the example in the demonstration.',
      'What did you remember using, and what did you only imagine using?'
    ],
    care:[
      'After a long day, a familiar treat comes to mind. Picture the first moment of comfort. It might be the warmth in your hands, the quiet seat by a window or the relief of having a few minutes when nobody needs an answer. Each gives a different meaning to the word “treat.”',
      'Be gentle with yourself when you describe the feeling. Calling a preference silly can make it much harder to understand what the moment did for you.',
      'When did your mood start to shift, and what was happening around you?'
    ],
    limits:[
      'Friends are discussing a celebration and you find yourself volunteering for several tasks. Imagine the part you would most enjoy even if no one knew you had organized it. Perhaps putting together a playlist feels personal, while coordinating every detail of the evening feels like an expectation you inherited.',
      'The wish to be generous can make it difficult to hear a quieter preference. Notice which parts someone actually requested and which ones you assumed you had to provide.',
      'Which part of giving felt freely chosen today?'
    ],
    choice:[
      'Imagine two versions of a familiar item. One has more features and the other is easier to carry. Now picture the last ordinary day you used something like it. Walk through that day in your mind from getting ready to putting everything away. Which difference would you have noticed first?',
      'A rare occasion can be much more vivid than a normal day. Let both versions of the experience into the picture before describing what matters most to you.',
      'Which quality mattered in both the ordinary and the unusual version of your day?'
    ],
    pace:[
      'The words “ends tonight” appear next to something you had barely noticed a moment ago. Look away and try describing the item without mentioning the time. You might remember a color or a useful detail. You might remember only the feeling of having to decide before the clock runs out.',
      'The relief of ending a decision can feel similar to getting something you wanted. See whether you can distinguish those two feelings in a past experience.',
      'What stayed appealing when you took the deadline out of the picture?'
    ],
    change:[
      'Your usual stop on the way home used to fit neatly between two errands. Now the route has changed, yet you still picture taking that detour. Think back to the reason the stop became familiar. Maybe you enjoyed a friendly face, a predictable choice or a few minutes to gather yourself.',
      'A routine can keep its emotional value long after its practical purpose changes. Give both sides a name before deciding what the memory means to you.',
      'What did the old routine give you that you still appreciate?'
    ],
    appreciation:[
      'Think of something you already have that made an ordinary task easier today. It might be a pen that writes smoothly, a chair in a patch of sunlight or a bag with a pocket in just the right place. Describe the small frustration you no longer have to think about.',
      'Some pleasures are easy to miss because they are so familiar. A useful comparison is how the same task felt the last time that everyday detail was missing.',
      'Which familiar detail would you miss most if it were absent tomorrow?'
    ]
  }
};

const perspective:Record<Mode,[string,string,string,string]> = {
  general:[
    'Choose one ordinary moment you expect to happen today. Look at the part of it you usually handle on autopilot. Where could you make a little more room for a different response?',
    'Notice the first moment you have a choice about how to respond. If the day is already winding down, replay a moment you remember and try a different response in your imagination.',
    'Recall one detail you could have seen or heard. A moment that went differently from the reading is just as worth recording as one that seemed to fit.',
    'In your day'
  ],
  love:[
    'Think of an exchange that stayed with you, even if it lasted a few seconds. Hold on to the exact words you heard and the feeling they brought up. Those are two different kinds of information.',
    'Try this privately first. If a conversation would be welcome, give the other person room to answer in their own time. Respect any request for space, including your own.',
    'Write one sentence about what you noticed in yourself. Leave the other person’s motives open unless they told you directly how they felt.',
    'In your relationships'
  ],
  work:[
    'Pick one task that involves a handoff, a decision or someone waiting on your answer. Picture the moment when your part ends and the next person takes over. What would they need to know?',
    'Make the first attempt small enough to try before your next break. If you are away from work, use a recent example and rehearse what you could say next time.',
    'Bring one specific exchange to mind. Record a detail about the result you could check with someone who was there, then add what you would try differently.',
    'At work'
  ],
  money:[
    'Think of a small choice you remember making recently. What caught your attention first? The appeal of a particular object, the mood you were in and the people around you may each tell a different story.',
    'Use a memory or something you already have nearby. You can try the whole exercise without opening a shopping app, sharing amounts or spending anything.',
    'Keep the note about your experience. A word for how you felt before the choice and one for how you felt afterward can be more revealing than the price.',
    'In everyday spending'
  ]
};

const experiments:Record<Thread,string> = {
  discovery:'Think of one small thing you could learn by trying it for ten minutes. Decide in advance what would make you curious enough to continue. At the end, name one surprise, including anything that felt surprisingly dull. That small piece of information gives you a better starting point tomorrow than a whole day spent imagining how the experience might go.',
  clarity:'Try finishing two sentences on paper. “What I saw or heard was …” and “The story I told myself was …” Read the second sentence again and think of one other explanation that fits the first. If you have a chance to ask a question today, aim it at the gap between those two explanations. Notice what you still cannot know.',
  care:'Find a moment when you are about to make something easier for someone. Ask what would actually help, and give them time to answer. You can try this on your own too. Think of what you would offer a friend with your schedule today. Which part of that kindness could you realistically give yourself before the day is over?',
  limits:'Before taking on the next request, look at the time you have left today. What would you need to move to make room for it? Say that trade aloud, even if only to yourself. Try offering the part you can comfortably finish and leaving the rest open. Notice whether naming the limit changes how willing you feel to help.',
  choice:'Imagine explaining two possible choices to a friend tomorrow morning. For each one, finish “I am glad I did it because …” and “The awkward part was …” Which awkward part would you be willing to handle? If both sound like too much for today, decide what one piece of information would make the comparison easier when you return to it.',
  pace:'Give one ordinary task two different speeds. Start at your usual pace, then slow down for a minute or two. Notice the first detail that comes into focus. If you were already moving slowly, try setting a short timer and making a first pass. Which pace helped you see the next step, and which one made it harder to think?',
  change:'Take something you expected to happen today and imagine it arriving an hour late. Which part of your plan could still work? Give that part a little attention now. If the day goes exactly as planned, look back at what you made room for. You may find a useful bit of flexibility to carry into another busy day.',
  appreciation:'Recall an ordinary thing that went smoothly today. Trace it back to one choice someone made earlier, perhaps laying something out in advance or leaving enough time to listen. If you were that person, name the bit of preparation worth repeating. If someone else helped, try thanking them for the exact detail that made your day a little easier.'
};

export function dailyDepth(key:string, mode:Mode, deck:Deck, single:SingleGuide) {
  const [id,side]=key.split(':');
  const face=deck.sides[key];
  const track=threads[id][side==='upright'?0:1];
  const today=guide[key as keyof typeof guide];
  const focus=mode==='general'?undefined:single[mode==='work'?'career':mode];
  const [intro,practice,reflection,title]=perspective[mode];
  const [example,caution,evening]=scenes[mode][track];
  const king=key==='king-of-pentacles:reversed';
  const work=king && mode==='work';
  const headline=work?'Give someone room to do good work their own way.':focus?.reading ?? face.meaning;
  const action=work?'For one task today, agree on what a good result looks like and let the person doing the work choose the method.':focus?.practice ?? deck.daily[key];
  const opening=work?'You might be tempted to step in because you know how much effort went into getting a process right. Take a moment to ask what could actually go wrong if someone tried another approach. A risk you can name is much easier to discuss than a general feeling that you ought to take over.':picture({key,name:face.name});
  return {
    title, headline, action,
    opening, setup:intro,
    story:work?picture({key,name:face.name})+' '+single.story:single.story,
    scene:example, caution, practice,
    experiment:work?'Try leaving one comment on the draft instead of editing it. You could write, “The reader needs to know who approves this by Friday. Where would you put that?” Then give your colleague a chance to revise it. When you see the next version, check whether the reader can find the answer before you compare the layout with your own.':experiments[track],
    observation:single.picture, study:single.pictureQuestion,
    question:face.question,
    evening:mode==='general' && !king?today.evening:evening, reflection,
    // Connect the original daily exercise to the evening prompt only when both use that setting.
    detail:mode==='general' && !king?today.context:''
  };
}
export type DailyDepth = ReturnType<typeof dailyDepth>;
