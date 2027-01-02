import type { LoveTopic } from './love-focus';
import type { validateLove } from './love';
import type { ThemeReadings } from './model';
import { inSentence, picture, type BaseReading, type Card, type Depth } from './reading-depth.ts';

type Context = ReturnType<typeof validateLove>;
type Lens = Context[string][0];
type Scene = {
  headline:string; story:string; examples:[string,string,string]; practice:[string,string,string];
  connection:string; check:string; offer:string;
};

const scenes: Record<LoveTopic | 'general', Scene> = {
  dating: {
    headline:'A second look at a quiet spark',
    story:'Imagine coming home from a first walk. You remember how easily you talked about music, then catch yourself counting how many times they looked at their phone. Which memory are you using to decide how the whole evening went?',
    examples:[
      '“I didn’t feel butterflies. But when they mentioned the song they played all summer, I wanted to hear the story behind it.” Curiosity can be a small, very specific reason to stay open.',
      'Imagine you worked up the courage to suggest a walk. They had to cancel, then offered Saturday morning. It took you a day to feel ready to reply. Both people contributed to that plan.',
      '“How did the audition go?” A question like this picks up a thread from your last conversation. A pause after the answer also gives them a chance to ask about you.'
    ],
    practice:[
      'Replay the part of the date you would happily repeat even if it led nowhere. Recall how your body felt before you started wondering whether they liked you back.',
      'Trace who offered an idea, who made time for it and who followed through. Leave room for different ways of showing interest, including the effort it takes to be honest about a limit.',
      'If another meeting would feel welcome on both sides, choose a gesture you could offer freely. Think about how you would spend the evening if the answer were no.'
    ],
    connection:'For example, “I’d like another walk” tells you something about your interest. “They suggested a time and showed up” tells you something about participation. It takes both kinds of evidence to decide how much effort feels right for another meeting.',
    check:'If you stopped carrying the conversation for a moment, what would you be curious to hear from them?',
    offer:'Add your question to compare two ways to handle the next invitation. Use the same three cards to plan a week that leaves room for a clear yes or no.'
  },
  thoughts: {
    headline:'What did their message actually tell you?',
    story:'Suppose a message arrives after several quiet days. They remember the name of a book you mentioned. The detail feels intimate, yet the question of when you might meet again is still open. Both observations deserve a place in your reading.',
    examples:[
      '“They remembered my book” might feel especially moving if you have been wishing someone would pay attention to small things. That reaction gives you information about what matters to you.',
      'A warm “we should do that sometime” and a week without a plan can sit side by side. A friendly intention, a crowded week and uncertainty could all fit the same exchange.',
      'One small piece of evidence might be what happens after a change of plans. Do they offer another day, ask what works for you or let the subject rest?'
    ],
    practice:[
      'Put the reply you wish you had received into your own words. Circle the part that would feel most reassuring. See whether you can name the need underneath it without assigning them a motive.',
      'Retell the last conversation using only words and actions a bystander could have noticed. Listen for the point where you start explaining why the other person behaved that way.',
      'Decide which question could be answered by watching what happens naturally. If you already asked and received no answer, leave the next move with them. You can keep your own plans.'
    ],
    connection:'Consider the difference between “They sent a song we talked about” and “They want to see me again.” The first gives you a shared interest to enjoy today. The second needs an answer only they can give. You can appreciate the song while leaving that question open.',
    check:'Which part of your impression would you feel confident describing without using the word “probably”?',
    offer:'Bring a question about an exchange you keep replaying. Compare two responses you control and map out what to notice over the next seven days.'
  },
  partners: {
    headline:'What would a shared future look like on Wednesday?',
    story:'Two people can both want “more time together” and picture completely different evenings. One imagines cooking side by side. The other imagines sitting down after dinner with the phones away. That difference gives you somewhere concrete to begin.',
    examples:[
      '“I miss eating together” might mean “I want to hear about your day while I still have energy to listen.” The second sentence makes the sort of closeness you want easier to recognize.',
      'One person suggests a weekly date and waits for the other to choose a night. The other thinks the person who suggested it will make the plan. A good idea quietly disappears.',
      'A first milestone could be as ordinary as agreeing to take turns choosing a quiet evening. The useful detail is what you both do when one of those evenings gets interrupted.'
    ],
    practice:[
      'Picture the next week going especially well. Pick a ten-minute part of it and describe what each person would be doing. Give your partner the chance to describe a different picture.',
      'Follow a shared plan from the first suggestion to the day it happens. Mark the handoff where one person usually has to guess what the other expects. Consider how you could make that handoff clearer.',
      'Give a small experiment a beginning and an end that both of you can agree to. Decide when you could compare experiences and how either person could ask to change the arrangement.'
    ],
    connection:'“Let’s spend more time together” becomes easier to try as “Could we cook on Wednesday and see how the evening feels?” If planning dinner turns out to be the tiring part, a quiet walk might meet the same need. That discovery is useful even if the first plan changes.',
    check:'What could each person notice at the end of the week that would tell you the change helped?',
    offer:'Compare two ways to bring up a shared decision. Add your question for a seven-day plan with language you can adapt to a real conversation.'
  },
  single: {
    headline:'Where can someone meet the everyday you?',
    story:'Picture a room where you already have a reason to be there. You might spend the first evening talking about a recipe or learning to fix a bike. Notice what changes when you have something to enjoy even if you leave on your own.',
    examples:[
      '“I want someone adventurous” might turn out to mean “I love hearing someone get excited about a place I’ve never been.” That quality can show up in an ordinary neighborhood conversation.',
      'At the end of a class you might hurry home because nobody introduced themselves. Looking back, you remember that you also put your headphones on as soon as the class finished.',
      'A familiar place can offer a second opening. “Did that bread recipe work out?” leaves the other person free to share a story or get on with their day.'
    ],
    practice:[
      'Recall a recent moment when you felt most like yourself in company. Describe the setting, the pace and the sort of conversation that made it easy to stay. Keep one of those details.',
      'Think of the last time you left a gathering early. Separate the part that protected your comfort from the part you might like to try differently on a better day.',
      'Imagine an introduction that feels natural in a place you already visit. Give yourself an easy way to end the conversation and a reason to enjoy the rest of your time there.'
    ],
    connection:'A weekly drawing group offers two chances to learn something. You can see whether you enjoy how people talk to one another, and whether you like who you get to be in that room. Either observation can guide your next choice of setting.',
    check:'Would you still be glad you went if the only thing you came home with was a good story?',
    offer:'Use your three cards to compare two ways of meeting people and build a week of small, low-pressure opportunities that suit your pace.'
  },
  feelings: {
    headline:'Which small sign of closeness has changed?',
    story:'Imagine the long calls have gradually turned into short practical messages. Meanwhile someone still checks that you got home safely. It can be hard to explain why you feel lonely when a familiar form of care is still there.',
    examples:[
      '“They picked up what I needed on the way home, but I missed the ten minutes when we used to sit in the kitchen together.” Gratitude and longing can share an evening.',
      'Two tired people may each be waiting for the other to start a real conversation. From either chair, the quiet can look like a lack of interest.',
      '“I miss hearing the funny part of your day. Would you like some company while you make tea?” A small request gives the other person something specific to respond to.'
    ],
    practice:[
      'Recall one ordinary exchange that used to leave you feeling seen. Follow it from the first gesture to the way you responded. Identify the part that you would most like to experience again.',
      'Compare two evenings with similar demands on your time. Look at how each person tried to connect and what happened next. Allow for tiredness and the possibility that you missed a quiet invitation.',
      'Choose a calm moment when a conversation feels safe and welcome. Think of a request with enough space for the other person to describe their experience, including a different way of reconnecting.'
    ],
    connection:'If a quiet meal feels lonely but a shared errand feels warm, ask what the errand makes possible. Perhaps walking side by side takes the pressure off finding something to say. That gives you a detail to discuss without deciding what your partner feels for them.',
    check:'When you describe what you miss, is there space for both of you to say how things have changed?',
    offer:'Add a question about feeling close again. Explore two ways to express a need and try one small change at a time over seven days.'
  },
  repair: {
    headline:'What would have to change a second time around?',
    story:'A favorite memory can return with extraordinary clarity. The ordinary difficulty that followed it may take longer to remember. Put the two scenes next to each other before deciding what you want to carry forward.',
    examples:[
      'You might miss the person who knew exactly how you took your tea. You might also miss the feeling of being known without having to explain yourself at the end of a tiring day.',
      'A canceled plan ended in an apology, then the same thing happened twice more. In a private account of that month, give as much space to the repeated experience as to the apology.',
      '“Things would be different” becomes easier to evaluate as “When a plan changes, I hear about it early enough to make my own arrangements.” That is a standard you can keep privately.'
    ],
    practice:[
      'Write about the best part of an ordinary day you remember together. Name the feeling it gave you and one way you could make room for that feeling independently this week.',
      'Pick a difficult moment and follow it into the following week. What changed once the immediate tension passed? Separate what someone hoped to do from what you actually experienced over time.',
      'Imagine a future relationship in which an old difficulty is handled with care. Describe the behavior you would need to see repeatedly. Keep this exercise private and respect any request for distance.'
    ],
    connection:'If you miss laughing together but remember being left waiting, both memories count. Humor may be a quality you still want in a relationship. Dependable plans may be a condition for feeling safe in one. Missing the first does not require giving up the second.',
    check:'What evidence would you need over time, even if you never revisit this relationship?',
    offer:'Consider two ways to care for what you miss while protecting your boundaries. A private seven-day plan can stay entirely on your side of the relationship.'
  },
  contact: {
    headline:'Could the message wait for an answer?',
    story:'Imagine typing “How are you?” and then checking the screen before you have even decided to send it. The words are casual. The answer you hope for might carry more weight than those three words suggest.',
    examples:[
      '“I saw something you would find funny” and “I want to know if you still think of me” could lead to the same draft. Only one of those wishes ends when the joke is shared.',
      'A conversation that ended with a question for you leaves a different opening from a message that is still unanswered. The ending matters more than how friendly the first line sounded.',
      'Imagine leaving the message in drafts while you go for a walk. On returning, you may find you want a conversation, or you may find you wanted the waiting to end.'
    ],
    practice:[
      'Write a private sentence beginning with “If they replied right away, I would feel…” Name the feeling at the end and one way to give yourself a little of it today.',
      'Read the last exchange once in order. Find the last clear invitation, refusal or request for space. Give a stated boundary more weight than the tone you remember from an earlier conversation.',
      'Explore the idea on paper only. Make a plan for the next hour that works without a reply. If contact is unwelcome or an invitation is unanswered, leave the message unsent.'
    ],
    connection:'A useful test is to imagine the draft arriving when the other person is busy. Would you still feel comfortable with the words tomorrow if there were no reply? If your relief depends on an immediate response, the need for reassurance deserves attention first.',
    check:'What would help you feel settled this evening without asking someone else for an answer?',
    offer:'Bring the question behind your draft. Compare two ways to meet that need over the next week while respecting silence and any request for space.'
  },
  breakup: {
    headline:'Give the hardest hour a different shape',
    story:'Sometimes it is the walk home that catches you. For months that was when you called someone, and now the street feels unusually quiet. Missing a daily ritual can be one part of missing a person.',
    examples:[
      '“I miss having someone to tell the tiny things to.” A voice note you keep for yourself or a walk with a willing friend can give those details somewhere to go.',
      'You open a photo to remember a good afternoon and find yourself scrolling through the entire month. The first minute brings warmth. The next twenty leave you feeling far away from today.',
      'A different route home might take you past a garden you like. For a few minutes, there is a detail to notice that belongs only to your present day.'
    ],
    practice:[
      'Find the time of day when the absence feels most noticeable. Describe the smallest comfort that would help you through that stretch. Make it something you can choose without involving your former partner.',
      'Recall a recent reminder and notice how you felt just before it appeared. Mark the point where remembering stopped feeling kind. You can choose to pause there the next time.',
      'Try the idea privately, with no need to contact anyone. Choose something small enough for a day when your energy is low. Let the first attempt count even if you still feel sad afterward.'
    ],
    connection:'Missing an evening call and wanting to reopen a relationship are different experiences. Try giving the empty hour a familiar sound, like a favorite album. Notice whether companionship, routine or a particular memory feels most absent once the silence changes.',
    check:'What gave you even a few minutes of ease without asking you to hurry through the loss?',
    offer:'Explore two ways to handle a difficult reminder. Turn your three cards into a gentle plan for the next seven days, with no need to reconnect.'
  },
  general: {
    headline:'Which moment tells you the most about connection?',
    story:'Think of a conversation that stayed with you after it ended. Recall where you were, what the other person actually said and the first thing you wanted to say in return. Those details can give the three cards a common thread.',
    examples:[
      'A friend offers a solution when you had hoped to be heard. You appreciate the idea, yet the part that stays with you is how quickly the conversation moved past your experience.',
      '“Whatever you want” can be generous on one evening and exhausting by the fifth. Looking at a few exchanges together can reveal what a single sentence leaves out.',
      'A small change might be writing down your answer before hearing anyone else’s preference. Notice whether it becomes easier to recognize your own voice in the conversation.'
    ],
    practice:[
      'Choose one detail from a moment when you felt understood. Picture the gesture that made a difference and name the quality you would like to experience more often in a close relationship.',
      'Compare a recent exchange with an earlier one that went differently. Find the moment where the two stories began to diverge and describe the choice that was available to you then.',
      'Rehearse one small change privately. Think of a setting where it would feel safe and welcome, and allow both people the freedom to decide whether to continue the exchange.'
    ],
    connection:'“I wanted to finish my story” is a clue about a need. “I stopped speaking as soon as advice arrived” is a clue about a habit. Putting them together opens a new possibility, such as asking for a few minutes to talk something through.',
    check:'What would you like to understand about your own response the next time a similar moment comes up?',
    offer:'Add a relationship question if you wish. Compare two responses to a moment that matters to you and build a practical seven-day plan around these three cards.'
  }
};

// A lens is a short, observable detail, never a claim about another person’s thoughts.
const lenses:Record<Lens,[string,string]> = {
  open:['curiosity','which question still interests you when you take the pressure off finding an answer'],
  pace:['timing','how your interest changes once the pressure to respond right away has passed'],
  voice:['self-expression','which part of your experience you would most like to put into your own words'],
  trust:['reliability','whether the small things you counted on actually happened when you expected them to'],
  clarity:['clarity','where the words you remember end and the meaning you gave them begins'],
  care:['care','which small gesture helped you feel noticed when the day was especially demanding'],
  balance:['reciprocity','who made room for a change of plans and what that adjustment involved'],
  values:['shared priorities','what the way you spent your time says about the things you value'],
  space:['independence','how you felt when you had an uninterrupted stretch of time to yourself'],
  repair:['repair','what changed in the days after a misunderstanding, once the immediate tension had passed'],
  limits:['boundaries','where you felt comfortable saying yes and where you wanted a little more choice'],
  change:['change','which part of the familiar routine still suits the person you are today'],
  hope:['hope','which possibility feels a little easier to imagine than it did a few weeks ago'],
  joy:['enjoyment','what you would happily do again even if the moment led nowhere else']
};

export function loveDepth(cards:Card[], context:Context, theme:ThemeReadings, base:BaseReading, area:LoveTopic|'general'='general') {
  const scene = scenes[area];
  const rows = cards.map(card => context[card.key]);
  const [first,second,last] = rows.map(r=>r[0]);
  const a = inSentence(cards[0],true), b = inSentence(cards[1]), c = inSentence(cards[2],true);
  const privateStep = area==='breakup' || area==='repair' || area==='contact';
  const notes = base.notes.map((note,i)=>{
    const row = rows[i];
    const lead = privateStep && i===2
      ? 'Imagine '+row[3]+' in a future connection where both people welcome it. You can learn from the picture without acting on it today.'
      : privateStep && i===0 ? 'Looking back, you may recognize a wish for '+row[1]+'. Give that wish a place in your own life today.'
      : theme[cards[i].key][i];
    const lens = lenses[row[0]][1];
    const application = [ 'Pay particular attention to ', 'To see whether this pattern fits, consider ', 'As you decide how far to take it, notice ' ][i] + lens + '.';
    return {lead, picture:picture(cards[i]), scene:scene.examples[i], application:scene.practice[i]+' '+application, prompt:note.prompt};
  });
  const pair = first===second
    ? a+' and '+b+' both bring up '+lenses[first][0]+'. Read them from opposite sides of one exchange. What did you hope would happen, and what did you find yourself doing while you waited?'
    : a+' highlights '+lenses[first][0]+'. Now read '+b+' beside it. Imagine a moment when you catch yourself '+rows[1][2]+'. Does that habit give you what you were hoping for, or does it make the need behind the first card harder to express?';
  const close = c+(last===first || last===second ? ' returns to '+lenses[last][0]+' with a practical test.' : ' offers a different angle through '+lenses[last][0]+'.')+
    (privateStep ? ' Picture a future in which both people have a choice about contact. What would '+rows[2][3]+' look like if you could take all the time you needed? Keep that picture for yourself.'
      : ' Imagine '+rows[2][3]+' the next time you recognize the pattern in the second card. What would you be able to see about your own response that you might otherwise miss?');
  const depth:Depth = {
    headline:scene.headline, tension:base.opening ?? 'Start with what you need, then look at the habit that shapes how you ask for it.',
    overview:[scene.story,base.together], connection:[pair,scene.connection,close],
    step:base.action, offer:scene.offer,
  };
  const followUps = base.followUps ?? [
    ['What do I need?', rows[0][4]+' How would you describe the part you want more of?'],
    ['What should I notice?', rows[1][4]+' What changes when you picture the same exchange from your own point of view?'],
    ['What could I try?', rows[2][4]+' Which part feels possible for you this week?']
  ];
  return {...base, notes, depth, followUps, check:scene.check};
}
