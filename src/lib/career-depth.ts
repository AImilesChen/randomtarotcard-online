import illustrations from '../../content/card-illustrations.json' with {type:'json'};
import images from '../../content/career-images.json' with {type:'json'};
import topics from '../../content/career-topics.json' with {type:'json'};
import type { validateCareer } from './career';
import type { ThemeReadings } from './model';

type Context = ReturnType<typeof validateCareer>;
type Lens = Context[string][0];
type Scene = keyof typeof topics | 'general';
type Card = {name:string; key:string};
type Base = {
  together:string; opening?:string; action:string; check?:string;
  notes:{scene:string; prompt:string; lead?:string}[];
  followUps?:string[][];
};

// The first card supplies a skill, the second a tension, the last a way to test it.
// Keep the example, the counterexample and the rehearsal distinct even on three matching lenses.
const interview: Record<Lens,[string,string,string]> = {
  learn:[
    'Think of a task you once had to look up every time. Describe the first occasion when you could explain it to a newcomer, including the part that had confused you.',
    '“I learned the system in a week” leaves a gap. A listener may wonder which part you could handle alone at that point. Give them one task and one limit.',
    'Pick one unfamiliar requirement in the listing. Rehearse how you would learn it using a similar task you have already mastered, including the first sign you were getting it right.'
  ],
  craft:[
    'Imagine a teammate who spent every Friday reconciling two lists. You spotted the mismatched labels and fixed the template. “I’m good with spreadsheets” leaves out the moment you saw what everyone else had learned to work around.',
    'A list of tools tells the interviewer very little about your judgment. Try taking the software names out of the story. Is it still clear what improved because you were there?',
    'Walk through two versions of one piece of work. Spend ten seconds describing the difference a reader or customer would notice, then explain the choice behind that change.'
  ],
  communication:[
    'Think of a meeting where one question changed the plan. Quote the question as closely as you can, then explain which misunderstanding it brought out into the open.',
    'A phrase like “I aligned the team” can hide the real conversation. Say what the two people disagreed about and give the first sentence you used to bring them together.',
    'Record a thirty-second answer and play it back once. Replace the first phrase that sounds like it came from a job description with something you would say to a colleague.'
  ],
  evidence:[
    'A customer stopped having to call twice about the same issue. What did you see in the original requests that made you change the way you answered them?',
    'A percentage without a starting point can make a real result hard to trust. Use a comparison you can explain honestly, even if it is a change in behavior rather than a number.',
    'Practice answering “How did you know it worked?” Give an observation someone else could confirm, and be candid about the part of the outcome you could only estimate.'
  ],
  limits:[
    'Think of a request you narrowed so that the useful part could go ahead. Describe what you offered to keep, what you asked to postpone and who benefited from the smaller scope.',
    '“I always say yes” can leave a listener wondering about competing commitments. Include a moment when you asked which task should take priority and explain the trade you made.',
    'Try a mock question that is too broad to answer well. Practice asking for a narrower example in a way that shows you understand why the interviewer is asking.'
  ],
  process:[
    'Recall a handoff that used to generate a second round of questions. Explain one detail you started including and how the next person could use it without waiting for a reply.',
    'A step-by-step account can sound like instructions anyone could follow. Pause at the point where the usual method failed and make clear which decision fell to you.',
    'Draw your process on paper, then turn the paper over. Tell the story from the point of view of the person who received the finished work. Which step mattered to them?'
  ],
  options:[
    'Picture two reasonable ways to solve a request. Explain what made the less obvious one appealing, then give the detail that finally helped you choose between them.',
    'Listing several alternatives can sound like the decision is still open. Finish the comparison with the criterion that mattered most under the conditions you actually faced.',
    'Prepare two stories for the same question. Try one about a routine task and one about a difficult exception. Keep the one where the listener can follow your reasoning most easily.'
  ],
  focus:[
    'Think about a project with too many possible starting points. Describe the first small part you chose to finish and how seeing it changed the rest of the plan.',
    'A long introduction can use up the moment when the listener is most curious. Try starting with the decision, then add just enough background to explain why it was hard.',
    'Give yourself one sentence for the problem and two for your response. Tell the story aloud once. If something important went missing, replace the least useful sentence.'
  ],
  teamwork:[
    'Think of two colleagues who had different pieces of the answer. Tell the interviewer how you noticed the overlap and what changed once they could work on it together.',
    'A story told entirely with “we” can make your contribution hard to hear. A story told entirely with “I” can erase a colleague’s good idea. Check who did what.',
    'Ask a friend who knows little about your field to listen once. Have them tell you what the team achieved and which part they think you owned. Where they hesitate, add one concrete verb.'
  ],
  time:[
    'Recall the moment a deadline moved. What did you notice about the work that would no longer fit? Describe the adjustment that let someone else finish their part on time.',
    '“We worked late and got it done” makes effort easy to see. The missing part might be the moment you put two minor requests on hold so the team could fix a fault before launch.',
    'Time your answer once. Mark the moment the result becomes clear. If the setup takes most of the minute, begin closer to the point where you had to make a choice.'
  ],
  review:[
    'Think of a mistake you noticed before it reached a customer. Describe the clue that caught your attention and how you changed the next review so a colleague could catch it too.',
    'Explaining a setback in detail can leave little room for what changed afterward. Show the next time a similar problem appeared and what you did differently on that occasion.',
    'Rehearse a follow-up about a mistake. Include what you would keep from the original approach and the specific moment when you would now do something differently.'
  ],
  change:[
    'Recall a project that changed direction after you had already started. Which part of the original work did you rescue, and how did that help someone adapt to the new brief?',
    'Saying you adapt quickly can gloss over a real cost. Name one part of the old plan you had to abandon and explain how you decided what was still worth saving.',
    'Try telling the story twice. Start once with the original brief and once with the surprise that changed it. Which version gives a stranger a clearer view of your judgment?'
  ],
  values:[
    'Think of a time when speed and care pointed in different directions. Name the person affected by the trade-off and explain what you protected when you made your choice.',
    '“Quality matters to me” is easy to agree with. What did that principle cost you on a busy day? A specific compromise makes the priority easier for a listener to understand.',
    'Prepare a question about a real trade-off in this role. Try asking how the team decided what could wait the last time two important requests arrived together.'
  ]
};

const thread: Record<Lens, [string,string]> = {
  learn:['learning as you go','what you could do independently the next time'],
  craft:['practical skill','the tiny improvement another person would notice'],
  communication:['how you explain things','what the listener understood differently'],
  evidence:['visible results','the observation behind your conclusion'],
  limits:['working boundaries','what you chose to protect'],
  process:['organizing work','the step that made the next handoff easier'],
  options:['weighing alternatives','the reason one option fit better'],
  focus:['where you put your attention','the part that deserved your attention first'],
  teamwork:['collaboration','the difference between your contribution and the group’s result'],
  time:['pressure on your time','the decision that kept the main task moving'],
  review:['looking back at your work','the lesson you used on the next attempt'],
  change:['adapting to change','what you chose to keep when the plan changed'],
  values:['your priorities','the principle behind a difficult choice']
};


// What each lens means at an interview, from the listener's point of view.
const rehearsal:Record<Lens,[string,string]> = {
  learn:['how you turned an unfamiliar assignment into a skill you can use again','Describe a first attempt and a later one to show how you learn.'],
  craft:['the small improvement you made to an everyday task','Bring a small piece of work you can explain from memory.'],
  communication:['the question that changed a conversation','Rehearse a short exchange in the words you actually used.'],
  evidence:['the detail that convinced you something had improved','Prepare a way to describe the outcome that someone else could verify.'],
  limits:['the moment you made a useful promise by narrowing its scope','Practice setting a clear limit while offering something useful.'],
  process:['the handoff that got easier after you changed a step','Let a listener follow your reasoning through the hardest step.'],
  options:['the choice between two equally reasonable approaches','Try two different examples before settling on your answer.'],
  focus:['the part of a complicated assignment you chose to tackle first','Give your most important decision the opening sentence.'],
  teamwork:['the connection you made between people who needed each other’s help','Rehearse a team story with someone who was outside the group.'],
  time:['the choice you made when everything seemed urgent','Practice fitting one real decision into a minute.'],
  review:['the lesson you carried into a later project','Prepare an example that shows how your approach evolved.'],
  change:['the adjustment you made when the brief changed','Practice telling the story from the moment the plan changed.'],
  values:['the principle you protected when two priorities competed','Think of a question that helps you understand the team’s priorities.']
};
// A worked example belongs to the setting, while the interpretation and exercise come from the draw.
const examples:Record<Scene,string> = {
  interview:'Try this shape for a story of your own. “Our team needed ___. I noticed ___. I chose to ___ because ___. What changed first was ___.” If the outcome is still unclear, finish with the evidence you would look for next.',
  search:'For example, “Handled incoming requests” tells a reader the work existed. “I grouped repeat questions and wrote a reply the evening shift could use” shows what you noticed and who could use your work. A small excerpt from that reply, rewritten with fictional details, could be your sample.',
  promotion:'Imagine asking for more responsibility after training a new colleague. “I showed them the queue” describes a task. “They can now close routine requests without waiting for a supervisor” gives you a starting point for discussing the responsibility you could carry next. Choose an outcome you can substantiate.',
  change:'Suppose you love helping customers but dread taking calls without warning. A different employer might use the same queue. A scheduled support shift where you are now could answer a more precise question about what you want to keep and which condition you need to change.',
  direction:'Imagine choosing between writing and teaching. Take a topic you know and make a one-page guide. Then explain it to someone in person. Follow your attention afterward. Are you still rearranging the sentences in your head, or wondering what you could ask the learner next?',
  team:'Consider the difference between “You changed the plan again” and “I opened the draft we agreed on yesterday and saw a different deadline. Which date should I use?” The second version gives the other person a specific fact to check and leaves the reason open.',
  stress:'Suppose three colleagues each send a ten-minute request while you are trying to finish a draft. The requests add up to half an hour. The time spent finding your place again may be longer. Try comparing a day of separate replies with one protected period for answering them.',
  business:'Suppose someone says they would love a tool for planning shifts. Ask them to show you how they handled the last change. If most of the effort went into finding a replacement, test a simple availability list before spending time designing a more elaborate calendar.',
  general:'For example, a colleague might call you reliable because you always send the weekly update. The more revealing detail could be that you spot a missing dependency every Thursday and check it before Friday. That distinction can change which part of the task you want to improve.'
};
const practice: Record<Scene,[string,string,string]> = {
  interview:[
    'Give yourself an opening line that begins with “I noticed.” It places the listener beside you at the moment you first understood the problem.',
    'A good way to uncover the missing part is to ask a practice partner where they first wanted to interrupt you for more information.',
    'Let the follow-up question take you off script once. The detail you reach for naturally may be the most convincing part of your answer.'
  ],
  search:[
    'In an application, give that moment a verb and an object. A hiring manager should be able to picture you carrying out a specific task.',
    'Read the line as someone unfamiliar with your organization. Circle any phrase that depends on knowing an internal title, abbreviation or team structure.',
    'Try a version for one actual vacancy. Keep a copy of the original so you can see exactly which part became easier to assess.'
  ],
  promotion:[
    'Consider how far the benefit reached. Did someone else learn a method, spend less time checking work or gain the confidence to make a decision?',
    'Look for a responsibility you picked up informally. Compare what your manager sees at the end of the week with what actually went into it.',
    'Choose an occasion when you can ask for a small piece of responsibility and agree in advance on how you will review the outcome.'
  ],
  change:[
    'Separate what comes from being familiar with the job from what genuinely suits you. Which part would you want back after six months away?',
    'Think about the last two times this happened. Compare the people, workload and freedom you had in each case before attributing it to the job itself.',
    'Use the same question for both roles. An appealing answer about a future job is most useful when you can compare it with a real example.'
  ],
  direction:[
    'Think back to when you were learning this skill. The part you kept practicing after the assignment ended may tell you what held your interest.',
    'Consider the conditions you need to do this work well. The amount of feedback, time alone or contact with others may change how it feels.',
    'Try an ordinary task from the role, including the repetitive bit. Write down how you feel as you finish and whether you want another turn.'
  ],
  team:[
    'Consider what the other person needed from you at that moment. A quick correction and a careful explanation can have very different effects on a conversation.',
    'Read back the actual request if you have it. Mark the point where the words end and your interpretation of the other person’s intention begins.',
    'Give the other person a chance to amend your account. Their correction may be more useful than a quick agreement to a plan they understood differently.'
  ],
  stress:[
    'Think about the last time you finished this kind of task. How much attention did you have left for the next thing on your calendar?',
    'Include the time you spent anticipating the request or checking for replies. Some of the most demanding parts may fall outside the scheduled work.',
    'Notice what happens to the surrounding tasks as well. A change that frees up a morning may simply move the same interruption closer to closing time.'
  ],
  business:[
    'Look for a version of that skill you can use with resources already at hand. A manual demonstration can be enough to invite a useful response.',
    'Think of the last conversation you had about the idea. Which part describes something the person already does, and which part depends on a future promise?',
    'Let someone attempt the task before explaining how the example works. Note the first point where they ask a question or look for another tool.'
  ],
  general:[
    'Consider the person who received your work. What could they do afterward that would have been harder for them to do on their own?',
    'Think of a second example from another working day. Look for the difference in timing, expectations or resources that made the difficulty easier to handle.',
    'Give the attempt a clear stopping point. When you reach it, compare the effort you expected with the part of the task that actually took your attention.'
  ]
};

const hiringQuestions:Record<Lens,string> = {
  learn:'“How did you know you were ready to do that on your own?”',
  craft:'“Could you walk me through one detail you changed?”',
  communication:'“How did you find out what the other person meant?”',
  evidence:'“What would I have seen if I had been there that day?”',
  limits:'“What part of the request did you need to negotiate?”',
  process:'“Where did the usual process fall short?”',
  options:'“What was the strongest argument for the other choice?”',
  focus:'“How did you decide which problem to solve first?”',
  teamwork:'“Which part of the outcome depended on a teammate?”',
  time:'“When the deadline got tight, what did you decide could wait?”',
  review:'“What would you do differently on a second attempt?”',
  change:'“Which part of your original plan did you keep?”',
  values:'“What were you unwilling to sacrifice to get the work done?”'
};
const workSetting:Record<Scene,string> = {
  search:'your next application',interview:'the interview',promotion:'a promotion discussion',
  change:'a possible job change',direction:'your career direction',team:'a conversation with your team',
  stress:'the demands on your time',business:'an early business idea',general:'your work'
};

// Each setting changes the question being answered, even when the hand is the same.
const frames:Record<Scene, [string,string,string,string]> = {
  interview:[
    'What an interviewer might miss',
    'Picture an interviewer making notes between conversations. A list of duties can fill a page and still leave them unsure what they could trust you to do on a difficult day.',
    'Find the point where someone else with the same job description might have made a different choice. Give the listener just enough context to understand that choice, then say who noticed the difference.',
    'Try a second telling with the job title and the company name removed. The part that still sounds like you is a promising place to begin.'
  ],
  search:[
    'The evidence behind your application',
    'Picture someone reading your application with a single task in mind. They may recognize your job title and still wonder whether you have handled the particular difficulty they need help with.',
    'Choose a line from the posting that describes real work. Put an example beside it and cover the title of your last role. Which detail would let a reader make the connection on their own?',
    'A short sample with a note about one decision can give a reviewer a reason to look again. Use invented details if the original work is private.'
  ],
  promotion:[
    'The work that may go unseen',
    'Imagine your usual responsibility passing to a colleague tomorrow. Consider which decisions they could make from the written instructions and which ones would still send them back to you.',
    'That difference can give you a concrete way to talk about growth. Choose an occasion when your judgment helped another person do something they can now repeat without you.',
    'Bring one example to a check-in. Ask what further evidence would make it useful in a conversation about the next level of responsibility.'
  ],
  change:[
    'What you would take with you',
    'Picture an ordinary Tuesday in each role. Set aside the excitement of a new start and the frustration of your hardest day. Think about what would actually be on your calendar.',
    'Look for a condition that could change with the job and a habit that might travel with you. Each deserves a different kind of test before you draw a conclusion.',
    'Ask a person familiar with the work to describe a recent difficult week. Compare that account with an ordinary week of your own, allowing for what you still cannot know.'
  ],
  direction:[
    'The work behind the title',
    'Think of a task that left you wanting another hour and one you were relieved to finish. Look closely at what you were doing in the middle of each task.',
    'Two very different roles may offer the same satisfying moment. A designer testing a sketch and a teacher watching a student try a new exercise both get immediate feedback on an idea.',
    'Choose a small piece of work you can try privately. Notice which part you want to improve after the first attempt and which part you would happily give away.'
  ],
  team:[
    'The moment a handoff changes hands',
    'Picture two colleagues leaving a short meeting. One thinks a draft is ready for comments. The other thinks it is ready to send. Both can honestly remember agreeing on the next step.',
    'Reconstruct your own exchange from details a third person could check. What was requested, which part was accepted and what did each person expect to happen afterward?',
    'Try a short recap in your own words and invite a correction. A difference in the replies gives you a place to begin without having to guess anyone’s motives.'
  ],
  stress:[
    'The effort missing from the calendar',
    'Take a single working day and look at the gaps between scheduled tasks. A meeting might end at ten while the follow-up questions occupy the next hour.',
    'Notice which work had to move to make room. A recurring request can be manageable in isolation and exhausting when it interrupts something that takes time to restart.',
    'Choose one boundary you can discuss safely. A question about which task can wait may reveal whether the pressure comes from volume, timing or unclear ownership.'
  ],
  business:[
    'The assumption worth testing first',
    'Imagine someone trying to solve the problem today, before your idea is available. Watch for the point where they have to repeat a step or ask another person for help.',
    'Their current workaround gives you a basis for comparison. A promising demonstration makes one part of that ordinary task easier to complete in a way they can see for themselves.',
    'Use a sketch or a manual example. Decide in advance what response would make you revise the idea, then give the person room to surprise you.'
  ],
  general:[
    'A pattern in your working day',
    'Pick a recent piece of work you remember clearly. Start with the point where you had a choice about how to proceed, even if the choice seemed small at the time.',
    'Look at what you were trying to protect and what had to wait. A useful skill can be harder to recognize when your attention is taken up by the next demand.',
    'Try one small adjustment on a similar task. A change you can observe in an ordinary week will tell you more than a sweeping promise to work differently.'
  ]
};

function contrast(a:Lens,b:Lens,c:Lens) {
  if(a===b && b===c) return 'All three cards return to '+thread[a][0]+'. Think of one occasion when that pattern helped you and another when it asked too much of you. What changed between the two?';
  if(a===b) return 'The first two cards share a theme of '+thread[a][0]+'. The same habit can be useful in small doses and costly when it becomes your default response. The last card introduces a second consideration, '+thread[c][0]+'.';
  if(b===c) return 'The last two cards both point to '+thread[b][0]+'. That puts the experiment close to the difficulty. Keep the setting familiar and change a single detail so you can tell what made a difference.';
  if(a===c) return 'The last card brings you back to '+thread[a][0]+'. That suggests a second use for an ability already present in the first card. Look at what happened before the difficulty arose and try applying it a little earlier.';
  return 'Start with '+thread[a][1]+'. Now ask what a colleague might have missed about '+thread[b][0]+'. The third card offers a way to connect the two. Look for a moment in the same task when you could show '+thread[c][1]+'.';
}

// No private question, email or account data enters the free interpretation.
export function careerDepth(cards:Card[], context:Context, theme:ThemeReadings, base:Base, area:Scene='general') {
  const rows = cards.map(card=>context[card.key]);
  const [a,b,c] = rows;
  const [first,second,last] = [a[0],b[0],c[0]];
  const [headline,story,reason,experiment] = frames[area];
  const names = cards.map(({key,name})=>(name.includes(' of ')?'The ':'')+name+(key.endsWith(':reversed')?' reversed':''));
  const skill = thread[first][1], issue = thread[second][1];
  const isInterview = area==='interview';
  const focus = workSetting[area];
  const same = first===second;
  const tension = isInterview && first==='craft' && second==='time'
    ? 'You may be giving the interviewer a vivid picture of how hard you worked while leaving out the decision that made the work easier.'
    : isInterview ? 'One way to stand out is to describe '+skill+'. '+(same?'Show when that same habit became a challenge.':'Give a listener one more way to judge the story by explaining '+issue+'.')
    : (same ? 'The same habit may be helping and hindering you. Consider where '+thread[first][0]+' shifts from a source of support to a demand on your attention.' :
      'In thinking about '+focus+', start with '+skill+'. Then look at whether '+thread[second][0]+' makes that contribution harder to see.');
  const main = isInterview ? [
    names[0]+' draws attention to '+rehearsal[first][0]+'.',
    names[1]+(second==='time'?' adds a complication. When you describe everything you were juggling, a listener can easily lose track of the decision that mattered.':' adds a complication. Think of a time you noticed the risk of '+b[2]+'. What did you do while you still had a choice?'),
    names[2]+(last==='teamwork'?' brings the rest of the team into view. How can you give your colleagues credit and still make your own part unmistakable?':' shifts the emphasis to '+thread[last][0]+'. Use your rehearsal to find out whether a stranger could follow the choice you made.')
  ].join(' ') : base.together;
  const bridge = isInterview && last==='teamwork'
    ? 'Try hearing your answer from a teammate’s seat. They might remember a deadline you met together. You may remember '+rehearsal[first][0]+'. Both accounts can be true. A sentence about '+issue+' can help the interviewer see how the two accounts fit together.'
    : contrast(first, second, last);
  const notes = base.notes.map((note,i)=>{
    const [id,side] = cards[i].key.split(':');
    const image = images[id as keyof typeof images];
    const row = rows[i];
    const cue = thread[row[0]][1];
    const scene = isInterview ? interview[row[0]][i] : row[4];
    const application = isInterview ? [
      'Start your answer just before the choice you made. Describe what caught your eye and why you decided to act on it.',
      'Listen back to your answer. If a stranger would have to guess '+cue+', put that detail back in before the result.',
      'Use the listener’s response to decide what to keep. Try one more version that makes '+cue+' easier to hear.'
    ][i] : [
      'Think of a similar moment in your own work. Where did you have the chance to '+row[1]+'? Name one detail a colleague could have noticed at the time.',
      'In the context of '+focus+', consider the cost of '+row[2]+'. Look back at the first moment that pattern was visible, while a small adjustment was still possible.',
      'For '+focus+', try '+row[3]+'. Keep the attempt small enough to finish in one sitting. Notice which part you would change on a second attempt.'
    ][i];
    return {...note, lead:isInterview && i===2 ? rehearsal[last][1] : theme[cards[i].key][i], picture:illustrations[id as keyof typeof illustrations]+' '+(side==='reversed'?image.reversed:image.upright),
      scene, application:application+' '+practice[area][i], prompt: isInterview ? [
        'Which part of that story could only you tell?',
        'Which detail would you keep if you had only thirty seconds?',
        'Whose feedback would surprise you most?'
      ][i] : note.prompt};
  });
  const offer = isInterview ? 'Add a question you expect to face. Compare two ways to explain '+rehearsal[first][0]+', then turn your cards into a seven-day practice plan.'
    : (area==='general'?'Compare two ways to approach a real challenge at work.':topics[area].offer)+' Use these cards to explore how '+thread[last][0]+' could shape your next seven days.';
  const followUps = isInterview ? [
    ['What should I highlight?', 'Try completing this sentence in your own words. “The part I took responsibility for was …” Pick an example that shows '+rehearsal[first][0]+'. End with who benefited.'],
    ['What might I be leaving out?', 'Imagine the interviewer asks what would have happened if you had done nothing. Explain how you recognized the risk of '+b[2]+'. Keep the outcome honest, including anything you could only estimate.'],
    ['How can I practice?', 'Give yourself one unexpected follow-up. “What would you do differently now?” Use '+thread[last][0]+' as your starting point. Answer in two sentences and see if you can name a change you would actually try.']
  ] : base.followUps;
  const overview = [story,main,reason];
  const example = isInterview && second==='time'
    ? 'For example, compare “We stayed late to get the launch ready” with “I separated the launch blockers from the changes that could wait. That gave the team an uninterrupted afternoon to test the fix.” Notice how the second version gives a listener something specific to ask about.'
    : examples[area];
  if (isInterview) overview.push('Now imagine the interviewer leans forward and asks, '+hiringQuestions[second]+' If your answer changes the way the first story sounds, that detail may deserve a place in the opening minute.');
  return { ...base, followUps, notes, depth:{
    headline, tension, overview, connection:[bridge,example,experiment], offer,
    step: area==='general'?base.notes[2].lead ?? base.action:base.action
  }};
}
export type CareerResult = ReturnType<typeof careerDepth>;
