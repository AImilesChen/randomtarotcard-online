import type { Deck } from './content';
import type { ThemeReadings } from './model';
import type { SingleGuide } from './one-card';
import { threads, type Thread } from './card-threads.ts';
import { inSentence, picture, type Card } from './reading-depth.ts';
import { moments, type TimelineFocus } from './timeline-scenes.ts';

// A focus selects an editorial example. The question itself never enters this function.
type Practice = { [key in TimelineFocus]: string };
const today:Record<Thread,Practice> = {
  clarity:{
    general:'Take a page and write the exact words you heard on one side. On the other, write what you took them to mean. Underline the one gap you could check.',
    love:'Write the last thing you remember hearing. Try a question that leaves room for correction, such as “When you said you needed space, did you mean tonight or a longer break?”',
    career:'Open the brief and underline the verb that describes the deliverable. If “review” could mean several things, ask for one example of what a finished review would look like.',
    money:'Recall a purchase you felt rushed to make. Describe what you wanted before you saw the offer. Then add what the offer made you think you might miss.'
  },
  discovery:{
    general:'Give yourself ten minutes with supplies you already have. Make a rough version you can put down unfinished. See which detail you become curious enough to return to.',
    love:'If contact is welcome, offer a small invitation with a genuine choice. “Would you like a short walk on Saturday, or would another week suit you better?” One invitation is enough.',
    career:'Try one task from a role you are curious about. Draft a sample agenda or a few lines of a brief. Stop after fifteen minutes and name the part you enjoyed.',
    money:'Imagine an ordinary morning a month after getting something you want. Walk through how you would use it. Try a version of that routine with something you already own.'
  },
  limits:{
    general:'Write down the part you can comfortably offer and where it ends. Practice a sentence that says both. “I can help with the first trip and I need to leave by noon.”',
    love:'Try saying your limit in one sentence while you are alone. “I’d like to talk about this, and I need to finish by eight.” Notice which words feel difficult to keep.',
    career:'Put your current assignment beside a new request. Draft one question for the person setting priorities. “Which part of the first task can wait if I pick this up?”',
    money:'Rehearse a reply to an invitation that would put you under pressure. “I’d love to catch up. Could we take a walk instead?” Keep the explanation as short as you like.'
  },
  care:{
    general:'Think of one task that would feel easier with company. Describe the smallest useful kind of help. Reading a paragraph aloud to someone might be enough to find where you got stuck.',
    love:'At the next welcome opportunity to talk, ask “Would you like me to listen, or would it help to think through options together?” Give the answer time to change your response.',
    career:'Pick a handoff that often leaves someone guessing. Add a note about where you stopped and what you have already checked. Ask whether that made the next task easier to start.',
    money:'Recall a time when spending seemed like the easiest way to show affection. Write down what you hoped the other person would feel. Consider how a shared hour might express that feeling.'
  },
  pace:{
    general:'Set a timer for ten minutes. Work on one part of the task, then stop as planned. Leave a note showing exactly where you would begin if you chose to come back tomorrow.',
    love:'Draft a short reply and put it aside for a while. Read it once when you feel settled. Keep the part you can stand behind even if a response takes time.',
    career:'Let one short work session have a clear end. Decide what you can finish in twenty minutes and leave the rest in a separate list. Notice how much attention you have left.',
    money:'Think back to the point when a purchase began to feel urgent. Walk away from the screen for a few minutes. Describe how the urge feels when you come back to the question.'
  },
  choice:{
    general:'Name two things you would like to keep. Suppose only one could have your attention this afternoon. Try giving it ten minutes and notice what you miss about the other.',
    love:'Before a conversation, finish “The one thing I’d like us to understand is…” Read it back. Keep a single request you can make while leaving the other person free to disagree.',
    career:'Choose a quality you want in your next project, such as room to learn. Find one task on this week’s calendar that would let you see how that quality feels in practice.',
    money:'Recall two reasons for wanting the same thing, perhaps convenience and belonging. Imagine the choice were completely private. Which reason would still matter to you? Write it in your own words.'
  },
  change:{
    general:'Pick one familiar part of your routine and move it to a different time for a single day. Keep the rest steady so you can tell which change made a difference.',
    love:'Think of a conversation that keeps taking the same turn. Draft a different opening, perhaps “Could we start with what worked last time?” See whether it gives both people room to speak.',
    career:'Take a task you often put off and change the order of the first two steps. Try outlining the conclusion before collecting more examples. Check what information you actually need now.',
    money:'Think of a familiar moment when you browse out of habit. Try a different five-minute break at that time today. Make a note of the need the old routine met.'
  },
  appreciation:{
    general:'Find a sign of work you have already done, even an unfinished list. Choose one detail you can reuse today. Notice how starting there changes the effort the task requires.',
    love:'Recall a small kindness you would like to acknowledge. If it feels welcome, tell the person exactly what it made easier for you. Let that be the whole message.',
    career:'Compare a recent piece of work with an earlier draft. Save one before-and-after example and name the decision that improved it. That gives you a specific skill to use again.',
    money:'Choose something you already use often. Describe when it last made a day easier. Name the part of that experience you value, especially if it surprised you.'
  }
};

const angles:Record<Thread,[string,string,string]> = {
  clarity:['the difference between a fact and an assumption','one question you can answer with evidence','Resist turning a pause or a vague reply into a complete explanation. A blank space can stay blank until you know more.'],
  discovery:['an opening you have yet to explore','a small taste of the experience','Keep a first attempt small. Buying supplies or announcing a commitment can make it harder to change direction after learning something new.'],
  limits:['the line between your part and someone else’s','a boundary you can keep in practice','Leave space for someone to respond. Rewriting a clear limit to make it easier for everyone else can undo the protection you intended.'],
  care:['a need that may have gone unspoken','a way to offer or receive help','Be careful about guessing what another person needs. If they have asked for space, respecting that request can be the entire action.'],
  pace:['the effort it takes to keep going','a pace you could repeat on an ordinary day','Stop at the limit you chose. A burst of energy at the end of a short trial can tempt you to promise more than you can repeat.'],
  choice:['two priorities competing for your attention','a way to test what matters most','Leave the larger decision open for now. Feeling relieved to have picked a direction can tell you more about the strain of choosing than the choice itself.'],
  change:['a familiar approach that may be losing its usefulness','a different response to a familiar cue','Change one condition at a time. If you change the place, the timing and the task together, you may struggle to tell which adjustment helped.'],
  appreciation:['a contribution that is easy to overlook','a way to use something you have already earned or learned','Give a small success its own place. You can value what worked without turning it into a new standard you have to meet every day.']
};

// Connect the first card's situation to a concrete test of the action.
const transition:Record<Thread,string> = {
  clarity:'Take the part of the story you feel most certain about and ask what could change your mind. Check that detail first, especially if you have been relying on someone else’s account.',
  discovery:'Give curiosity a short trial. Choose the part you would still want to try if nobody saw the result. The moment you want to go further is a useful place to pause.',
  limits:'Draw a line down a page. Put what you can offer on one side and what needs someone else’s agreement on the other. Start with the side you control.',
  care:'Think of the person who will have to live with the change, including yourself. What would make their next hour a little easier? Ask before assuming they want you to take over.',
  pace:'Imagine doing this in the middle of an ordinary week. Take the time you actually have and allow a few minutes to finish up. What part of the effort still fits?',
  choice:'Consider what you would have to put aside to make room for this. If the trade feels too large, try a smaller version that leaves you free to reconsider.',
  change:'Find the moment when you usually follow the familiar path. Decide in advance what you could do differently at that exact moment, even if everything leading up to it stays the same.',
  appreciation:'Remember a time when this went a little better. Which part of that success can you recreate for yourself? Start with a skill or a resource you still have within reach.'
};
const review: Record<Thread,string> = {
  clarity:'Write down the question you can now answer. If it takes several guesses to get through the sentence, you have found the next fact to check.',
  discovery:'One useful sign is a more specific question. “Would I enjoy this?” might become “Could I do the hands-on part before I commit to the course?”',
  limits:'Notice whether you could stop where you said you would. If the task expanded, mark the first request or expectation that pushed it past that point.',
  care:'Check how the experience felt a little later. It is possible to feel disappointed with a result and still be glad you gave yourself a chance.',
  pace:'Pay attention to the hour afterward. If you need to cancel something else to recover, the size of the step is worth reconsidering.',
  choice:'Try explaining what you would choose again and why. Listen for a reason you recognize as your own, even if someone else would choose differently.',
  change:'Look back at the first moment you usually fall into the old routine. Even noticing that moment a little sooner can give you room to respond.',
  appreciation:'Look for a small benefit that would be easy to miss if you counted only finished tasks. Was any part of the experience easier the second time?'
};
const scale:Record<TimelineFocus,string> = {
  general:'For a first pass, pick a task you can set down without creating another obligation. If it feels too large, rehearse just the opening moment.',
  love:'If your idea depends on a particular reply, give it a version you can complete alone. You could write the first sentence and keep it private.',
  career:'Check which part of the work belongs to you. A draft you can revise privately is often a good place to begin when other people share the decision.',
  money:'Use a past experience or an imaginary situation for practice. If the example involves another person, leave any private details out of the exercise.'
};
const lenses = {
  general:'Choose a moment in your day that you could approach differently. A useful starting point is the last thing you did before you got stuck.',
  love:'Keep the question on your side of the relationship. Think about what you can say or do while respecting the other person’s right to decide for themselves.',
  career:'Bring this down to one piece of real work. Picture your next meeting, a draft on your desk or a conversation you keep moving to tomorrow.',
  money:'Keep the exercise on paper. You can explore the feelings behind a spending habit without moving money, disclosing amounts or making a purchase.'
};

export function nextReading(cards:Card[], readings:ThemeReadings, sides:Deck['sides'], guides:Record<string,SingleGuide>, focus:TimelineFocus) {
  const faces=cards.map(card=>{
    const [id,orientation]=card.key.split(':');
    const reversed=orientation==='reversed';
    const thread=threads[id][reversed ? 1 : 0];
    return {...card, ...sides[card.key], reversed, thread, angle:angles[thread]};
  });
  const [a,b,c]=faces;
  const situation=readings[a.key][0], action=readings[b.key][1], check=readings[c.key][2];
  const tension=`Start with ${inSentence(a)}. ${situation} With ${inSentence(b)} in the action position, look for ${b.angle[1]}.`;
  const overview=[
    `${lenses[focus]} ${moments[focus][a.thread]}`,
    `Think of ${inSentence(c)} as a question to come back to once you have tried the middle card. Its picture draws attention to ${c.angle[0]}. What would you notice there that you might otherwise miss? ${review[c.thread]}`
  ];
  const applications=[
    'Choose a detail in the image that reminds you of your situation. Describe the last time you noticed its equivalent in real life. Who was there, and what could you actually see or hear?',
    b.reversed ? 'With this card reversed, try a quieter version first. A private rehearsal gives you a chance to hear your own response before anyone else has a say.' :
      'Take one part of that example and adapt it to your circumstances. Give the task a clear end so you can stop even if the situation is still unresolved.',
    'Give yourself a point of comparison. Before taking action, note how things stand. Afterward, return to the same detail. Finding it unchanged is useful information too.'
  ];
  const notes=faces.map((face,i)=>{
    const g=guides[face.key];
    const area=focus==='general' ? undefined : g[focus];
    return {
      lead:face.meaning, picture:picture(face),
      scene:area ? area.reading+' '+area.practice : g.story,
      application:i===1 ? applications[i]+' '+scale[focus] : applications[i], prompt:face.question
    };
  });
  const bridge=a.thread===b.thread
    ? 'Both cards point to the same concern. The second gives you a way to test it.'
    : `The first draws attention to ${a.angle[0]}. The second gives you a way to respond.`;
  const connection=[
    `Read ${inSentence(a)} beside ${inSentence(b)}. ${bridge} ${transition[b.thread]} ${a.reversed ? 'Check which assumption about the starting point you might need to revisit.' : 'Keep one detail from the first picture in mind as you try this.'}`,
    `Move from ${inSentence(b)} to ${inSentence(c)}. ${b.thread===c.thread ? 'The same theme returns in the outcome. The real test may be whether the action still feels workable when you repeat it on a less convenient day.' : `You set out to find ${b.angle[1]}. The last card asks you to notice something else along the way, ${c.angle[0]}.`} ${c.reversed ? 'A private change may be easier to spot at first. Consider what feels less difficult to admit to yourself.' : 'Look for something you could describe to a friend in a sentence, such as a question finally asked or an evening that felt less hurried.'}`
  ];
  const step=`${today[b.thread][focus]} Tomorrow, compare what happened with what you expected. If the difference matters, decide whether to repeat the step or adjust it.`;
  return {together:tension, action, check, notes, depth:{
    headline:action, tension, overview, connection, step, avoid:b.angle[2],
    offer:'Explore two ways to take this step with your three cards. Get words to use, a plan for likely obstacles and a seven-day schedule tailored to your situation.'
  }};
}
