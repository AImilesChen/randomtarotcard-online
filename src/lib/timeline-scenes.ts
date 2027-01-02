import type { Thread } from './card-threads';

export type TimelineFocus = 'general' | 'love' | 'career' | 'money';

// A situation to test against the cards, never an inference from private text.
export const moments: Record<TimelineFocus, Record<Thread,string>> = {
  general: {
    discovery: 'Imagine walking past a studio every Saturday and wondering whether you would enjoy the class. Watching the last ten minutes might tell you more than a month of reading reviews.',
    clarity: 'Imagine finding an old note that says “I have no time.” A week of calendar entries might reveal a more precise obstacle, like never having two uninterrupted hours together.',
    care: 'Think of a friend who mentions a difficult week. A visit, an errand and a quiet evening alone are three different kinds of help. Which one have they actually asked for?',
    limits: 'Picture the third time a neighbor asks for a lift. The first two rides were easy. This time you would have to miss something you were looking forward to.',
    choice: 'An invitation lands on the only evening you have free. A useful clue might be which part of the evening you find yourself trying to protect as you consider your answer.',
    pace: 'Consider a project that goes untouched until Sunday, when you try to finish everything at once. What would be different if you had the materials ready on Wednesday?',
    change: 'Picture a weekly gathering after the person who organized it moves away. You might miss the easy company more than the activity that originally brought everyone together.',
    appreciation: 'Think of a task you once needed help with and now do without thinking. The ease you barely notice today may be the clearest evidence of what you learned.',
  },
  love: {
    discovery: 'Imagine suggesting a walk instead of another evening of messages. Notice how it feels to make a small, specific invitation and give the other person room to answer.',
    clarity: 'Suppose a message goes unanswered overnight. The silence is observable. The reason for it is still open. What could you ask without first deciding what the answer must mean?',
    care: 'Picture someone telling you about a rough day while you are already planning solutions. Asking whether they want company or ideas could change the whole tone of the conversation.',
    limits: 'Imagine getting a late call when you are exhausted. “I want to hear this when I can listen properly. Can we talk tomorrow?” offers warmth and a clear stopping point.',
    choice: 'Suppose you both want more time together, but one person values spontaneity and the other needs notice. Try describing one evening that would feel good to both of you.',
    pace: 'Think of making plans for next month while you are still finding a rhythm for this week. Notice whether you feel free to suggest a slower pace without apologizing.',
    change: 'Imagine a familiar weekend ritual no longer fits a new schedule. Identify what you miss most about it before trying to recreate the exact same afternoon.',
    appreciation: 'Picture a small gesture you have come to expect, like a check-in after a difficult appointment. Try naming exactly what that gesture made easier for you.',
  },
  career: {
    discovery: 'Imagine a role sounds exciting until you read the list of duties. Asking to observe a routine handoff could show which part of the work actually interests you.',
    clarity: 'Suppose a colleague calls a draft “almost there.” Asking them to point to one paragraph that needs work can turn vague feedback into a decision you can make today.',
    care: 'Imagine a teammate asking for help just before a deadline. A ten-minute walkthrough might leave them better equipped for the next attempt than taking over the assignment yourself.',
    limits: 'Picture a new request that arrives marked urgent. Putting it beside your current deadline makes a useful question possible. Which piece of work can move if this comes first?',
    choice: 'Imagine two projects that both look good on paper. Compare an ordinary Tuesday on each one. Who would you learn from, and what would you spend most of the day doing?',
    pace: 'Think of a draft that keeps missing review because you wait until every section is complete. An early outline might expose a mistaken assumption while it is still cheap to change.',
    change: 'Suppose a project you helped launch now has a different owner. Which responsibilities still need your judgment, and which ones have stayed with you simply through habit?',
    appreciation: 'Picture a meeting where a problem never comes up because you caught it last week. How could you make that contribution visible in one sentence without retelling the whole project?',
  },
  money: {
    discovery: 'Imagine a hobby catches your attention. Which part feels most appealing when you picture borrowing the equipment for an afternoon and leaving the shopping out of the story?',
    clarity: 'Suppose you describe a purchase as a necessity. Try finishing the sentence “I need it because…” twice, once for the practical reason and once for the feeling behind it.',
    care: 'Think of choosing a gift for a friend. Recall a time you felt especially seen by someone. Which detail made the difference, and how much did that detail depend on price?',
    limits: 'Picture a group dinner where someone suggests a more expensive venue. Rehearse a sentence that expresses your preference without requiring you to explain your private circumstances.',
    choice: 'Imagine choosing between convenience and a familiar routine. Name the benefit you would miss most if each option disappeared. The answer may surprise you once the prices are out of sight.',
    pace: 'Picture a countdown on a shopping page. Imagine the same object on an ordinary Tuesday with no timer beside it. What still appeals to you about owning it?',
    change: 'Think of an expense that made sense during a very different season of life. What has changed in your routine since then, and which old expectations are still attached to it?',
    appreciation: 'Imagine finding something you already own that quietly makes every morning easier. Which quality has held its value for you long after the excitement of buying it faded?',
  }
};

export const paths: Record<Thread,[string,string,string]> = {
  discovery: ['Give curiosity a small test','where you first made room for an unfamiliar idea','you get a chance to try something while the stakes are still low'],
  clarity: ['Separate the facts from the story','which details you had to fill in for yourself','one detail becomes clear enough to revise your first impression'],
  care: ['Find out what kind of help fits','whose needs you learned to notice first','someone has room to say what would actually help'],
  limits: ['Notice the cost of saying yes','what you once agreed to carry and for how long','a limit becomes visible before you reach it'],
  choice: ['Name what matters in this choice','which value shaped the first decision','you can explain a choice without needing every doubt to disappear'],
  pace: ['Find a rhythm you can repeat','what set the pace the first time around','you can sustain a useful rhythm on an ordinary day'],
  change: ['Decide what to take with you','what you had to leave behind to get this far','a familiar situation leaves room for a different response'],
  appreciation: ['Notice what is already working','which effort went largely unnoticed at the time','you recognize a small gain that used to escape your attention'],
};
