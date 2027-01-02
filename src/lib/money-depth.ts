import topics from '../../content/money-topics.json' with {type:'json'};
import type { validateMoney } from './money';
import { inSentence, picture, type BaseReading, type Card, type Depth } from './reading-depth.ts';

type Context = ReturnType<typeof validateMoney>;
type Lens = Context[string][0];
type Scene = {headline:string; story:string; practice:[string,string,string]; example:string};

const scenes:Record<keyof typeof topics|'general',Scene> = {
  impulse:{
    headline:'When did “I like it” become “right now”?',
    story:'Imagine seeing a jacket in a color you love. You look at the cuffs and picture wearing it on a walk. Then a small message appears saying the size is nearly gone. Suddenly it is difficult to remember what the cuffs looked like.',
    practice:[
      'Rewind the moment to the first thing that caught your eye. Try to describe the texture, shape or purpose you noticed before any sense of urgency arrived. What changed in the next few seconds?',
      'Picture the decision already behind you. Follow the feeling of relief for a moment. Was the hardest part imagining the item disappearing, or having to keep making up your mind?',
      'Imagine telling a friend about it while the screen is out of sight. Let them ask what you liked. Pay attention to the first detail you can describe clearly from memory.'
    ],
    example:'“I loved the green lining” and “I wanted to stop wondering whether it would disappear” describe two different rewards. In the jacket example, imagine every size still available tomorrow. See which of those two rewards you can still picture.'
  },
  mood:{
    headline:'The moment comfort begins',
    story:'Imagine stepping into a familiar café after a day of answering questions. Your shoulders drop as you settle into the corner seat. The cup is still on the counter. That little gap gives you a chance to notice what began to help.',
    practice:[
      'Replay the last five minutes before the idea of a treat appeared. Describe what you were doing, how much noise was around you and whether anyone was waiting for something from you.',
      'Move one detail of the scene in your imagination. Keep the same drink and picture a crowded train instead of the quiet corner. Notice which part of the comfort comes along with you.',
      'Choose one feature you can recreate with what you already have. Try the same quiet seat, a familiar sound or a few minutes with your phone face down. Pay attention to the first physical change.'
    ],
    example:'You might find that the warmth of a mug matters on one day and the chance to sit undisturbed matters on another. That gives you two different words for “a treat” and a way to recognize what you were hoping the moment would provide.'
  },
  saving:{
    headline:'What would the goal give you time to do?',
    story:'A photograph on the wall shows the coast you hope to visit, but the part you keep imagining is a slow breakfast with a friend you rarely see. That detail gives the goal a meaning you can return to.',
    practice:[
      'Take the postcard version of the goal and zoom in on an ordinary minute. Who is there, what do you hear and what can you finally do at your own pace? Keep the detail that feels most like you.',
      'Think of an evening when you had no energy to picture that future. Name what felt more vivid right then. Give that immediate wish the same sympathetic hearing you gave the longer plan.',
      'Pair one detail of your imagined day with something already in your week. A familiar tune or the first cup of tea can bring the reason back to mind without turning it into another task.'
    ],
    example:'Suppose the travel photo stays on the wall for months until it becomes part of the furniture. The words “a long breakfast with Jo” might bring the goal back to life. If you remember the conversation more clearly than the coast, connection may be what keeps you interested.'
  },
  friends:{
    headline:'Which part of the invitation is your yes?',
    story:'Imagine the group chat filling up with plans for dinner, a concert and a late ride home. The part you were looking forward to was catching up with someone you have hardly seen. There is a difference between wanting the company and wanting the whole evening.',
    practice:[
      'Read the invitation in your mind before the first enthusiastic reply arrived. Notice whether you were picturing a person, an activity or the relief of having a place in the group.',
      'Write two short lines for yourself. In the first, describe the part you genuinely want to join. In the second, describe what would make the rest difficult. Give each line equal space.',
      'Try your reply out loud in the tone you would use with a close friend. Listen for whether the invitation to connect is as easy to hear as the boundary you want to keep.'
    ],
    example:'Compare “I’m sorry, I can’t do everything” with “I’d love to hear about your trip over dinner. I’ll head home before the show.” The second version gives the group a clear picture of where to include you without asking anyone to guess at your reasons.'
  },
  subscriptions:{
    headline:'The service you use and the one you imagine',
    story:'Suppose you picture yourself spending Sunday exploring a whole library of classes. On Tuesday morning, the ten-minute lesson you know by heart is the only one you open. There may be real pleasure in both the choice and the familiarity.',
    practice:[
      'Reconstruct one recent visit from memory. Picture the first thing you opened, the point when you were most engaged and the moment you put it down. Which detail comes back most easily?',
      'Imagine showing the service to a friend. Notice which features you would demonstrate from memory and which you would have to search for. Curiosity about the second group can be genuine even when time is scarce.',
      'Take one feature you have been meaning to explore. Place it between two things you actually did last week. Notice the time, energy and attention that would have been available in that gap.'
    ],
    example:'“I repeat the short lesson because I know I can finish it before the bus comes” explains a real pleasure. “I like knowing a longer class is there for a rainy Sunday” describes a different one. You can recognize both without treating them as the same experience.'
  },
  everyday:{
    headline:'What does this routine take off your mind?',
    story:'Imagine getting off the train late. You already know the familiar menu by heart. For a few minutes you can stop deciding things. On a quiet Saturday, that same menu might hold very little appeal. What else is different between those two days?',
    practice:[
      'Start one moment earlier than usual. Recall where you were, what you were carrying and what was still waiting for you at home. See if you can identify the cue that set the routine in motion.',
      'Imagine the routine took exactly as long as the alternative. Notice what other work it might still spare you, such as remembering details, coordinating with someone or choosing between several unfamiliar options.',
      'Replay the same day with one small change to the order of events. Keep the rest of the evening realistic. Pay attention to the point where a little breathing room would matter most.'
    ],
    example:'If you would still choose a familiar meal even with extra time, ease might mean knowing everyone will enjoy it. If the appeal disappears on a slow evening, relief from having to make another decision might be the detail worth remembering.'
  },
  gifts:{
    headline:'The gesture you want to give freely',
    story:'Imagine remembering a funny story from a friend’s first day in town. You want to include it in a birthday card. By the end of the group conversation you are also organizing the whole celebration. When did the size of the gesture change?',
    practice:[
      'Picture the moment the recipient understands why you chose that particular gesture. What do you hope they remember about the two of you? Hold on to the smallest detail that carries that meaning.',
      'Separate the things you offered to do from the things that quietly became yours when nobody volunteered. Look back at the wording of the original request before deciding what others expect.',
      'Choose the part of the occasion you would be glad to own. Practice saying it in one short sentence, followed by a genuine opening for somebody else to offer a different contribution.'
    ],
    example:'“I’ll make a page of our favorite memories. Can someone else arrange the gathering?” keeps the personal gesture intact. If nobody volunteers immediately, notice the temptation to fill the silence. That moment may tell you more about the role you usually take than the finished gift does.'
  },
  purchase:{
    headline:'Picture the hundredth use',
    story:'Imagine the first evening with a new camera. Every setting is interesting. Now picture a wet afternoon months later, with a bag over one shoulder and a friend walking ahead. Which part of the camera would you reach for then?',
    practice:[
      'Recall the first demonstration that made you imagine owning the item. Describe what the person in the demonstration did. Identify the part of that experience you would most enjoy making your own.',
      'Picture a familiar task from start to finish, including the effort of getting ready and putting things away. Name one thing your current routine makes easy and one thing you wish felt easier.',
      'Walk through a recent occasion in your imagination. Stop at the exact moment the new feature would have mattered. Describe the difference using a movement, a sound or a detail someone nearby could observe.'
    ],
    example:'A sharper picture in low light and a camera light enough to carry on a long walk could both matter. Imagine the last photo you wish you had taken. Was the room too dark, or had you left the camera at home? Each story puts a different feature in focus.'
  },
  general:{
    headline:'What made this choice feel right at the time?',
    story:'Think of a small everyday choice you still remember. Maybe you took a familiar shortcut on a busy morning. Recall what you hoped the choice would make easier and what you actually noticed once the morning was over.',
    practice:[
      'Choose one occurrence you can picture clearly. Notice what happened just before your attention turned toward that choice. Describe the conditions around you in ordinary words, including the pace of the day.',
      'Give each side of the choice a fair hearing. If a friend described the very same moment, what good reason might you find for their preference even if it differed from yours?',
      'Try changing just one detail of the remembered scene in your imagination. Keep the same place and people. Compare your first response with the one that comes to mind when you have time to think.'
    ],
    example:'On a crowded morning, a familiar option might give you the pleasure of knowing exactly what happens next. On a quiet morning you might enjoy the surprise of a different route. The contrast tells you something about the role of the day itself.'
  }
};

const lenses:Record<Lens,[string,string,string,string]> = {
  time:['timing','Find the point when a few extra minutes would have changed how you felt about the choice.','A busy day can make the quicker part of an experience seem especially valuable.','Keep the circumstances the same and imagine the day moving at a gentler pace.'],
  options:['choice','Recall the moment when having several possibilities felt especially inviting or tiring.','There can be pleasure in having room to change your mind, even if you rarely do.','Set one possibility aside in your imagination and see which detail you still miss.'],
  security:['predictability','Recall what you could count on before you knew exactly how the day would go.','A familiar outcome can feel especially attractive when other parts of the day are uncertain.','Separate the details you know from experience from the ones you are still hoping to confirm.'],
  people:['other people','Notice whose reactions you pictured first and how they influenced your own first impression.','An expectation can carry weight even if nobody has actually put it into words.','Imagine explaining your preference to someone who would be equally happy with either answer.'],
  feeling:['mood','Find the first change in your mood, however brief, and name what happened just before it.','Sometimes the feeling you anticipate is the part you remember most clearly afterward.','Compare how the memory feels now with how you felt while it was happening.'],
  use:['practical fit','Choose a detail you can place in the middle of a day you actually remember.','How something fits into a routine may be easier to see once the first excitement has passed.','Try describing one instance in enough detail for a friend to picture it happening.']
};

// Match the question to the situation as well as the card's position in it.
const focus:Record<keyof typeof scenes,Record<Lens,string>> = {
  saving:{
    time:'When you picture reaching the goal, which part of the day finally feels like your own?',
    options:'Of all the things you picture doing once you get there, which one could you describe down to the last detail?',
    security:'Which uncertainty do you imagine being able to set aside for a while?',
    people:'Whose company would make that ordinary hour feel special to you?',
    feeling:'When the goal feels distant, what feeling do you miss most from the day you imagined?',
    use:'What would you actually do on the first quiet morning after reaching the goal?'
  },
  impulse:{
    time:'Would the item still catch your eye if you had discovered it on a slow morning with no clock in sight?',
    options:'Would the same detail have drawn you in if there had been just one version on display?',
    security:'Did the rush begin when you first wanted the item or when you worried it might disappear?',
    people:'Whose reaction were you imagining when you pictured having it?',
    feeling:'What changed in your mood in the seconds between seeing the offer and wanting an answer?',
    use:'Can you picture handling the item on an ordinary afternoon as clearly as you picture getting it?'
  },
  mood:{
    time:'At what point in that afternoon did a pause begin to feel so appealing?',
    options:'Was there a special pleasure in finally being able to choose something just for yourself?',
    security:'Which familiar detail made it easier for you to let go of the demands of the day?',
    people:'Would company have added to that comfort, or was being alone a precious part of it?',
    feeling:'Which feeling started to soften first, even before the treat arrived?',
    use:'Which sensory detail brought the most comfort, the warmth in your hands, the taste or a place to rest?'
  },
  friends:{
    time:'If the group chat had waited until tomorrow, which part of the plan would you have been excited about?',
    options:'What version of the gathering would you have proposed if you had been the first to reply?',
    security:'Which detail about the evening would make it easier for you to give an honest answer?',
    people:'Whose company were you hoping for before the group started making plans?',
    feeling:'When you imagine telling the group what you prefer, which reaction are you most nervous about?',
    use:'Which ten minutes of the gathering would you be most sorry to miss?'
  },
  subscriptions:{
    time:'Which activity fits into an actual gap in your day, even when your plans change?',
    options:'How much pleasure do you get from browsing the library compared with returning to a favorite?',
    security:'Is there a feature that feels valuable mainly because you know you can find it when you need it?',
    people:'Which part of the service do you enjoy sharing, and which would you still open just for yourself?',
    feeling:'How does imagining your next visit feel compared with the way your last one ended?',
    use:'What did you actually finish the last time you opened the service?'
  },
  everyday:{
    time:'What did you get to do in the minutes you had left after taking the familiar shortcut?',
    options:'At the end of a busy day, is choosing between several possibilities part of the fun or another job?',
    security:'What do you enjoy being able to predict about the way this routine ends?',
    people:'Whose preferences have gradually become part of your usual way of doing things?',
    feeling:'What feeling tells you it is time to fall back on the familiar choice?',
    use:'What is the smallest task you can skip because you already know the routine?'
  },
  gifts:{
    time:'Which part of preparing the gesture would you still enjoy with very little time to spare?',
    options:'If you could mark the occasion three different ways, what would you want all three to have in common?',
    security:'Is there a tradition you feel responsible for keeping exactly the same each year?',
    people:'Are you picturing the recipient’s face or the reactions of the other people who will be there?',
    feeling:'When you picture the celebration, where does delight end and a sense of duty begin?',
    use:'Which detail would remind the other person of a moment you shared long after the occasion is over?'
  },
  purchase:{
    time:'When would you have time to enjoy the feature that looks most exciting in the demonstration?',
    options:'Would you enjoy learning all the different settings, or would you usually reach for one favorite?',
    security:'What do you like being able to count on when you use the version you already know?',
    people:'Who would share the experience with you and which part would matter to them?',
    feeling:'When you imagine the upgrade, are you picturing the thrill of getting it or the relief of an easier task?',
    use:'On your last ordinary outing, what would you actually have done differently with the new feature?'
  },
  general:{
    time:'What else was competing for your time just before this choice came up?',
    options:'Which possibility held your interest once you stopped looking at the others?',
    security:'What could you predict with confidence about how that day would go?',
    people:'Whose opinion did you imagine hearing while you made up your mind?',
    feeling:'Where in the memory do you first notice a change of mood?',
    use:'What did the experience actually make easier in the ten minutes that followed?'
  }
};

const contrast:Record<Lens,string> = {
  time:'a few extra minutes to enjoy the experience or a chance to be done with it sooner',
  options:'the pleasure of keeping possibilities open or the relief of settling on a favorite',
  security:'the comfort of knowing how things usually go or the freedom to handle a surprise',
  people:'the appeal of sharing the moment or the wish to do something your own way',
  feeling:'the mood you hoped for or the feeling that actually stayed with you afterward',
  use:'the detail that caught your eye at first or the one that fit most easily into your day'
};

const observation:Record<Lens,string> = {
  time:'Give the memory a time of day. Would the same moment feel different if you moved it from a rushed morning to a quiet evening?',
  options:'Leave the most eye-catching possibility out of the picture for a moment. See what still draws you toward the experience.',
  security:'Tell the story twice, once with everything going to plan and once with a small surprise. Which part feels reassuring in both versions?',
  people:'Try describing the moment without mentioning anyone else’s reaction. Listen for a preference of your own that becomes clearer in the shorter story.',
  feeling:'Use a different word for the mood just before the experience and the one you remember afterward. When did the shift begin?',
  use:'Find a place for the idea in a day you remember well. Describe what your hands would be doing and what would happen immediately afterward.'
};

const details:Record<keyof typeof scenes,[string,string,string]> = {
  saving:[
    'It might be the reunion at the other end of the line that makes the station matter.',
    'When a dozen things need doing by evening, the faraway idea has no obvious place on that list.',
    'Even the outline of two mugs might be enough to bring back the breakfast you pictured.'
  ],
  impulse:[
    'The shade stayed the same while the meaning of waiting changed in a few seconds.',
    'Closing the last of several comparison tabs can be a reward all by itself.',
    'Perhaps it was the way the fabric looked in sunlight before the sale banner appeared.'
  ],
  mood:[
    'Even the sound of someone else putting a cup on a table might feel restful.',
    'Picture the same pastry eaten standing up while you answer messages between bites.',
    'Consider which part you would most enjoy carrying over from that quiet corner of the café.'
  ],
  friends:[
    'By the time you find a moment to think, everyone may already be discussing where to meet.',
    'Those two wishes can belong in the same reply, even if the group has made a longer plan.',
    'A friend who also needs an early night might appreciate knowing there is another way to join in.'
  ],
  subscriptions:[
    'The familiar opening may tell you exactly how long you have until you need to leave.',
    'There can be real pleasure in seeing a class you might explore on a different kind of day.',
    'Pick a particular morning and remember how much of it was actually yours to use.'
  ],
  everyday:[
    'You may know what you want before the menu even appears on the screen.',
    'Picture how different the same wait would feel if you had to keep checking for updates.',
    'For instance, imagine arriving home while there is still light outside and nobody needs an immediate answer.'
  ],
  gifts:[
    'A remembered joke can bring back a whole afternoon in a way a standard greeting rarely does.',
    'Perhaps the first message this year was already asking what you had decided for everyone.',
    'Each person then has a contribution they can describe clearly and a place to stop.'
  ],
  purchase:[
    'The image may also remind you of a family gathering you wanted to remember more clearly.',
    'The extra settings are easy to see in a demonstration. The weight becomes apparent an hour into the walk.',
    'The moment may have lasted just a second, such as a bird landing nearby while you opened your bag.'
  ],
  general:[
    'On a different day the same sound might pass without drawing your attention at all.',
    'Imagine trying to explain both reactions to a friend who only saw one of those mornings.',
    'It could be as simple as remembering that you had a few quiet minutes to yourself.'
  ]
};

const generalExamples = [
  'A familiar stop on the way home might feel appealing before you even remember what you usually do there. The sound of the door opening may be enough to bring back the feeling.',
  'You may like having several choices on an unhurried afternoon and feel relieved when the very same choice has already been made on a busy morning.',
  'Picture telling someone about the experience the following day. The first thing you mention might be a detail you barely registered while it was happening.'
];

export function moneyDepth(cards:Card[], context:Context, base:BaseReading, area:keyof typeof topics|'general'='general') {
  const scene = scenes[area];
  const rows = cards.map(card=>context[card.key]);
  const [first,second,last] = [rows[0][0],rows[1][1],rows[2][2]];
  const a = inSentence(cards[0],true), b = inSentence(cards[1]), c = inSentence(cards[2],true);
  const notes = base.notes.map((note,i)=>{
    const row = rows[i];
    const lens = lenses[[first,second,last][i]];
    const lead = [
      'Look for '+row[3]+'. '+lens[1],
      'There is a tension here between '+row[4]+'. '+lens[2],
      'Use this card to look for '+row[8]+'. '+lens[3]
    ][i];
    const example = area==='general' ? generalExamples[i] : note.scene;
    const detail = details[area][i];
    return {lead, picture:picture(cards[i]), scene:example+' '+detail, application:scene.practice[i], prompt:note.prompt};
  });
  const pair = a+' raises a question about '+lenses[first][0]+'. '+focus[area][first]+' '+
    (first===second ? 'The same theme runs through '+b+'.' : 'Now consider '+b+' alongside it.')+
    ' Which matters more in this particular memory, '+contrast[second]+'?';
  const closing = c+(last===first || last===second ? ' brings you back to '+lenses[last][0]+'.' : ' gives you a way to test your impression.')+
    ' '+observation[last];
  const offer = area==='general' ? 'Explore two ways to understand a familiar spending habit. Follow a seven-day reflection plan using these three cards, with no purchases required.' :
    topics[area].offer+' Use your three cards for a seven-day reflection plan, with no spending required.';
  const depth:Depth = {
    headline:scene.headline, tension:base.opening ?? 'A small everyday decision can serve more than one purpose. Follow the choice from the first impulse to the moment afterward.',
    overview:[scene.story,base.together], connection:[pair,scene.example,closing], step:base.action, offer
  };
  const followUps = base.followUps ?? [
    ['What caught my eye?',rows[0][6]+' What did you notice before you started comparing?'],
    ['What am I weighing?',rows[1][6]+' What would change on a day when you felt differently?'],
    ['What could I notice?',rows[2][6]+' '+rows[2][7]]
  ];
  return {...base, notes, depth, followUps};
}
