import type { validateCareer } from './career';
import type { ThemeReadings } from './model';
import topics from '../../content/career-topics.json' with { type: 'json' };

type Contexts = ReturnType<typeof validateCareer>;
type Area = keyof typeof topics;
type Lens = Contexts[string][0];
type Card = { name:string; key:string };
// The third card's editorial lens determines which small test fits the selected topic.
const actions: Record<Area, Record<Lens,string>> = {
  search: {
    learn:'Find a skill in a posting that you almost know. Make a ten-minute sample using a public tutorial.',
    craft:'Put a rough draft beside the finished sample. Highlight the change that best shows your judgment.',
    communication:'Read the first line of your application aloud. Replace one adjective with a task you completed.',
    evidence:'Turn one résumé bullet into a before-and-after example. Use a result you could explain if asked.',
    limits:'Circle the actual requirements in a listing. Mark the preferences separately before ruling yourself out.',
    process:'Trace one application from finding the role to submitting a sample. Rehearse the slowest step once.',
    options:'Compare the verbs in two job descriptions with different titles. Save the one that describes work you want to do.',
    focus:'Choose one requirement and move the example that demonstrates it to the top of your portfolio.',
    teamwork:'Take a group project and give your own contribution a sentence alongside the shared result.',
    time:'Give yourself one short search session with a finish line, such as saving two relevant openings.',
    review:'Review an old application against its posting. Mark the first point where a reader has to guess about your experience.',
    change:'Translate one task from your previous field into the language of a new listing without changing what you actually did.',
    values:'List three things you want in a normal working day. Find one line in a posting that supports or challenges each.',
  },
  interview: {
    learn:'Practice answering a question about an unfamiliar tool. Explain how you would find and check your first answer.',
    craft:'Bring one example of work you can discuss safely. Explain one choice you made while creating it.',
    communication:'Record a short answer that starts with your decision. Listen for the first sentence that sounds rehearsed and try it in everyday words.',
    evidence:'Rehearse a sixty-second story in three parts. Describe the need, one decision you made and what changed afterward.',
    limits:'Practice asking for a moment to think. Try “Could I check which part of the project you want me to cover?”',
    process:'Draw the steps of a past project. Choose the point where your input changed what happened next.',
    options:'Prepare two possible examples for one question. Choose the one with a clearer trade-off.',
    focus:'Give a practice answer without the background first. Add only what your listener needed to follow it.',
    teamwork:'Retell a team success using both “we” and “I”. Give credit for the shared work and name your own decision.',
    time:'Time one practice answer. If the result comes after a minute, try moving it to the opening.',
    review:'Practice a story about a mistake. End with one thing you did differently on the next task.',
    change:'Describe a project that changed direction. Tell the interviewer what you kept, what you dropped and why.',
    values:'Prepare a question about the team’s last difficult decision. Listen for which priorities shaped it.',
  },
  promotion: {
    learn:'Write down a skill you can now teach. Ask which part of the next role would stretch it.',
    craft:'Choose a piece of work you improved. Show one change a colleague can now use independently.',
    communication:'Practice asking “What would you need to see from me to consider a wider role?”',
    evidence:'Write a one-page record of one new responsibility, its effect and the person who could verify it.',
    limits:'Identify a responsibility you already carry informally. Ask what authority would need to come with it.',
    process:'Document a recurring problem you helped prevent. Compare the work before and after the change.',
    options:'Compare the next specialist and leadership responsibilities. Ask to observe one task from each.',
    focus:'Choose one result you want your reviewer to remember. Start your notes with that result.',
    teamwork:'Describe a time your support helped someone else finish a difficult task without taking it over.',
    time:'Put two versions of a routine task side by side. Note where you now need less supervision.',
    review:'Revisit a specific point from your last review. Pair it with evidence of what changed since then.',
    change:'Compare an old job description with your current week. Mark one responsibility that has grown.',
    values:'Name one kind of responsibility you want more of. Ask how often it actually occurs at the next level.',
  },
  change: {
    learn:'Try a short public exercise from the new role. Compare the learning curve with a task you learned in your current job.',
    craft:'Use a sample assignment to compare what you would actually make in each role.',
    communication:'Ask someone in the other role to describe a recent hard day. Compare it with one in your current role.',
    evidence:'Mark each belief about the new role as observed, stated in writing or still unknown.',
    limits:'Pick a boundary you need to keep. Find out how each team handles a request outside that boundary.',
    process:'Map how a request becomes finished work in your current job. Ask about the same steps in the other role.',
    options:'Compare two ordinary Tuesdays, one in each role. Leave blank any details you still need to confirm.',
    focus:'Write one reason to stay and one reason to leave. Look for a single fact that could change the balance.',
    teamwork:'Compare how you get help today with how the prospective team describes support for new colleagues.',
    time:'Sketch the hours around a typical shift in each role, including travel and preparation.',
    review:'Recall an earlier move. Which expectation proved accurate, and which would you check more carefully today?',
    change:'Choose a part of the new role you could sample without leaving your current one.',
    values:'Choose one non-negotiable condition. Ask for an ordinary example of how each workplace meets it.',
  },
  direction: {
    learn:'Try the first lesson of a skill that attracts you. Notice whether the practice itself holds your interest.',
    craft:'Make a very small version of something a person in this field produces. Note which part you would repeat.',
    communication:'Explain one role you are curious about without using its title. Listen for the part that interests you.',
    evidence:'Look back at three pieces of work you enjoyed. Underline a skill that appears more than once.',
    limits:'Write down one working condition that makes a good task hard. Look for the same task in another setting.',
    process:'Trace a project from planning to review. Which stage would you gladly take responsibility for again?',
    options:'Pick two roles with different titles. Compare their first three daily tasks before reading the rest.',
    focus:'Give one possible path a twenty-minute trial. Stop when the timer ends and note what you still want to know.',
    teamwork:'Try one task alone and one with a collaborator. Notice where you have more energy afterward.',
    time:'Record the task you are doing when you first lose track of time today. What pace does it allow?',
    review:'Revisit a compliment you received. Decide whether the skill it describes is one you enjoy using.',
    change:'Look at an adjacent role that uses a familiar skill with a different audience.',
    values:'List three parts of a satisfying week. Find a real job description that would let you check one of them.',
  },
  team: {
    learn:'Ask a teammate to walk you through the part of the process you have never seen.',
    craft:'Bring one sample of the expected result and invite a specific correction.',
    communication:'Try “I heard two different deadlines. Which one should I work toward?” Adapt the detail to your situation.',
    evidence:'Separate what was said from your interpretation of it. Ask about the one point you still cannot verify.',
    limits:'Practice a boundary with a clear alternative. “I can review the outline today or the full draft tomorrow.”',
    process:'Name the person responsible for the next handoff and check that they expect it.',
    options:'Offer two possible ways to resolve a small disagreement. Ask what each would make easier.',
    focus:'Open a conversation with one decision you need to make together. Save the other issues for later.',
    teamwork:'Take turns describing what a finished handoff looks like. Write down the first place your answers differ.',
    time:'Agree on a time to check progress while changes are still easy to make.',
    review:'Ask about one recent exchange. “At what point did you need more information from me?”',
    change:'Check whether an old agreement still applies after the latest change of responsibilities.',
    values:'Ask what each person is trying to protect, such as speed or accuracy. Find a small task where both matter.',
  },
  stress: {
    learn:'Take one task you keep researching from scratch. Save the first useful step for next time.',
    craft:'Define a version of one task that is good enough for feedback. Stop polishing when you reach it.',
    communication:'Try “I have room for one of these today. Which should come first?”',
    evidence:'Count the follow-up tasks from one meeting. Include them when you estimate your workload.',
    limits:'Choose one request you can safely defer. Offer a realistic time to return to it.',
    process:'Take one repeated interruption and give it a predictable place in the day if your role permits.',
    options:'Write down two ways to make one task smaller. Ask which version would still be useful.',
    focus:'Protect one short stretch for the task that keeps getting interrupted. Note what breaks your concentration.',
    teamwork:'Choose a recurring responsibility with no clear owner. Ask who can cover it when you are unavailable.',
    time:'Add setup and cleanup to one calendar entry. Check what no longer fits.',
    review:'Look back at a day that ended late. Trace the first promise that made the schedule unrealistic.',
    change:'Try a different order for two flexible tasks. Compare how much unfinished work follows you into the evening.',
    values:'Mark one commitment you want to protect outside work. Plan a clear stopping point before it.',
  },
  business: {
    learn:'Ask someone to describe the last time they faced the problem. Listen before showing your idea.',
    craft:'Make a paper version of one interaction. Watch where a willing tester hesitates.',
    communication:'Describe your idea in one sentence. Ask a listener to explain who they think it helps.',
    evidence:'Write down what you would expect to observe if the need were real. Look for a counterexample.',
    limits:'Design a version you could test with materials you already have and a clear stopping point.',
    process:'Walk through one hypothetical request by hand. Mark the step that depends on an untested assumption.',
    options:'Sketch two ways to solve the same small problem. Ask someone which step they would try first and why.',
    focus:'Remove every feature except the one that addresses the original problem. Show that version to a volunteer.',
    teamwork:'Ask a potential collaborator to describe their part of a trial in their own words. Compare expectations.',
    time:'Time yourself delivering one sample by hand. Note where a real user might have to wait.',
    review:'Revisit a comment that sounded encouraging. Separate evidence of a need from praise for the idea.',
    change:'Try the same rough sample with someone in a different setting. Note which assumption stops fitting.',
    values:'Write down a principle you want the project to respect. Check how a first test would reflect it.',
  },
};
interface Scene {
  open: string;
  strength:string;
  obstacle:string;
  trial:string;
  example:string[];
  follow:string[];
  check:string;
}
const scenes:Record<Area,Scene>={
  search:{
    open:'Look for the place where a reader has to take your word for a skill. What could you show them instead?',
    strength:'points to something worth showing in your application. Look for a time you were able to',
    obstacle:'a reviewer might miss that strength if you fall into a pattern of',
    trial:'suggests a revision to try before you apply. Start by',
    example:['A volunteer project can demonstrate the same skill as paid work if you explain the task clearly.','A polished portfolio might show the result while leaving the hardest decision invisible.','Put the draft beside a real posting. Mark the first sentence that connects the two.'],
    follow:['Which sample should I choose?','Where might my application be vague?','How can I test the fit?'],
    check:'Could someone point to evidence of the skill without seeing the job title?'
  },
  interview:{
    open:'What should a listener remember about you after a minute? Start with one decision you can explain.',
    strength:'suggests a story worth rehearsing. Recall a time you were able to',
    obstacle:'watch for the risk of',
    trial:'offers a way to prepare. Try',
    example:['Compare “we launched on time” with an account of the change you proposed when a deadline moved.','A calm summary can leave a listener guessing which part was difficult. Say what was at stake before explaining your choice.','Ask a practice partner to tell the story back. A missing detail gives you a place to revise.'],
    follow:['What should I highlight?','What might I be leaving out?','How can I practice?'],
    check:'After one listen, could someone describe what you did and why it mattered?'
  },
  promotion:{
    open:'Which part of your current work already asks you to operate at the next level?',
    strength:'invites you to show how you',
    obstacle:'check whether your contribution could be hard to see because of',
    trial:'suggests a way into the conversation. Start by',
    example:['Helping a colleague solve a recurring issue can show how your influence extends beyond your own assignments.','Being the person everyone asks for help may be invisible in a list of finished projects.','Bring one example to a check-in and ask how closely it matches the expectations for the role.'],
    follow:['What counts as evidence?','What may be overlooked?','How could I start the conversation?'],
    check:'Can you name a responsibility you want and one observable way readiness would be assessed?'
  },
  change:{
    open:'Imagine your hardest week improving. Would you still want a different job? Keep both possibilities open.',
    strength:'points to something worth looking for in either job. Where would you have room to',
    obstacle:'consider whether a change of roles would help with',
    trial:'suggests a way to compare the two. Try',
    example:['A familiar team might give you freedom to try a new approach. Which part of that trust would you want to keep?','If an obstacle follows you across several projects, consider whether it comes from the role, the setting or a habit you could take with you.','Ask for an example of an ordinary task in the other role. Compare how much say you would have in doing it.'],
    follow:['What is worth keeping?','What might follow me?','How could I compare the roles?'],
    check:'Which real detail would make you reconsider your current preference?'
  },
  direction:{
    open:'Think of a working day you would happily repeat. Which part of the work made it satisfying?',
    strength:'draws attention to your ability to',
    obstacle:'check whether you’re narrowing your options by',
    trial:'offers a way to sample the work. Begin by',
    example:['A skill you use in a hobby might also show up in the tasks people bring you at work.','A title can sound attractive while the ordinary work leaves little time for the task you enjoy.','An hour trying a typical assignment can reveal a preference that a list of qualifications misses.'],
    follow:['Which talent keeps showing up?','Which conditions matter to me?','What could I sample?'],
    check:'Would you want to do the ordinary part of this work again next week?'
  },
  team:{
    open:'Think back to the last exchange. Which detail did both of you actually agree on?',
    strength:'suggests a way to help the conversation. See where you could',
    obstacle:'consider whether the misunderstanding could involve',
    trial:'suggests a small change. Before the next handoff, try',
    example:['Two people may use the same word for different things. A sample can give you a shared reference.','A brief reply gives you very little evidence about intent. Identify the point you could check directly.','A useful reply can acknowledge the request, state what is possible and invite a correction.'],
    follow:['What can I influence?','What am I assuming?','What could I say next?'],
    check:'Could you both describe who takes the next step and when?'
  },
  stress:{
    open:'Which part of the day still occupies your attention after the task itself ends?',
    strength:'invites you to notice how much effort it takes to',
    obstacle:'look for less visible work, such as',
    trial:'suggests an experiment for one working day. Try',
    example:['A skill that others rely on can become tiring when you have to use it without a break.','A ten-minute meeting may be followed by an hour of work that never appears on the calendar.','A boundary can be a question about priorities before you accept a new request.'],
    follow:['Where does my energy go?','What am I overlooking?','Which boundary could I try?'],
    check:'Did the change create breathing room or move the same pressure to a different hour?'
  },
  business:{
    open:'What would a potential user actually do if this idea solved a problem for them?',
    strength:'points to a resource you already have. Think about how you could',
    obstacle:'notice whether you’re skipping a useful test by',
    trial:'offers a way to learn more before building. Try',
    example:['A sketch, an existing skill or a willing volunteer can be enough for a first demonstration.','Someone liking the idea tells you little about the last time they experienced the problem.','Show one unfinished example. Observe where the person understands the next step without an explanation.'],
    follow:['What can I use today?','Which assumption matters?','How do I start small?'],
    check:'What did someone actually do that changed your understanding of the problem?'
  },
};


// Short follow-ups add a different way of testing each card without a second draw.
const exercises:Record<Area,string[]> = {
  search:['Choose the piece you could explain to a stranger in two sentences. Name what changed because of your work.','Cover the job title on your résumé. Would a reader know which part of the example was yours?','Underline a verb in the job description. Try doing that task for ten minutes using a fictional example.'],
  interview:['Tell the story in the first person. Start where you had to choose between two approaches.','Imagine a listener asking “And why did that matter?” Give them one consequence they can picture.','Record a short answer privately. Play it back once and cut the sentence you least need.'],
  promotion:['Find one example someone else could confirm. What did they find easier because of your contribution?','List the decisions that kept a problem from happening. Pick one you can explain without taking credit for the whole team.','Try asking “Which responsibility could I take on for one project to demonstrate readiness for the next level?”'],
  change:['Picture a typical Tuesday in a new role. Which part of your current routine would you miss?','Think of two jobs where the same frustration showed up. What did the working conditions have in common?','Choose one condition and ask the same question about it in both roles. Leave space for an unknown answer.'],
  direction:['Recall one task people ask you to explain. Which part of it would you still enjoy doing on your own?','Think about one enjoyable task on a difficult day. How much did your surroundings, pace or freedom to decide matter?','Pick a small deliverable from a public job description. Make a rough version and notice which part you want to repeat.'],
  team:['Write the next handoff in a single sentence. Include what you can deliver and what still needs a decision.','Write down the exact request you heard. Circle anything you added while interpreting it.','Try “I can finish the draft today. What would you like to check before it goes out?” Adapt the task and timing to your situation.'],
  stress:['Notice the work that happens between tasks, including remembering requests and switching tools. Which transition takes the most effort?','Look for a commitment you treat as urgent even though nobody has set a deadline. Check the timing before moving other work.','Try ending one meeting with a written next step. See whether you can then put that task down until the agreed time.'],
  business:['Choose one small part of the idea that you can demonstrate with materials already at hand.','Ask a potential user about the last time they faced this problem. Which step cost them the most effort?','Try a paper version with one person. Watch where they hesitate before explaining how it works.'],
};

export function focusedCareer(cards:Card[], context:Contexts, theme:ThemeReadings, area:Area, promptIndex?:number) {
  const scene = scenes[area];
  const rows = cards.map(card => context[card.key]);
  const [a,b,c] = rows;
  const names = cards.map(({name,key}) =>
    (/ of (Wands|Pentacles|Cups|Swords)$/.test(name) ? 'the ' : '') + name +
    (key.endsWith(':reversed') ? ' reversed' : ''));
  const subject = (name:string) => name[0].toUpperCase() + name.slice(1);
  const together = [
    subject(names[0]) + ' ' + scene.strength + ' ' + a[1] + (area === 'change' ? '?' : '.'),
    'With ' + names[1] + ', ' + scene.obstacle + ' ' + b[2] + '.',
    subject(names[2]) + ' ' + scene.trial + ' ' + c[3] + '.',
  ].join(' ');
  return {
    opening: promptIndex === undefined ? scene.open : topics[area].picks[promptIndex] ?? scene.open,
    together, action: actions[area][c[0]], check: scene.check,
    notes: cards.map(({key}, i) => ({
      lead:theme[key][i], scene:scene.example[i],
      prompt: promptIndex === i ? rows[i][5] : topics[area].picks[i],
    })),
    followUps:scene.follow.map((q,i) => [q, 'Consider ' + names[i] + '. ' + exercises[area][i] + ' ' + rows[i][5]]),
  };
}
