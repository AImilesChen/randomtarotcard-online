import { followUp } from './love-setup';

// Editorial example only. Deliberately separate from saved hands and checkout.
const pairs = [
  { title: 'Hope & evidence', cards: [
    ['ace-of-pentacles','Ace of Pentacles','Your hope',false],
    ['three-of-pentacles','Three of Pentacles','What you see',true],
  ]},
  { title: 'Pattern & perspective', cards: [
    ['ten-of-pentacles','Ten of Pentacles','The pattern',false],
    ['queen-of-swords','Queen of Swords','Another view',true],
  ]},
  { title: 'Action & boundaries', cards: [
    ['knight-of-pentacles','Knight of Pentacles','Your next step',false],
    ['the-fool','The Fool','Your boundary',false],
  ]},
] as const;

const readings = [
  {
    title: 'Is the effort mutual?',
    opening: 'There’s room for a real connection here, but shared effort is still an open question. Look for who helps a plan happen once someone suggests it.',
    notes: [
      'The Ace offers a beginning. The reversed Three asks who’s building on it. An enthusiastic “sometime!” can feel promising. Suggesting a day or finding another time takes a little more work.',
      'The Ten pictures a life with room for two. The reversed Queen raises a caution about filling in gaps. A short reply could mean a busy afternoon. A repeated pattern of leaving every decision to you tells you more.',
      'The Knight favors one clear invitation. The Fool leaves room for a surprise, including the possibility that you’d enjoy the plan on your own. Keep your day yours while you wait.',
    ],
    signal: 'The reversed Three of Pentacles puts the emphasis on cooperation. If Saturday doesn’t work, do they suggest Sunday? A counteroffer tells you more than the speed of a reply.',
  },
  {
    title: 'Should I reach out again?',
    opening: 'If your last exchange was welcome and no invitation is already waiting for an answer, one clear message is a reasonable next step. If they’ve asked for space, leave it there.',
    notes: [
      'The Ace suggests making one specific offer. The reversed Three warns against turning it into a whole plan before the other person joins in. A coffee invitation is enough.',
      'The Ten can make a single message feel like a decision about the future. The reversed Queen suggests rereading the last exchange literally. Was there an unanswered question, a clear no, or simply a natural end to the conversation?',
      'The Knight is comfortable with a slow response. The Fool asks what you’d do with your afternoon if you weren’t waiting by the phone. Make that plan before you send anything.',
    ],
    signal: 'The Queen of Swords reversed is a reminder to check what was actually said. If they set a boundary, honor it. If they suggested a time to reconnect, wait for that time.',
  },
  {
    title: 'How might I meet someone new?',
    opening: 'These cards can’t give a date. They point to a practical way to make another encounter more likely. Choose a place you’d happily visit more than once.',
    notes: [
      'The Ace offers a place to begin. The reversed Three asks whether your routine gives people time to get to know you. A one-off event can be fun, but a weekly class gives you another chance to say hello.',
      'The Ten evokes belonging. The reversed Queen invites you to reconsider a quick first impression. Someone quiet at a crowded gathering might be easier to talk to while you’re putting chairs away together.',
      'The Knight suggests returning at the same time next week. The Fool gives you permission to try something unfamiliar and leave if you don’t enjoy it. Meeting someone is only one possible good outcome.',
    ],
    signal: 'Take the Ten of Pentacles as a cue to look for a place where you can belong. Notice whether people make room for newcomers, introduce themselves and include you in a shared activity.',
  },
];

export function mountLoveSample(stage: HTMLElement, back: () => void) {
  const root = document.createElement('section');
  root.className = 'scene loveSix';
  stage.replaceChildren(root);
  const flipped: number[] = [];
  const invitation = '“I enjoyed our last walk. Would you like to meet by the park on Saturday?”';

  function board(done: boolean) {
    return '<div class="loveBoard">' + pairs.map(({title,cards}, i) =>
      '<section><h2><small>0' + (i+1) + '</small>' + title + '</h2><div>' +
      cards.map(([id,name,role,reversed],j) => {
        const k = i*2+j;
        const shown = flipped.includes(k);
        const label = name + (reversed ? ' · Reversed' : ' · Upright');
        const art = shown ? '<img src="/cards/' + id + '.webp" class="' + (reversed ? 'inverted' : '') + '" width="300" height="527" alt="' + label + '">'
          : '<span class="loveBack"></span>';
        return '<div class="loveSlot">' +
          (done ? art : '<button type="button" data-flip="' + k + '" aria-label="' + (shown ? label : 'Reveal ' + role) + '" aria-disabled="' + shown + '">' + art + '</button>') +
          '<b>' + role + '</b><span>' + (shown ? name + (reversed ? ' ↓' : '') : '') + '</span></div>';
      }).join('') + '</div></section>').join('') + '</div>';
  }

  function picks() {
    const count = flipped.length;
    root.innerHTML = '<button type="button" class="loveReturn">← Back to Love Tarot</button>' +
      '<div class="loveKicker">Six-card example · Fixed cards</div><h1>Is it mutual?</h1>' +
      '<p>Turn over each pair to compare what you hope for with what you can observe.</p>' +
      '<div class="pairProgress" role="status">' + count + ' of 6 revealed</div>' + board(false) +
      '<div class="lovePickActions"><button type="button" class="btn primary" data-all>' + (count === 6 ? 'Read the three pairs →' : 'Reveal remaining cards') + '</button>' +
      '<button type="button" class="loveUndo"' + (!count ? ' disabled' : '') + '>Undo last flip</button></div>';
    root.querySelector<HTMLButtonElement>('.loveReturn')!.onclick = back;
    const buttons = root.querySelectorAll<HTMLButtonElement>('[data-flip]');
    buttons.forEach((button,i) => button.onclick = () => {
      if (flipped.includes(i)) return;
      flipped.push(i);
      picks();
      root.querySelector<HTMLElement>('[data-flip][aria-disabled="false"],[data-all]')!.focus();
    });
    root.querySelector<HTMLButtonElement>('.loveUndo')!.onclick = () => {
      const last = flipped.pop();
      picks();
      root.querySelector<HTMLElement>('[data-flip="' + last + '"]')!.focus();
    };
    root.querySelector<HTMLButtonElement>('[data-all]')!.onclick = () => {
      if (count === 6) return result();
      for (let i=0; i<6; i++) if (!flipped.includes(i)) flipped.push(i);
      picks();
      root.querySelector<HTMLElement>('[data-all]')!.focus();
    };
  }

  function result() {
    root.classList.add('readingPairs');
    root.innerHTML = '<button type="button" class="loveReturn">← Back to Love Tarot</button>' +
      '<div class="loveKicker">Six-card example · Three pairs</div><h1>One spread, three questions</h1>' +
      '<p>Choose an example question to see how the same cards read differently.</p>' +
      '<div class="lovePrompts lenses" role="group" aria-label="Example questions">' +
      readings.map(r => '<button type="button">' + r.title + '</button>').join('') + '</div>' +
      '<div class="loveVerdict" role="status"></div>' + board(true) +
      '<div class="loveAnalysis"></div><button type="button" class="btn primary" data-own>Draw My Own Three Cards</button>';
    root.querySelector<HTMLButtonElement>('.loveReturn')!.onclick = back;
    root.querySelector<HTMLButtonElement>('[data-own]')!.onclick = back;
    const lenses = root.querySelectorAll<HTMLButtonElement>('.lenses button');
    const analysis = root.querySelector<HTMLElement>('.loveAnalysis')!;
    function read(index: number) {
      const reading = readings[index];
      const newLove = index === 2;
      const phrase = newLove ? '“I’m new here. What was your first session like?”' : invitation;
      lenses.forEach((button,i) => button.setAttribute('aria-pressed', String(index === i)));
      root.querySelector('.loveVerdict')!.textContent = reading.opening;
      analysis.innerHTML = '<section class="guidedTogether">' + reading.notes.map((note,i) =>
        '<h2>' + pairs[i].title + '</h2><p>' + note + '</p>').join('') +
        '<h3>One thing to try</h3><p>' + (newLove ? 'Look up one event that meets twice this month. Put both dates on your calendar.' :
          index === 1 ? 'Check whether a reply is already pending. If it is, put the phone down and keep your plans.' :
          'Think of the last two plans you made together. Who suggested the time, and who followed through?') + '</p></section>';
      followUp(analysis,[
        ['What signs matter?',reading.signal],
        ['What could I say?', (newLove ? 'At a pause in the activity, try ' : 'If contact is welcome and there’s no unanswered invitation, try ') + phrase],
        ['When should I step back?',newLove ? 'If conversation feels one-sided, return to the activity. The Fool gives you room to explore another group without treating this one as a failure.' :
          'Take the Fool as permission to leave the outcome open. A request for space is enough to stop. If you have already invited them and heard nothing, leave the next move to them.'],
      ]);
      const sample = document.createElement('details');
      sample.className = 'loveReportDemo';
      sample.innerHTML = '<summary>Preview the $6.99 report <span>Example only · No checkout</span></summary>' +
        '<h2>' + reading.title + '</h2><p>A sample of the seven-day plan from this reading</p><ol>' +
        (newLove ? [
          'Pick an activity you’d enjoy on your own.', 'Find a group that meets regularly.', 'Make room in your calendar for two visits.',
          'Practice a short introduction. ' + phrase, 'Try the activity or ask a host about joining.', 'Write down when you felt most at ease.', 'Choose whether to return based on your enjoyment.',
        ] : [
          index === 1 ? 'Reread the last message for an explicit request or a pending invitation.' : 'List two recent plans and who initiated each.',
          'Write down one fact and one hope about the connection.', 'Choose a plan you would enjoy anyway.',
          'Only if contact is welcome and no reply is pending, consider an invitation. ' + phrase,
          'Leave room for a reply. Keep a commitment to yourself.', 'Notice whether they made a concrete suggestion of their own.',
          'Decide how much effort feels sustainable. Honor a request for distance at every step.',
        ]).map((line,i)=>'<li><b>Day ' + (i+1) + '</b> ' + line + '</li>').join('') + '</ol>';
      analysis.append(sample);
    }
    lenses.forEach((button,i) => button.onclick = () => read(i));
    read(0);
    stage.focus({preventScroll:true});
    scrollTo(0,0);
  }
  picks();
}
