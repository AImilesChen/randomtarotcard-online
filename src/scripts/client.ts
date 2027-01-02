import { guestScope, currentCard, resolveDay, remember, drawKey, record, type DayState } from './journal-data';
import { readingFile } from './reading-files';
import { readingOffer, bindOffer } from './reading-offer';
import { reportPrice } from '../lib/report-price';
import {
  sizes,
  pickLabels,
  spreads,
  themeFor, decisionLabels,
  validateTheme,
  shuffle,
  encode,
  decode,
  entries,
  save,
  forget,
  dailyDraw,
  localDate,
  parseDrawDate,
} from '../lib/model';
import type { Entry, Picked, Reading, Spread, ThemeReadings } from '../lib/model';
import type { Deck } from '../lib/content';
import { validateGuides, type SingleGuide } from '../lib/one-card';
import { loveReading, validateLove } from '../lib/love';
import { topicSetup } from './love-setup';
import { situations } from '../lib/love-focus';
import { moneySetup } from './money-setup';
import careerTopics from '../../content/career-topics.json';
import { undoLastPick, readTogether } from '../lib/free-reading';
import { pageOffset, browseDeck, selectedCard } from '../lib/generator';
import { enableMeaningReturn, setupMeaningGuide } from './meaning';
import { setupAccount, signedIn, request as accountRequest } from './account';
import { setupNavigation } from './navigation';
import { endReplay, setupAnalytics, metric } from './analytics';

if (location.search === '?view=saved' && location.hash.startsWith('#saved=')) {
  history.replaceState(null, '', '/' + location.hash);
}

const el = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const ids = new Set(document.body.dataset.ids!.split(','));
const dialog = el<HTMLDialogElement>('#dialog');
const stage = el('#stage'),
  setup = el('#setup'),
  fan = el('#fan'),
  picker = el('#picker');
const tool = el('#workspace')?.dataset.tool;
const meaningGuide = el('article.meaningGuide');
if (meaningGuide) setupMeaningGuide(meaningGuide);
const directory = el('#spread-guide');
const pairTool = el('#pair-tool');
if (pairTool) {
  // Remember one intent while the route-specific module is in flight.
  const entry = pairTool.querySelectorAll<HTMLButtonElement>('.pairChoose, #pair-draw');
  let queued: HTMLButtonElement | undefined;
  const queue = (event: Event) => {
    queued = event.currentTarget as HTMLButtonElement;
    el('#pair-notice').textContent = 'Loading cards…';
  };
  entry.forEach(button => {
    button.addEventListener('click', queue);
    button.disabled = false;
  });
  void import('./combinations')
    .then(({ setupPairs }) => {
      entry.forEach(button => button.removeEventListener('click', queue));
      setupPairs(pairTool);
      if (queued?.isConnected && !dialog.open) queued.click();
    })
    .catch(() => {
      entry.forEach(button => { button.disabled = true; });
      el('#pair-notice').textContent = '';
      el('#pair-unavailable').hidden = false;
    });
}
const birth = el('#birth');
if (birth) {
  void import('./birth')
    .then(({setupBirth}) => setupBirth(birth))
    .catch(() => { el('#birth-unavailable').setAttribute('role', 'alert'); });
}
directory?.addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-spread]');
  if (link) metric('spread_opened', 'spreads', link.dataset.spread);
});
setupAnalytics(() => {
  if (el('article.detail')) metric('card_meaning_viewed', 'detail', undefined, 'direct');
  else if (pairTool) metric('tool_view', 'combinations');
  else if (directory) metric('tool_view', 'spreads');
  else if (tool || el('#library')) metric('tool_view', tool || 'library');
});
const question = el<HTMLInputElement | HTMLTextAreaElement>('#question');
const love = tool === 'love' ? topicSetup(setup, el<HTMLTextAreaElement>('#question'), situations, 'love') : undefined;
const career = tool === 'career' ? topicSetup(setup, el<HTMLTextAreaElement>('#question'), careerTopics, 'career') : undefined;
const moneyGuide = tool === 'money' ? moneySetup(setup, () => {
  if (selecting) { selectScreen(); focusStage(); }
  else draw();
}) : undefined;
const guidedTopic = love ?? career ?? moneyGuide;
const pickPositions: number[] = [];
const yesTool = tool === 'yes-no';
const freeReading = tool === 'free-reading';
const timeline = tool === 'three-card';
const guidedTool = timeline ? 'three' : themeFor(tool);
const sixTool = tool === 'six-card';
const nextTool = tool === 'next';
const focusedSpread = timeline || sixTool || nextTool;
const guidedPicks = freeReading || sixTool || !!guidedTool;
const prompts = {
  three: ['What shaped this situation?', 'What can you notice or influence now?', 'Where might this pattern lead?'],
  love3: ['What helps you feel close to someone?', 'What keeps happening between you?', 'What could you say or do next?'],
  career3: ['What have you handled well before?', 'Where does this task usually get stuck?', 'What could you test once, on a small scale?'],
  next3: ['What is happening right now?', 'What is one thing you can try?', 'What change could you notice afterward?'],
  money3: ['What caught your attention first?', 'What two things mattered to you?', 'What could you notice without spending anything?'],
};
function labelReadingTop(label: string) {
  document.querySelectorAll('[data-action="reading-top"]').forEach(link => link.textContent = label);
}
const home = tool === 'home',
  generator = tool === 'generator',
  singleDraw = home || generator,
  daily = tool === 'daily';
type TimelineFocus = import('../lib/timeline').TimelineFocus;
let timeFocus: TimelineFocus = 'general';
if (daily || focusedSpread) {
  const placeholders:Record<string,string> = nextTool ? {
    general:'I feel stuck. What could I try today?', love:'How could I reopen a difficult conversation?',
    career:'What could I do while I wait for feedback?', money:'How could I handle the pressure to spend?'
  } : sixTool ? {
    general:'What should I consider before making this decision?', love:'Should I give this relationship another chance?',
    career:'Should I accept this new opportunity?', money:'What is influencing my spending decisions?'
  } : timeline ? {
    general:'What pattern am I ready to change?', love:'How has our way of communicating changed?',
    career:'What can I learn from my last role?', money:'What shapes my spending habits?'
  } : {
    general:'What should I focus on today?', love:'What might help us feel closer today?',
    work:'What deserves my attention at work?', money:'What shapes my spending today?'
  };
  const buttons = setup.querySelectorAll<HTMLButtonElement>('[data-lens]');
  buttons.forEach(b => b.onclick = () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(b===other)));
    if (focusedSpread) timeFocus = b.dataset.lens as TimelineFocus;
    question.placeholder = placeholders[b.dataset.lens!];
  });
}
const mobile = matchMedia('(max-width: 760px)');
setupNavigation();
setupAccount();
if(import.meta.env.PUBLIC_REPORT_PILOT!=='1'){
  const floating = document.querySelector<HTMLButtonElement>('#feedbackFloat');
  if (floating) {
    floating.addEventListener('click', async () => {
      endReplay();
      try {
        const { compose } = await import('./feedback');
        compose(floating);
      } catch {
        notice('Feedback is offline. Try Contact.');
      }
    });

    // Only yield the corner when a control would actually be covered.
    const controls = (daily ? '.dayText,.dayInsight,#tonight,.readingOffer,' : '') + 'a[href],button,input,textarea,select,summary,[role="button"]' +
      (guidedTopic || focusedSpread ? ',.nextGuide p,.nextResult .summary,.guidedTogether,.timeQuery,#timeHint,.sixGuide p,.timePick .slots,.freeConnections,.readingConnect,.explanation,.loveFocus,#loveHelp,.readingOffer,.loveBoard,.loveReply,.loveVerdict,.loveReportDemo,.lovePickActions' : '');
    let observer: IntersectionObserver | undefined;
    const overlaps = new Set<Element>();
    const place = () => {
      observer?.disconnect();
      overlaps.clear();
      floating.removeAttribute('data-obscured');
      const { top, left, bottom, right, width } = floating.getBoundingClientRect();
      if (!width) return;
      const { clientWidth, clientHeight } = document.documentElement;
      observer = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.target.isConnected) overlaps.add(e.target);
          else overlaps.delete(e.target);
        }
        floating.toggleAttribute('data-obscured', overlaps.size > 0);
      }, { rootMargin: [-top, right-clientWidth, bottom-clientHeight, -left].map(n => Math.ceil(n + 3) + 'px').join(' ') });
      document.querySelectorAll('main :is(' + controls + '),footer :is(' + controls + ')')
        .forEach(el => observer!.observe(el));
    };
    new ResizeObserver(place).observe(floating);
    window.addEventListener('resize', place);
    const main = document.querySelector('main');
    if (main) new MutationObserver(records => {
      const watch = (node: Node, added: boolean) => {
        if (!(node instanceof Element)) return;
        const update = (el: Element) => {
          if (added) observer?.observe(el);
          else {
            observer?.unobserve(el);
            overlaps.delete(el);
          }
        };
        if (node.matches(controls)) update(node);
        node.querySelectorAll(controls).forEach(update);
      };
      for (const record of records) {
        record.removedNodes.forEach(node => watch(node, false));
        record.addedNodes.forEach(node => watch(node, true));
      }
      floating.toggleAttribute('data-obscured', overlaps.size > 0);
    }).observe(main, {childList:true, subtree:true});
  }
}
if (tool || pairTool || el('#library'))
  enableMeaningReturn(
    () => {
      syncHash();
      if (daily) refreshDay();
    },
    () => {
      if (pairTool) return;
      if (!tool || (source === 'own' && !meaningCounted)) {
        meaningCounted = metric(
          'card_meaning_viewed',
          tool || 'library',
          reading?.spread,
          tool ? 'result' : 'library',
        );
      }
    },
  );
let pile: Picked[] = [],
  chosen: Picked[] = [],
  offset = 0;
let reading: Reading | undefined,
  source: 'own' | 'saved' | 'shared' = 'own';
let spread: Spread = 'one',
  pickMode = false,
  selecting = false;
let data: Deck;
const decks = new Map<string, Promise<Deck>>();
let savedEntry: Entry | undefined;
let pendingDelete = '',
  messageTimer = 0;
const themeRequests = new Map<string, Promise<ThemeReadings>>();
type Combined = {
  depth?: import('../lib/reading-depth').Depth;
  opening?: string;
  followUps?: string[][];
  together: string;
  action: string;
  check?: string;
  notes: { scene: string; prompt: string; lead?: string; picture?:string; application?:string }[];
};
async function loadTimeline() {
  const [response, guides, { validateTimeline, deepenTimeline }] = await Promise.all([
    readingFile('/three-context.json', AbortSignal.timeout(6500)), loadSingles(), import('../lib/timeline')
  ]);
  if (!response.ok) throw Error('Three-card guide unavailable');
  const context = validateTimeline(await response.json(), ids);
  return (cards: Picked[], deck: Deck) => deepenTimeline(cards, deck, context, guides,
    timeline && source === 'own' ? timeFocus : 'general');
}
const contextUrls = { next3: '/single-readings.json', career3: '/career-context.json', money3: '/money-context.json', love3: '/love-context.json' };
const guidedSpread = (kind: Spread): kind is keyof typeof contextUrls => Object.hasOwn(contextUrls, kind);
async function loadContext(kind: keyof typeof contextUrls) {
  if (kind === 'next3') {
    const [{ nextReading }, guides] = await Promise.all([import('../lib/next'), loadSingles()]);
    return (cards: {key:string, name:string}[], theme:ThemeReadings) =>
      nextReading(cards, theme, data.sides, guides, nextTool && source === 'own' ? timeFocus : 'general');
  }
  const response = await readingFile(contextUrls[kind], AbortSignal.timeout(6500));
  if (!response.ok) throw Error('Spread notes unavailable');
  const value = await response.json();
  if (kind === 'money3') {
    const [{ validateMoney, moneyReading, focusedMoney }, enrich] = await Promise.all([
      import('../lib/money'), moneyGuide ? import('../lib/money-depth') : undefined,
    ]);
    const context = validateMoney(value, ids);
    return (cards: {key: string, name: string}[], theme: ThemeReadings) => {
      const area = source === 'own' ? moneyGuide?.focus : undefined;
      const base = area ? focusedMoney(cards, context, area, moneyGuide?.promptIndex) : moneyReading(cards, context, theme);
      return enrich ? enrich.moneyDepth(cards, context, base, area) : base;
    };
  }
  if (kind === 'career3') {
    const { validateCareer, careerReading } = await import('../lib/career');
    const context = validateCareer(value, ids);
    const [focused, enrich] = await Promise.all([
      career ? import('../lib/career-situations') : undefined,
      career ? import('../lib/career-depth') : undefined,
    ]);
    return (cards: {key: string, name: string}[], theme: ThemeReadings) => {
      const area = source === 'own' ? career?.focus : undefined;
      const base = focused && area ? focused.focusedCareer(cards,context,theme,area,career?.promptIndex) :
        careerReading(cards,context,theme[cards[2].key][2]);
      return enrich ? enrich.careerDepth(cards,context,theme,base,area) : base;
    };
  }
  const context = validateLove(value, ids);
  const [focused, enrich] = await Promise.all([
    love ? import('../lib/love-situations') : undefined, love ? import('../lib/love-depth') : undefined,
  ]);
  return (cards: {key: string, name: string}[], theme: ThemeReadings) => {
    const area = source === 'own' ? love?.focus : undefined;
    const base = focused && area ? focused.focusedLove(cards, context, area, love?.promptIndex) : loveReading(cards, context);
    return enrich ? enrich.loveDepth(cards, context, theme, base, area) : base;
  };
}
function loadTheme(kind: Spread) {
  const layout = spreads[kind];
  if (!('readings' in layout)) return;
  const url = layout.readings;
  const pending = themeRequests.get(url);
  if (pending) return pending;
  const request = readingFile(url)
    .then(response => {
      if (!response.ok) throw Error('Spread readings unavailable');
      return response.json();
    })
    .then(value => validateTheme(value, ids))
    .catch(error => { themeRequests.delete(url); throw error; });
  themeRequests.set(url, request);
  return request;
}
const icon = (name: string) => `<i aria-hidden="true" class="icon ${name}"></i>`;
const button = (action: string, label: string, style = '', glyph = '') =>
  `<button class="btn ${style}" data-action="${action}">${glyph ? icon(glyph) : ''}${label}</button>`;
const direction = (c: Picked) => (c.reversed ? 'reversed' : 'upright');
const side = (c: Picked) => data.sides[c.id + ':' + direction(c)];
const display = (c: Picked) => (c.reversed ? 'Reversed' : 'Upright');
const face = (c: Picked) =>
  `<img class="face ${direction(c)}" src="/cards/${c.id}.webp" width="300" height="527" alt="${side(c).name}, ${direction(c)}">`;
const detail = (c: Picked) => `<a class="moreLink" data-orientation="${direction(c)}" href="/tarot-card-meanings/${c.id}">View Full Meaning</a>`;
const u = (key: string) => data.language[key];

document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && (img.src.includes('/cards/') || img.src.includes('/thumbs/'))) {
      const note = document.createElement('span');
      note.className = 'missing';
      note.textContent = img.alt + '. The picture couldn’t load. You can still read the meaning below.';
      img.replaceWith(note);
    }
  },
  true,
);
function notice(s: string) {
  clearTimeout(messageTimer);
  el('#toast').textContent = s;
  messageTimer = window.setTimeout(() => (el('#toast').textContent = ''), 4200);
}
function clearNotice() {
  clearTimeout(messageTimer);
  el('#toast').textContent = '';
}
function modal(title: string, body: string, glyph = 'sparkles') {
  dialog.innerHTML = `<button class="dismiss" data-action="close" aria-label="Close">${icon('close')}</button>
 <div class="seal">${icon(glyph)}</div><h2 id="dialog-title">${title}</h2>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true });
}
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
});
function focusStage() {
  stage.focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'instant' });
}
let depth: IntersectionObserver | undefined;
function observeReading() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected || source !== 'own' || !stage.contains(target)) continue;
      observer.unobserve(target);
      metric(target.classList.contains('topicStart') ? 'single_topics_viewed' : 'single_practice_viewed', tool, 'one', mode);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  depth = observer;
  stage.querySelectorAll('.topicStart,.practiceStart').forEach(el => observer.observe(el));
}
let clearDaily: (() => void) | undefined;
let clearOffer: (() => void) | undefined;
function show(markup: string, focus = true) {
  depth?.disconnect();
  endReplay();
  if (guidedTool || sixTool) {
    if (!guidedTopic && !focusedSpread) {
      el('#guidedFocus').hidden = true;
      el('#guidedFocus span').textContent = '';
    }
    document.querySelectorAll<HTMLButtonElement>('.topicGuide [data-action$="-prompt"]').forEach(b => b.disabled = true);
  }
  setup.hidden = true;
  stage.hidden = false;
  clearDaily?.();
  clearDaily = undefined;
  clearOffer?.();
  clearOffer = undefined;
  stage.innerHTML = markup;
  if (focusedSpread && source === 'own') {
    const note = stage.querySelector<HTMLElement>('.timeQuery');
    if (note) {
      note.textContent = question.value.trim();
      note.hidden = !note.textContent;
    }
  }
  labelReadingTop(daily ? 'Back to Today’s Reading ↑' : selecting ? 'Back to My Selection ↑' : 'Back to My Reading ↑');
  if (focus) focusStage();
}
function clearHash() {
  if (location.hash) history.replaceState(null, '', location.pathname);
}
function reset() {
  depth?.disconnect();
  measuring = meaningCounted = shared = false;
  clearNotice();
  dialog.close();
  clearHash();
  if (question) question.value = '';
  guidedTopic?.reset();
  if (focusedSpread) {
    setup.querySelector<HTMLButtonElement>('[data-lens="general"]')!.click();
    editTime(false);
  }
  chosen = [];
  pickPositions.length = 0;
  pile = [];
  selecting = false;
  reading = undefined;
  savedEntry = undefined;
  source = 'own';
  if (guidedTool || sixTool) {
    el('#guidedStatus').textContent = '';
    labelReadingTop('Back to the Cards ↑');
    document.querySelectorAll<HTMLButtonElement>('.topicGuide [data-action$="-prompt"]').forEach(b => b.disabled = false);
  }
  if (daily) labelReadingTop('Back to the Card ↑');
  stage.hidden = true;
  clearDaily?.();
  clearDaily = undefined;
  clearOffer?.();
  clearOffer = undefined;
  stage.replaceChildren();
  setup.hidden = false;
  if (yesTool) {
    labelReadingTop('Back to the Card ↑');
    syncExamples();
    el('.answerCard').focus({ preventScroll: true });
  } else if (freeReading) {
    el<HTMLDetailsElement>('#readingQuestion').open = false;
    labelReadingTop('Back to Spreads ↑');
    el('[name="spread"]:checked').focus({ preventScroll: true });
  } else if (generator) {
    const resumePick = pickMode;
    pickMode = false;
    setMode(false);
    if (resumePick) setMode(true);
    if (!dialog.open) focusMode();
  } else setup.querySelector<HTMLElement>(guidedTopic ? '.loveChoices button' : '[data-action="start"]')?.focus({ preventScroll: true });
  scrollTo(0, 0);
}
function fresh(retry = 'retry-shuffle') {
  const reversed = el<HTMLInputElement>('#reverse')?.checked ?? true;
  try {
    pile = shuffle([...ids], generator || reversed);
    chosen = [];
    pickPositions.length = 0;
    offset = 0;
    return true;
  } catch {
    modal(
      'Shuffle the Deck',
      '<p>We couldn’t shuffle the deck. Please try again.</p>' +
        button(retry, 'Try Again', 'primary'),
      'shuffle',
    );
    return false;
  }
}
function setMode(pick: boolean) {
  if (pick && !pile.length && !fresh('pick')) return;
  pickMode = pick;
  fan.hidden = pick;
  picker.hidden = !pick;
  el('.home .primary[data-action="start"]').hidden = pick;
  el('[data-action="random"]').setAttribute('aria-pressed', String(!pick));
  el('[data-action="pick"]').setAttribute('aria-pressed', String(pick));
  if (pick) renderPicker();
}

function focusMode() {
  setup.querySelector<HTMLElement>('.modes [aria-pressed=true]')?.focus({ preventScroll: true });
}

function changeMode(pick: boolean) {
  if (pick === pickMode) return;
  setMode(pick);
  if (pickMode === pick) metric('draw_mode_selected', tool, 'one', pick ? 'pick' : 'random');
}

function shuffleDeck() {
  if (!fresh('shuffle-deck')) return;
  if (pickMode) renderPicker();
  metric('deck_shuffled', tool, 'one', pickMode ? 'pick' : 'random');
  const status = el('.deckStatus');
  status.textContent = 'Shuffled ✓';
  clearTimeout(shuffleTimer);
  shuffleTimer = window.setTimeout(() => (status.textContent = ''), 1800);
  if (reducedMotion.matches || !fan.animate) return;
  for (const back of (pickMode ? picker : fan).querySelectorAll<HTMLElement>('.back')) {
    back.animate([{transform: 'translateY(6px) rotate(-4deg)', offset: .42},
      {transform: 'translateY(6px) rotate(4deg)', offset: .58}], {duration: 420, easing:'ease-in-out'});
  }
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let shuffleTimer = 0;
function generatorDraw(index: number) {
  if (reading || setup.hidden || (!pile.length && !fresh()) || !pile[index]) return;
  begin('one', pickMode ? 'pick' : 'random');
  const card = selectedCard(pile[index], el<HTMLInputElement>('#reverse').checked);
  const selected = pickMode ? picker.querySelector<HTMLElement>('[data-index="' + index + '"]') : fan;
  void reveal({ spread: 'one', cards: [card] }, 'own', selected);
}

function openGenerator(action: string) {
  if (reading) reset();
  if (action !== 'deck-top') changeMode(action === 'try-pick');
  focusMode();
  scrollTo({top: 0, behavior: 'instant'});
}

if (generator) {
  browseDeck(picker, window, forward => {
    if (!reading && pickMode) shiftDeck(forward);
  });
  picker.addEventListener('keydown', e => {
    if (reading || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const onCard = (e.target as Element).closest('[data-index]');
    shiftDeck(e.key === 'ArrowRight');
    if (onCard) picker.querySelector<HTMLElement>('[data-index]')?.focus({preventScroll:true});
  });
}
function batchSize() {
  return generator ? (mobile.matches ? 5 : 7) : mobile.matches ? 6 : innerWidth < 1160 ? 9 : 13;
}
function renderPicker() {
  const n = batchSize();
  const backs = pile
    .slice(offset, offset + n)
    .map((_, i) => {
      const angle = i - (Math.min(n, pile.length - offset) - 1) / 2;
      return `<button class="back" data-index="${offset + i}" style="--n:${angle};--sq:${angle * angle};z-index:${20 - Math.ceil(Math.abs(angle))}" aria-label="Face-down card ${offset + i + 1}"></button>`;
    })
    .join('');
  const remaining = sizes[spread] - chosen.length;
  const prompt = guidedTopic ? (remaining === 3 ? 'Pick 3 Cards' : remaining === 2 ? 'Pick 2 More Cards' : 'Pick Your Last Card') : timeline || nextTool ? 'Pick ' + (chosen.length + 1) + ' of 3 · ' + pickLabels(spread)[chosen.length] : generator || spread === 'one'
    ? 'Pick one card'
    : guidedPicks
      ? `Pick card ${chosen.length + 1} of ${sizes[spread]} · ${readingPosition(spread, chosen.length)}`
      : remaining === 1
        ? 'Choose one more card.'
        : `Choose ${remaining} more cards.`;
  const end = Math.min(offset + n, pile.length);
  const range = (generator || guidedPicks) && offset + 1 === end
    ? `Card ${end} of ${pile.length}`
    : `${generator || timeline || nextTool ? 'Cards ' : ''}${offset + 1}–${end}${generator || timeline || nextTool ? ' of ' : ' / '}${pile.length}`;
  const nav = `<div class="pager">
 <button data-action="prev" aria-label="Previous cards">${icon('left')}</button>
 <span${guidedTool ? '' : ' aria-live="polite"'}>${prompt}<small${guidedTool ? ' aria-live="polite"' : ''}>${range}</small></span>
 <button data-action="next" aria-label="Next cards">${icon('right')}</button></div>`;
  const row = `<div class="${generator ? 'fan' : 'row'}">${backs}</div>`;
  (generator ? picker : el('#choice')).innerHTML = generator ? row + nav : nav + row;
}
function shiftDeck(forward: boolean) {
  const n = batchSize();
  offset = pageOffset(offset, n, pile.length, forward);
  if (generator) metric('deck_browsed', tool, 'one', 'pick');
  renderPicker();
  el('[data-action="' + (forward ? 'next' : 'prev') + '"]').focus({ preventScroll: true });
}
let lastBatch = batchSize();
window.addEventListener('resize', () => {
  const n = batchSize();
  if (n === lastBatch) return;
  lastBatch = n;
  if ((pickMode && !reading) || (selecting && chosen.length < sizes[spread])) {
    const active = guidedTool ? (document.activeElement as HTMLElement)?.dataset?.index : undefined;
    offset = Math.floor((active !== undefined ? Number(active) : offset) / n) * n;
    renderPicker();
    if (active !== undefined) el('[data-index="' + active + '"]')?.focus({ preventScroll: true });
  }
});
el('#reverse')?.addEventListener('change', () => {
  if (generator) metric('reversal_toggled', tool, 'one', pickMode ? 'pick' : 'random');
});
function readingPosition(kind: Spread, i: number) {
  return (kind === 'love3' || kind === 'career3' || kind === 'money3') && source === 'own' && guidedTopic?.current ? guidedTopic.current.slots[i] : pickLabels(kind)[i];
}
function positionLabel(kind: Spread, i: number) {
  const label = readingPosition(kind,i);
  if (kind !== 'money3' || i === 0 || (moneyGuide?.focus && source === 'own')) return label;
  return '<i class="fullPosition">' + label + '</i><i class="shortPosition">' + (i === 1 ? 'Trade-off' : 'One Step') + '</i>';
}
function editTime(open: boolean) {
  setup.classList.toggle('editingTime', open);
  el<HTMLInputElement>('#reverse').disabled = open;
  el('#timeStart').textContent = open ? 'Back to My Cards' : sixTool ? 'Shuffle & Pick 6 Cards' : 'Shuffle & Pick 3 Cards';
}
function selectScreen(restoredIndex?: number) {
  const total = sizes[spread],
    ready = chosen.length === total;
  const loveReady = (guidedTopic || focusedSpread) && ready;
  const pickedBack = loveReady ? '<span class="back"></span>' : '<span class="back filled">' + icon('check') + '</span>';
  const slots = pickLabels(spread)
    .map(
      (_, i) => `<div${guidedPicks && i === chosen.length ? ' aria-current="step"' : ''}>
 ${i < chosen.length ? pickedBack : '<span class="slot">' + (i + 1) + '</span>'}<em>${positionLabel(spread, i)}</em></div>`,
    )
    .join('');
  const title = spreads[spread].title;
  const progress = timeline || nextTool ? (ready ? 'Your three cards are ready.' : '') : `${chosen.length} of ${total} cards selected.`;
  const reflection = guidedTool && !guidedTopic && !ready ? ' ' + prompts[guidedTool][chosen.length] : '';
  const undo = guidedPicks && ((!guidedTopic && !focusedSpread) || chosen.length) ? `<button class="undoPick" data-action="undo-pick" ${chosen.length ? '' : 'disabled'}>Undo Last Pick</button>` : '';
  const revealButton = `<button class="btn primary" data-action="reveal" ${ready ? '' : 'disabled'}>${icon('sparkles')}Reveal My ${total === 1 ? 'Card' : 'Reading'}</button>`;
  const sceneTitle = guidedTopic?.current?.title;
  const editLabel = moneyGuide ? 'Change topic' : question?.value.trim() ? 'Edit question' : 'Edit focus';
  show(
    focusedSpread ? `<section class="scene selecting topicPick timePick${ready ? ' loveReady' : ''}" data-clarity-mask="true">
      <div class="topicTop">
        <button type="button" class="loveEdit" data-action="edit-time">${icon('left')}${editLabel}</button>
        <h1>${nextTool ? 'Your Next Step' : sixTool ? 'Your Six-Card Spread' : 'Past, Present &amp; Future'}</h1><p class="timeQuery" hidden></p>
      </div>
      <div class="slots ${spread} themed">${slots}</div>
      ${ready ? revealButton : '<div id="choice"></div>'}
      ${undo}</section>` :
    guidedTopic ? `<section class="scene selecting topicPick${ready ? ' loveReady' : ''}">
 <div class="topicTop">
 ${ready ? '' : `<button type="button" class="loveEdit" data-action="${moneyGuide ? 'money-change' : 'edit-love'}">${icon('left')}${editLabel}</button>`}
 ${sceneTitle ? '<p class="topicCaption">' + title + ' Tarot Reading</p>' : ''}
 <h1>${sceneTitle?.replaceAll('&','&amp;') ?? title + ' Tarot Reading'}</h1>
 </div>
 <div class="slots ${spread} themed">${slots}</div>
 ${ready ? revealButton : '<div id="choice"></div>'}
 ${undo}</section>` :
    `<section class="scene selecting"><h1>${title} Tarot Reading</h1>
 ${total === 1 ? '' : '<p class="progress"' + (guidedTool ? '' : ' role="status"') + '>' + (progress + reflection) + '</p>'}
 <div class="slots ${spread}${'readings' in spreads[spread] ? ' themed' : ''}">${slots}</div>
 ${ready ? '<p class="ready"' + (guidedTool ? '' : ' role="status"') + '>' + (total === 1 ? 'Your card is in place.' : 'All your cards are in place.') + '</p>' : '<div id="choice"></div>'}
 ${undo}
 ${revealButton}<button class="text" data-action="restart">Choose a Different Spread</button></section>`,
    !chosen.length && restoredIndex === undefined,
  );
  if (!ready) renderPicker();
  if (sixTool) el('#guidedStatus').textContent = ready ? 'Six cards selected. Ready to reveal.' : '';
  if (guidedTool) el('#guidedStatus').textContent = timeline || nextTool ? (ready ? progress : `Pick ${chosen.length + 1} of 3 · ${pickLabels(spread)[chosen.length]}.` + reflection) : ready ? progress + ' Ready to reveal.' :
    progress + ' ' + readingPosition(spread, chosen.length) + '.' + reflection;
  if (restoredIndex !== undefined || chosen.length) {
    const next = el(ready ? '[data-action="reveal"]' : restoredIndex !== undefined ? `[data-index="${restoredIndex}"]` : '[data-index]');
    if (loveReady) scrollTo({ top: 0, behavior: 'instant' });
    next.focus({ preventScroll: true });
    if (guidedPicks) next.scrollIntoView({ block: 'nearest' });
  }
}
let measuring = false,
  meaningCounted = false,
  shared = false;
let mode: 'pick' | 'random' = 'random';
function begin(kind: Spread, method: typeof mode) {
  mode = method;
  meaningCounted = shared = false;
  measuring = metric('draw_started', tool, kind, method);
  if (measuring && (sizes[kind] > 1 || tool === 'free-reading'))
    metric('spread_selected', tool, kind, method);
}
const yesExamples = [
  'Should I reach out today?',
  'Should I ask for time?',
  'Am I ready to start?'
];
let nextExample = 0;
function syncExamples() {
  const example = setup.querySelector<HTMLButtonElement>('[data-action="yes-example"]')!;
  const hasText = !!question.value.trim();
  example.hidden = hasText && !yesExamples.includes(question.value);
  example.textContent = hasText ? 'Next example' : 'Try an example';
  setup.querySelector<HTMLButtonElement>('[data-action="yes-clear"]')!.hidden = !question.value;
}
if (yesTool && question instanceof HTMLTextAreaElement) {
  question.addEventListener('input', syncExamples);
  question.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.repeat) return;
    event.preventDefault();
    draw();
  });
}
function draw() {
  if ((yesTool || daily || guidedTool || sixTool) && (reading || setup.hidden || !setup.isConnected)) return;
  if (generator) return generatorDraw(0);
  if (!fresh()) return;
  if (daily) {
    void drawToday(pile[0]);
    return;
  }
  spread =
    tool === 'free-reading'
      ? (el<HTMLInputElement>('[name="spread"]:checked').value as Spread)
      : themeFor(tool) ?? (tool === 'yes-no'
        ? 'yes'
        : tool === 'three-card'
          ? 'three'
          : tool === 'six-card'
            ? 'six'
            : 'one');
  if (!singleDraw && !yesTool) warmReading(spread);
  begin(spread, singleDraw || spread === 'yes' ? 'random' : 'pick');
  if (singleDraw || spread === 'yes') {
    void reveal({ spread, cards: pile.slice(0, 1) });
  } else {
    selecting = true;
    selectScreen();
  }
}
function pick(index: number) {
  clearNotice();
  if (reading || !pile[index]) return;
  if (generator) return generatorDraw(index);
  if (!selecting || chosen.length >= sizes[spread]) return;
  if (guidedPicks) pickPositions.push(index);
  chosen.push(pile.splice(index, 1)[0]);
  if (offset >= pile.length) offset = 0;
  selectScreen();
}
async function load(compact = false) {
  if (compact && data) return;
  const url = compact ? '/quick.json' : '/deck.json';
  const request = decks.get(url) ?? readingFile(url)
    .then((r) => {
      if (!r.ok) throw Error('Unavailable');
      return r.json();
    })
    .then((d: Deck) => {
      if ([...ids].some((id) => !d.sides[id + ':upright'] || !d.sides[id + ':reversed']))
        throw Error('Incomplete deck');
      return d;
    })
    .catch((e) => {
      decks.delete(url);
      throw e;
    });
  decks.set(url, request);
  const result = await request;
  // A late warmup must not replace complete spread data.
  if (!compact || !data) data = result;
}
let singleRequest: Promise<Record<string, SingleGuide>> | undefined;
function loadSingles() {
  singleRequest ??= readingFile('/single-readings.json')
    .then(response => {
      if (!response.ok) throw Error('Single readings unavailable');
      return response.json();
    })
    .then(content => validateGuides(content, ids))
    .catch(error => { singleRequest = undefined; throw error; });
  return singleRequest;
}

// Share the in-flight request between intent, picking and reveal. A failed
// optional warmup must never prevent a normal draw from trying again.
type Topic = keyof typeof contextUrls;
const contexts = new Map<Topic, ReturnType<typeof loadContext>>();
function contextFor(kind: Topic) {
  const existing = contexts.get(kind);
  if (existing) return existing;
  const context = loadContext(kind).catch(error => { contexts.delete(kind); throw error; });
  contexts.set(kind, context);
  return context;
}
async function loadDecision() {
  const [guides, { interpretDecision }] = await Promise.all([loadSingles(), import('../lib/decision')]);
  return (cards:Picked[], deck:Deck) => interpretDecision(cards, deck, guides, sixTool && source === 'own' ? timeFocus : 'general');
}
let decisionReady: ReturnType<typeof loadDecision> | undefined;
function decisionForDraw() {
  return decisionReady ??= loadDecision().catch(error => { decisionReady=undefined; throw error; });
}
let timelineReady: ReturnType<typeof loadTimeline> | undefined;
function timelineForDraw() {
  return timelineReady ??= loadTimeline().catch(error => { timelineReady = undefined; throw error; });
}
function warmReading(kind: Spread) {
  void load(sizes[kind] === 1).catch(() => {});
  if (kind === 'one' || kind === 'daily') void loadSingles().catch(() => {});
  if (kind === 'six') void decisionForDraw().catch(() => {});
  if (kind === 'three') void timelineForDraw().catch(() => {});
  if (guidedSpread(kind)) {
    void loadTheme(kind)?.catch(() => {});
    void contextFor(kind).catch(() => {});
  }
}

function extended(c: Picked, guide: SingleGuide, actions: string, reminder: string) {
  const a = side(c);
  const topics = [
    ['Love & relationships', guide.love],
    ['Work & career', guide.career],
    ['Money & spending', guide.money],
  ] as const;
  const keywords = a.keywords.split(', ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' · ');
  return `<div class="single extended">
    <div class="orbit"><span></span>${face(c)}</div>
    <div class="explanation">
      <div class="eyebrow">${generator && source === 'own' ? (pickMode ? 'Hand-picked' : 'Random draw') : 'Your card'}</div>
      <h1>${a.name}</h1><span class="badge">${display(c)}</span>
      <b class="keywords">${keywords}</b>
      <p class="takeaway">${a.meaning}</p><p>${guide.story}</p>
      <div class="prompt"><b>A question to consider</b><em>${a.question}</em></div>
      <a class="jumpTopics" href="#reading-topics">Love, work &amp; money ↓</a>
    </div>
  </div>
  <div class="quickActions">${actions}</div>${reminder}
  <section class="readingMore">
    <h2 class="topicStart" id="reading-topics">What this card means for you</h2>
    <div class="aspects">${topics.map(([label, topic]) => `<article>
      <h3>${label}</h3><p>${topic.reading}</p><p class="practiceLine"><span>Try this</span>${topic.practice}</p>
    </article>`).join('')}</div>
    <div class="reflection">
      <section><div class="eyebrow">Card symbolism</div>
        <h3>${guide.pictureQuestion}</h3><p>${guide.picture}</p></section>
      <section><div class="eyebrow practiceStart">Try this today</div>
        <h3>${data.daily[c.id + ':' + direction(c)]}</h3>
        <p>Try it in a situation that feels comfortable, or picture it in your mind. Finish the sentence “The part that surprised me was…”</p></section>
    </div>
    <a class="moreLink" data-orientation="${direction(c)}" href="/tarot-card-meanings/${c.id}">Explore the full meaning of ${a.name}</a>
  </section>`;
}

type AnswerNote = { consider: string; next: string };
function answerResult(c: Picked, note: AnswerNote) {
  const a = side(c);
  return `<div class="answerResult">
    <button class="answerZoom" type="button" data-action="answer-zoom" aria-label="Enlarge ${a.name}, ${direction(c)}">
      ${face(c)}<span>Enlarge card</span>
    </button>
    <div class="answerHeading">
      <div class="eyebrow">Your card leans toward</div>
      <h1>${a.answer}</h1>
      <h2>${a.name}</h2><span class="badge">${display(c)}</span>
    </div>
    <div class="answerDetails">
      <h3>Why this card</h3><p>${a.reason}</p>
      <h3>What to consider</h3><p>${note.consider}</p>
      <div class="answerStep"><h3>Your next step</h3><p>${note.next}</p></div>
      ${detail(c)}
    </div>
  </div>`;
}
type DailyGuide = { context: string; evening: string };
function historyDate(entry: Entry) {
  const drawn = parseDrawDate(entry.drawDate);
  const date = (drawn ?? new Date(entry.time)).toLocaleDateString('en', { dateStyle: 'medium' });
  return entry.key.startsWith('v1.daily.') ? (drawn ? 'Drawn ' : 'Saved ') + date : date;
}
function dailyResult(c: Picked, note: DailyGuide) {
  const a = side(c);
  const heading = source === 'shared' ? 'Shared daily card' :
    source === 'saved' && savedEntry ? 'Daily Tarot · ' + historyDate(savedEntry) :
    (pendingReturn === 'daily_restored' ? 'Today’s card' : 'Your daily card') + ' · ' + dayLabel();
  return `<div class="dailyStamp">
    <span>${heading}</span>
    ${source === 'shared' ? '<p>This is someone else’s draw. Your daily card stays the same.</p>' : ''}
  </div>
  <div class="dayReading">
    <button class="dayZoom" type="button" data-action="answer-zoom" aria-label="Enlarge ${a.name}, ${direction(c)}">${face(c)}<span>Enlarge card</span></button>
    <div class="dayName"><h1>${a.name}</h1><span class="badge">${display(c)}</span>
      <p>${a.keywords.split(', ').map((s:string)=>s[0].toUpperCase()+s.slice(1)).join(' · ')}</p></div>
    <div class="dayText">
      <section class="dayAction"><h2>Try this today</h2><p>${data.daily[c.id + ':' + direction(c)]}</p></section>
      <section><h2>What it means today</h2><p>${a.meaning} ${note.context}</p></section>
      <section id="tonight"><h2>Tonight’s reflection</h2><p>${note.evening}</p></section>
      ${detail(c)}
    </div>
  </div>`;
}
function single(c: Picked) {
  const a = side(c);
  const intro = `<b class="keywords">${a.keywords
        .split(', ')
        .map((s: string) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(' · ')}</b><p>${a.meaning}</p>`;
  return `<div class="single">
 <div class="orbit"><span></span>${face(c)}</div>
 <div class="explanation"><div class="eyebrow">Your card</div>
 <h1>${a.name}</h1><span class="badge">${display(c)}</span>
 ${intro}<hr><b>A question to consider</b><em>${a.question}</em>${detail(c)}</div></div>`;
}
function multi(r: Reading, panel: string, theme?: ThemeReadings, combined?: Combined) {
  const layout = spreads[r.spread];
  const slots = r.cards.map((c, i) => {
    const index = r.spread === 'career3' || r.spread === 'money3' ? '<small>0' + (i + 1) + '</small>' : (i + 1) + ' · ';
    const orientation = r.spread === 'next3' || r.spread === 'money3' || r.spread === 'three' || r.spread === 'six' ? '<small class="orientation" aria-hidden="true">' + display(c) + '</small>' : '';
    return `<a href="#pos-${i + 1}">${face(c)}<b>${index}${positionLabel(r.spread, i)}</b><span>${side(c).name}</span>${orientation}</a>`;
  }).join('');
  const rows = r.cards
    .map((c, i) => {
      if (theme || ((r.spread === 'three' || r.spread === 'six') && combined)) {
        const note = combined?.notes[i];
        const text = note?.lead ?? theme![c.id + ':' + direction(c)][i];
        const extra = note?.picture ? `<p>${note.picture}</p>
          <p class="readingCase">${note.scene}</p><p>${note.application}</p><em>${note.prompt}</em>`
          : note ? (note.scene ? '<p>' + note.scene + '</p>' : '') + `<em>${note.prompt}</em>` : '';
        const back = note && !combined?.depth && r.spread !== 'career3' ? '<a class="jumpTopics" href="#cards-together">Back to the three cards ↑</a>' : '';
        return `<article id="pos-${i + 1}">${face(c)}
          <div class="cardHeading"><b>${i + 1} / ${r.spread === 'six' ? decisionLabels[i] : r.spread === 'love3' || ((r.spread === 'career3' || r.spread === 'money3') && guidedTopic?.focus && source === 'own') ? readingPosition(r.spread,i) : layout.slots[i]}</b><h2>${side(c).name}</h2>${display(c)}</div>
          <div class="explanation"><p>${text}</p>${extra}${detail(c)}${back}</div></article>`;
      }
      const p = data.positions.filter((pos) => pos.spread === r.spread)[i],
        a = side(c);
      const specific = data.interpretations[[c.id, direction(c), r.spread, p.position_id].join(':')];
      return `<article id="pos-${i + 1}">${face(c)}<div class="cardHeading"><b>${i + 1} / ${p.label}</b><h2>${a.name}</h2>${display(c)}</div>
  <div class="explanation"><b>${specific ? u('result.position') : u('result.fallback')}</b><p>${specific || a.meaning}</p>
  ${specific ? '' : '<b>' + u('result.positionprompt') + '</b>'}<em>${specific ? a.question : p.general_prompt}</em>${detail(c)}</div></article>`;
    })
    .join('');
  const focusLabel = { general:'', love:'love', career:'career', money:'money' }[timeFocus];
  const heading = focusedSpread && source === 'own' && focusLabel ? nextTool ? `Your next step · ${focusLabel[0].toUpperCase()+focusLabel.slice(1)}` : `Your ${sixTool ? 'six' : 'three'}-card ${focusLabel} reading` : r.spread === 'next3' ? (source === 'shared' ? 'Shared' : source === 'saved' ? 'Saved' : 'Your') + ' next step reading' : (r.spread === 'three' || r.spread === 'six') && source !== 'own'
    ? `${source === 'shared' ? 'Shared' : 'Saved'} ${r.spread}-card reading`
    : theme ? 'Your ' + layout.title.toLowerCase() + ' reading' : `Your <span class="cardCount">${r.cards.length}-card</span> reading`;
  const timeNote = focusedSpread && source === 'own' ? '<p class="timeQuery" data-clarity-mask="true" hidden></p>' : '';
  const sharedNote = timeNote || ((r.spread === 'three' || r.spread === 'six' || r.spread === 'next3') && source === 'shared' ? '<p class="timelineShared">Someone shared these cards with you. Their question is private.</p>' : '');
  const pairs = !combined && !theme && (r.spread === 'three' || r.spread === 'six') ? readTogether(r.cards.map(c => side(c))) : [];
  if (combined?.depth) {
    const {headline,tension,overview,connection,step,pairTitles,pattern,avoid} = combined.depth;
    const paragraphs = (lines:string[]) => lines.map(line=>'<p>'+line+'</p>').join('');
    return `<h1>${heading}</h1>${source === 'own' ? guidedTopic?.summary() ?? '' : ''}${sharedNote}
      <div class="summary ${r.spread}">${slots}</div>
      <section class="guidedTogether readingInsight" id="cards-together">
        <span class="readingKicker">${r.spread === 'next3' ? 'Your next step' : 'Key insight'}</span>
        <h2>${headline}</h2><p class="readingLead">${tension}</p>
        ${paragraphs(overview)}
      </section>
      <div class="rows readingCards">${rows}</div>
      <section class="readingConnect"><h2>How your cards connect</h2>
        ${pairTitles ? connection.map((text,i)=>`<h3 class="pairHeading">${pairTitles[i]}</h3><p>${text}</p>`).join('') : paragraphs(connection)}
        ${pattern ? `<p class="spreadPattern">${pattern}</p>` : ''}
        <div class="readingStep"><h3>${r.spread === 'next3' ? 'Try today' : r.spread === 'money3' ? 'Try this without spending' : 'Your next step'}</h3><p>${step}</p>
          ${avoid ? '<h3>Avoid for now</h3><p>'+avoid+'</p><h3>Watch for</h3>' : ''}${combined.check ? '<em>'+combined.check+'</em>' : ''}</div>
      </section>${panel}`;
  }
  const connection = combined ? `<section class="guidedTogether" id="cards-together">
    <h2>Your three cards together</h2>${combined.opening ? '<p class="loveOpening">' + combined.opening + '</p>' : ''}<p>${combined.together}</p>
    <h3>${r.spread === 'money3' ? 'Try this without spending' : r.spread === 'next3' ? 'One step you can take' : 'One thing to try'}</h3><p>${combined.action}</p>
    ${combined.check ? '<h3>' + (r.spread === 'money3' ? 'What to notice' : r.spread === 'next3' ? 'What to watch for' : 'What to look for') + '</h3><p>' + combined.check + '</p>' : ''}</section>`
    : guidedSpread(r.spread) ? '<p>Only the individual meanings loaded.</p>' + button('reload', 'Retry Combined Reading')
    : pairs.length ? `<section class="freeConnections"><h2>Reading your cards together</h2>
    ${pairs.map(([label, prompt]) => `<p><strong>${label}</strong> ${prompt}</p>`).join('')}<p>${r.spread === 'three' ? 'The full timeline' : 'The full reading'} didn’t load. Your cards are still here.</p>${button('reload', 'Retry Combined Reading')}</section>` : '';
  return `<h1>${heading}</h1>${source === 'own' ? guidedTopic?.summary() ?? '' : ''}${sharedNote}<div class="summary ${r.spread}">${slots}</div>${connection}${r.spread === 'six' || r.spread === 'next3' ? '' : panel}<div class="rows">${rows}</div>${r.spread === 'six' || r.spread === 'next3' ? panel : ''}`;
}
async function reveal(r: Reading, from: typeof source = 'own', selected?: HTMLElement | null) {
  reading = r;
  source = from;
  selecting = false;
  if (guidedTool || sixTool) el('#guidedStatus').textContent = '';
  const optionalText = from === 'own' ? moneyGuide?.prompt || question?.value.trim() || '' : '';
  if (question && !guidedTopic && !daily && !focusedSpread) question.value = '';
  // The home route can also restore a saved reading from another tool.
  if (home && r.spread !== 'one') {
    const style = r.spread === 'daily' || r.spread === 'yes' ? r.spread : 'topic';
    const sheet = el<HTMLTemplateElement>('#reading-styles').content.querySelector('link[data-style="' + style + '"]');
    if (sheet) document.head.append(sheet);
  }
  // Only fetch faces once the draw has actually been made. Start before
  // waiting on interpretations so a slow network doesn't cost another round trip.
  for (const card of r.cards) {
    const image = new Image();
    image.src = '/cards/' + card.id + '.webp';
  }
  if (selected) warmReading(r.spread);
  if (selected && !reducedMotion.matches) {
    setup.inert = true;
    selected.classList.add('lifting');
    await new Promise(resolve => setTimeout(resolve, 220));
    selected.classList.remove('lifting');
    setup.inert = false;
    if (reading !== r) return;
  }
  show('<div class="scene" role="status">Revealing your cards…</div>');
  let theme: ThemeReadings | undefined;
  let combined: Combined | undefined;
  let guide: SingleGuide | undefined;
  let answer: AnswerNote | undefined;
  const ownDay = daily && from==='own' && r.spread==='daily';
  let view:typeof import('./daily-view') | undefined;
  let dayGuide:SingleGuide | undefined;
  let dayNote: DailyGuide | undefined;
  try {
    const card = r.cards[0];
    const [, themed, singles, answers, dailyNotes, context, getSpreadReading, dailyUI] = await Promise.all([
      load(sizes[r.spread] === 1), loadTheme(r.spread), r.spread === 'one' || ownDay ? loadSingles() : undefined,
      r.spread === 'yes' ? import('../../content/yes-next.json') : undefined,
      r.spread === 'daily' ? import('../../content/daily-guide.json') : undefined,
      guidedSpread(r.spread) ? contextFor(r.spread).catch(() => undefined) : undefined,
      r.spread === 'three' ? timelineForDraw().catch(() => undefined) :
        r.spread === 'six' ? decisionForDraw().catch(() => undefined) : undefined,
      ownDay ? import('./daily-view') : undefined,
    ]);
    view=dailyUI;
    if (dailyNotes) {
      const notes: Record<string, DailyGuide> = dailyNotes.default;
      dayNote = notes[card.id + ':' + direction(card)];
      if (!dayNote?.context || !dayNote.evening) throw Error('Missing daily guide');
    }
    if (answers) {
      const notes: Record<string, AnswerNote> = answers.default;
      answer = notes[card.id + ':' + direction(card)];
      if (!answer?.consider || !answer.next) throw Error('Missing answer note');
    }
    theme = themed;
    if (getSpreadReading) combined = getSpreadReading(r.cards, data);
    if (guidedTopic && source === 'own' && guidedSpread(r.spread) && !context) throw Error('Missing scene context');
    if (context && theme) combined = context(r.cards.map(c => ({
      key: c.id + ':' + direction(c), name: side(c).name,
    })), theme);
    if (singles) {
      const content=singles[card.id + ':' + direction(card)];
      if (ownDay) dayGuide=content;
      else guide=content;
    }
  } catch {
    if (reading === r)
      show(
        '<section class="scene"><h1>The meaning didn’t load.</h1><p>Try again with the same selection.</p>' +
          button('reload', 'Reload Meaning', 'primary') +
          '</section>',
      );
    return;
  }
  if (reading !== r) return;
  const lead = dayNote || r.spread === 'three' || (r.spread === 'six' && from === 'saved') ? '' : from === 'shared'
      ? `<h2>${u('shared.title')}</h2><p>${u('shared.note')}</p>`
      : from === 'saved' ? '<h2>Saved Readings</h2>' : '';
  const next = dayNote
    ? from === 'own'
      ? (temporaryDaily ? '<p>This card couldn’t be kept in this browser. Reloading may change it.</p>' : '')
      : '<a class="btn primary" href="/daily-tarot">Go to My Daily Card</a>'
    : from !== 'own'
      ? `<a class="btn primary" href="${r.spread !== 'one' ? spreads[r.spread].url : '/free-tarot-reading'}">Start My Own Reading</a>`
      : button(
            'again',
            pickMode
              ? 'Pick Another Card'
              : singleDraw
                ? 'Draw Again'
                : r.spread === 'yes'
                  ? u('yes.again')
                  : u('draw.restart'),
            'primary',
            'shuffle',
          );
  const money = r.spread === 'money3';
  const keep = dayNote && from === 'saved' ? '' :
    button('save', signedIn() || dayNote ? 'Save to Readings' : u('history.save'), dayNote && from === 'own' ? 'primary' : '', 'bookmark');
  const privacyNote = source === 'own' && ((guidedTopic && (guidedTopic.focus || optionalText)) || (focusedSpread && (optionalText || timeFocus !== 'general'))) ? '<p class="lovePrivate">Saving and sharing include the cards and general reading only.</p>' : '';
  const controls = privacyNote + `<div>${keep}${button('share', u('share.open'), '', 'share')}</div>`;
  const limit = money
    ? 'This reading is for reflection and entertainment. It can’t predict gains or losses or tell you how to manage your money.'
    : u('result.limit');
  const commerce=import.meta.env.PUBLIC_REPORT_COMMERCE==='1';
  const privateOffer = commerce && from==='own' && r.spread==='six' ? `
    <aside class="sixOffer scUpgrade" aria-label="Personal Tarot Report">
      <span class="eyebrow">✦ &nbsp; Personal Report</span>
      <h2>Still deciding what to do?</h2>
      <p>Use these six cards to compare two options, find words for a conversation and plan your next seven days.</p>
      <a class="btn primary" target="_blank" rel="noopener" href="/six-card-report/create#draw=${encode(r)}">Preview My Report →</a>
      <small>Free preview · ${reportPrice} once · Demo only</small>
      <a href="/six-card-report#samples" target="_blank" rel="noopener">View complete samples ↗</a>
    </aside>` :
    import.meta.env.PUBLIC_REPORT_PILOT === '1' && sixTool && r.spread === 'six' && from === 'own' ? `
    <aside class="sixOffer" aria-label="Six-card report sample">
      <span class="eyebrow">Personal Tarot Report</span>
      <h2>Still deciding what to do?</h2>
      <p>Try a reflection prompt with your six cards, or see how a sample report compares two choices and maps out a week.</p>
      <a class="btn primary" target="_blank" rel="noopener" href="/six-card-report#draw=${encode(r)}">${import.meta.env.PUBLIC_REPORT_PILOT === '1' ? 'Try the AI Preview' : 'Try My Six Cards'} ↗</a>
      <a target="_blank" rel="noopener" href="/six-card-report">Read a full sample ↗</a>
      <small>${import.meta.env.PUBLIC_REPORT_PILOT === '1' ? 'Private trial · No payment' : 'Sample only · Not for sale yet'}</small>
    </aside>` : '';
  const { panel, compact } = from !== 'shared' && !privateOffer && import.meta.env.PUBLIC_REPORT_PILOT !== '1'
    ? readingOffer(r.spread, side(r.cards[0]).name, from === 'own' ? career?.focus ?? moneyGuide?.focus : undefined, combined?.depth?.offer)
    : { panel: '', compact: '' };
  const first=r.cards[0];
  const body = view ? view.layout(face(first),side(first).name,display(first),dayLabel(),detail(first),temporaryDaily) : dayNote ? dailyResult(r.cards[0], dayNote) : guide
    ? extended(r.cards[0], guide, controls + next + (generator && from === 'own'
        ? '<button class="changeSettings" data-action="settings">Change Draw Settings</button>' : ''), compact)
    : answer
      ? answerResult(r.cards[0], answer)
      : r.cards.length === 1
        ? single(r.cards[0])
        : multi(r, panel, theme, combined);
  const isGuided = guidedSpread(r.spread) || r.spread === 'three' || r.spread === 'six';
  show(`<section class="scene result${isGuided ? ' guidedResult' : ''}${r.spread === 'next3' ? ' timelineResult nextResult' : r.spread === 'three' ? ' timelineResult' : r.spread === 'six' ? ' decisionResult' : ''}">${lead}${body}${r.cards.length > 1 ? (combined?.depth || r.spread === 'six' || r.spread === 'next3' ? '' : compact) : panel}
    <div class="actions">${guide ? '' : isGuided ? controls + next + '<a href="/tarot-spreads">Try Another Spread →</a>' : (dayNote && from === 'own') ? controls + next : next + controls}
    <p>${limit} <a href="/disclaimer">Tarot Disclaimer</a></p></div>${privateOffer}</section>`);
  guidedTopic?.renderText(stage);
  if (guidedTopic && combined && (r.spread === 'love3' || r.spread === 'career3' || r.spread === 'money3') && from === 'own') {
    guidedTopic.followUp(stage, combined.followUps ?? combined.notes.map((note, i) =>
      [(moneyGuide ? ['What caught my eye?', 'What am I weighing?', 'What could I notice?'] : career ? ['Where can I use this skill?', 'What might slow me down?', 'How can I test this?'] : ['What do I need?', 'What should I notice?', 'What could I try?'])[i], note.scene + ' ' + note.prompt]));
  }
  if (panel) clearOffer = bindOffer(stage, r, optionalText, tool, from === 'saved' ? savedEntry?.ref : undefined, from === 'own' ? career?.focus ?? moneyGuide?.focus : undefined);
  if (view && dayGuide && journalDay) {
    clearDaily=view.bind(stage,setup,data,dayGuide,first.id+':'+direction(first),optionalText,journalDay,day,encode(r),ids,pendingReturn==='daily_restored');
  }
  if (daily && from==='own' && journalDay) {
    try {
      const saved=journalDay.item ?? record(journalDay.scope,day,ids);
      const offer=stage.querySelector<HTMLFormElement>('#reportCheckout');
      if(offer && saved?.key===encode(r))offer.dataset.savedRef=saved.ref;
    } catch { /* Optional journal storage can be disabled. */ }
  }
  if (guide && from === 'own' && measuring) observeReading();
  if (from === 'own' && measuring) {
    measuring = false;
    metric('draw_completed', tool, r.spread, mode);
    if (r.cards.length > 1 || tool === 'free-reading')
      metric('reading_completed', tool, r.spread, mode);
  }
  if (daily && pendingReturn) {
    metric(pendingReturn, tool, 'daily');
    pendingReturn = undefined;
  }
}

async function historyList() {
  endReplay();
  try {
    await load();
  } catch {
    modal('Saved Readings', '<p>We couldn’t load the card guide.</p>' + button('history', 'Try Again'));
    return;
  }
  try {
    const records = entries(localStorage, ids);
    const list = records
      .map((entry, index) => {
        const r = decode(entry.key, ids)!;
        return `<article class="record"><div class="thumbnails">${r.cards.slice(0, 3).map(face).join('')}${r.cards.length > 3 ? '<small>+' + (r.cards.length - 3) + '</small>' : ''}</div>
   <h3>${spreads[r.spread].label}</h3><p>${historyDate(entry)}</p>
   <div><button data-action="open" data-row="${index}">Open Reading</button><button data-action="delete" data-row="${index}">Delete Reading</button></div></article>`;
      })
      .join('');
    modal(
      u('history.heading'),
      `<p>${u('history.note')}</p>${list || '<p>' + (daily ? 'No saved readings here yet. Draw a card, then choose Save to Readings.' : u('history.empty')) + '</p><a class="btn primary" href="/">Draw a Card</a>'}
  ${import.meta.env.PUBLIC_REPORT_PILOT!=='1'?'<p><a href="/my-reports">Looking for your tarot report? Open My Reports →</a></p>':''}
  <details><summary>Can I see my saved cards on another device?</summary>Sign in, open Saved Readings and choose Copy to account for each reading you want to take with you.</details>
  <details><summary>Will deleting a reading remove a link I sent?</summary>${u('share.extra')}</details>`,
      'bookmark',
    );
    // Keep identifiers out of links and DOM attributes. Open a fresh document
    // even on the homepage so the private fragment never reaches active tags.
    dialog.querySelectorAll<HTMLButtonElement>('button[data-row]').forEach((button) => {
      const record = records[Number(button.dataset.row)];
      button.onclick = () => {
        if (button.dataset.action === 'open') location.assign('/?view=saved#saved=' + record.ref);
        else pendingDelete = record.ref;
      };
    });
  } catch {
    modal('Saved Readings', `<p>${u('history.error')}</p>` + button('close', 'Close'));
  }
}
function confirmSave() {
  try {
    const added = save(localStorage, ids, reading!, daily && source === 'own' ? day : undefined);
    const record = entries(localStorage, ids).find(e => e.key === encode(reading!) && e.drawDate === (daily && source === 'own' ? day : undefined));
    const form = stage.querySelector<HTMLFormElement>('#reportCheckout');
    if (form && record) form.dataset.savedRef = record.ref;
    if (added && source === 'own') metric('reading_saved', tool, reading?.spread);
    dialog.close();
    notice(u(added ? 'history.done' : 'history.exists'));
  } catch {
    modal(
      'Save in This Browser',
      `<p>${u('history.failed')}</p>` +
        button('confirm-save', 'Try Again', 'primary') +
        button('close', 'Cancel'),
    );
  }
}
function sharingNotice() {
  return reading?.spread === 'money3'
    ? 'Anyone with the link can view and forward your Money Tarot spread, including the cards, order and directions.'
    : u('share.notice');
}
async function copyLink() {
  const link = location.origin + '/#reading=' + encode(reading!);
  try {
    await navigator.clipboard.writeText(link);
    if (source === 'own' && !shared) shared = metric('reading_shared', tool, reading?.spread);
    modal(
      'Share Reading',
      `<p role="status">${u('share.success')}</p><p>${sharingNotice()}</p>
       <input aria-label="Reading link" id="manual" readonly/>` +
        button('close', 'Done', 'primary'),
      'check',
    );
    el<HTMLInputElement>('#manual').value = link;
  } catch {
    modal(
      'Share Reading',
      `<p>${u('share.failed')}</p><input aria-label="Reading link" id="manual" readonly/>` +
        button('select', 'Select Link') +
        button('close', 'Done'),
      'share',
    );
    const field = el<HTMLInputElement>('#manual');
    field.value = link;
    field.select();
  }
}
function savedRecord(ref: string) {
  try {
    const item = entries(localStorage, ids).find((entry) => entry.ref === ref || entry.key === ref);
    if (item && item.ref !== ref) history.replaceState(null, '', '/#saved=' + item.ref);
    return item;
  } catch {
    return undefined;
  }
}
async function syncHash() {
  // The full meaning can temporarily replace this tool on the same document.
  // Validate saved state when the tool is visible again.
  if (!home || !setup.isConnected) return;
  const match = location.hash.match(/^#(reading|saved)=(.*)$/);
  if (!match) {
    if (source !== 'own' && !location.hash) reset();
    return;
  }
  dialog.close();
  clearNotice();
  const isSaved = match[1] === 'saved';
  const cloud=isSaved && /^cloud-[0-9a-f]{48}$/.test(match[2]);
  let record:Entry|undefined;
  if(cloud){
    const hash=location.hash;
    try{
      record=await accountRequest<Entry>('library',{action:'get',ref:match[2].slice(6)});
      if(location.hash!==hash||!setup.isConnected)return;
    }catch{
      if(location.hash!==hash)return;
      reset();
      notice('This reading is unavailable. Check your connection and sign in to the account that saved it.');
      return;
    }
  }else if(isSaved)record=savedRecord(match[2]);
  const key = isSaved ? record?.key : match[2];
  const r = key && decode(key, ids);
  if (!r) {
    source = 'shared';
    reading = undefined;
    if (match[1] === 'saved') {
      reset();
      notice('This reading is not saved in this browser.');
      return;
    }
    show(`<section class="scene"><h1>We couldn’t open this reading</h1>
  <p class="lead">This link is incomplete or unsupported. Ask the sender for a new link or start your own reading.</p>
  <a class="btn primary" href="/free-tarot-reading">Start a New Reading</a></section>`);
    return;
  }
  const nextSource = isSaved ? 'saved' : 'shared';
  if (reading && source === nextSource && encode(reading) === key && savedEntry?.ref === record?.ref) return;
  savedEntry = record;
  void reveal(r, nextSource);
}
document.addEventListener('click', (event) => {
  const anchor = (event.target as Element).closest<HTMLAnchorElement>('.summary a, .jumpTopics, #three-faq a[href^="#"]');
  if (anchor) {
    event.preventDefault();
    const row = document.getElementById(anchor.hash.slice(1));
    if (row) {
      row.tabIndex = -1;
      row.focus({ preventScroll: true });
      row.scrollIntoView();
    }
    return;
  }
  const target = (event.target as Element).closest<HTMLElement>('[data-action],[data-index]');
  if (!target) return;
  if (target.dataset.index !== undefined) {
    pick(Number(target.dataset.index));
    return;
  }
  switch (target.dataset.action) {
    case 'answer-zoom':
      if (reading?.spread === 'yes' || reading?.spread === 'daily') {
        const card = reading.cards[0];
        const size = reading.spread === 'daily' ? 'dailyLarge' : 'answerLarge';
        modal(side(card).name + ' · ' + display(card), '<div class="' + size + '">' + face(card) + '</div>');
      }
      break;
    case 'yes-example':
      question.value = yesExamples[nextExample];
      nextExample = (nextExample + 1) % yesExamples.length;
      syncExamples();
      break;
    case 'yes-clear':
      question.value = '';
      syncExamples();
      question.focus();
      break;
    case 'example-question':
      question.value = target.textContent.trim();
      question.focus();
      break;
    case 'six-prompt':
    case 'three-prompt':
    case 'next-prompt':
    case 'money-prompt':
    case 'career-prompt':
    case 'love-prompt':
    case 'clear-prompt':
      if ((!guidedTool && !sixTool) || setup.hidden) break;
      if (focusedSpread) {
        const example = target.textContent.trim();
        if (question.value.trim() && question.value !== example && !confirm('Replace your question with this example?')) break;
        endReplay();
        if ((nextTool || sixTool) && target.dataset.focus) {
          const lens = Array.from(setup.querySelectorAll<HTMLButtonElement>('[data-lens]')).find(b => b.dataset.lens === target.dataset.focus);
          lens?.click();
        }
        question.value = example;
        question.focus({preventScroll:true});
        question.scrollIntoView({block:'center'});
        break;
      }
      if (guidedTopic) {
        guidedTopic.example(target);
        break;
      }
      endReplay();
      el('#guidedFocus span').textContent = target.dataset.action === 'clear-prompt' ? '' : target.textContent.trim();
      el('#guidedFocus').hidden = target.dataset.action === 'clear-prompt';
      el('#setup .primary').focus({ preventScroll: true });
      el('#setup .primary').scrollIntoView({ block: 'center', behavior: 'instant' });
      break;
    case 'reading-top':
      if (setup.hidden) focusStage();
      else {
        el(guidedTopic ? '.loveStart:not([hidden]) button,.loveAsk:not([hidden]) .primary' : sixTool ? '.sixDeck' : guidedTool ? '.guidedDeck' : daily ? '.dailyBack' : yesTool ? '.answerCard' : '[name="spread"]:checked').focus({ preventScroll: true });
        scrollTo(0, 0);
      }
      break;
    case 'undo-pick': {
      if (!guidedPicks || !selecting || reading) break;
      const restored = undoLastPick(pile, chosen, pickPositions, batchSize());
      if (restored) {
        offset = restored.offset;
        selectScreen(restored.index);
      }
      break;
    }
    case 'love-sample': {
      if (!love || selecting || setup.hidden) break;
      show('<section class="scene" role="status">Opening the six-card example…</section>');
      const pending = stage.firstElementChild;
      void import('./love-sample').then(({ mountLoveSample }) => {
        if (stage.firstElementChild !== pending) return;
        mountLoveSample(stage, () => {
          stage.replaceChildren();
          stage.hidden = true;
          setup.hidden = false;
          document.querySelectorAll<HTMLButtonElement>('.topicGuide [data-action$="-prompt"]').forEach(b => b.disabled = false);
          labelReadingTop('Back to the Cards ↑');
          el('.loveStart:not([hidden]) button,.loveAsk:not([hidden]) .primary').focus({preventScroll:true});
          scrollTo(0, 0);
        });
      }).catch(() => {
        if (stage.firstElementChild === pending) show('<section class="scene">Couldn’t open the example. <button class="text" data-action="again">Start over</button></section>');
      });
      break;
    }
    case 'money-change':
      if (moneyGuide && selecting && !reading) {
        stage.hidden = true;
        setup.hidden = false;
        document.querySelectorAll<HTMLButtonElement>('.topicGuide [data-action="money-prompt"]').forEach(b => b.disabled = false);
        moneyGuide.change();
        scrollTo(0, 0);
      }
      break;
    case 'edit-time':
      if (!focusedSpread || !selecting || reading) break;
      stage.hidden = true;
      setup.hidden = false;
      editTime(true);
      question.focus({preventScroll:true});
      scrollTo(0,0);
      break;
    case 'edit-love':
      if (!guidedTopic || !('editing' in guidedTopic) || !selecting || reading) break;
      stage.hidden = true;
      setup.hidden = false;
      guidedTopic.editing(true);
      question.focus({ preventScroll: true });
      scrollTo(0, 0);
      break;
    case 'start':
      if (focusedSpread && selecting && !setup.hidden) {
        editTime(false);
        selectScreen();
        focusStage();
        break;
      }
      if (guidedTopic && 'editing' in guidedTopic && selecting && !setup.hidden) {
        guidedTopic.editing(false);
        selectScreen();
        focusStage();
        break;
      }
      draw();
      break;
    case 'random':
    case 'pick':
      dialog.close();
      changeMode(target.dataset.action === 'pick');
      break;
    case 'shuffle-deck':
      dialog.close();
      shuffleDeck();
      break;
    case 'settings':
      metric('draw_settings_opened', tool, 'one', mode);
      reset();
      break;
    case 'try-pick':
    case 'try-random':
    case 'deck-top':
      openGenerator(target.dataset.action);
      break;
    case 'retry-shuffle':
      dialog.close();
      draw();
      break;
    case 'prev':
    case 'next':
      shiftDeck(target.dataset.action === 'next');
      break;
    case 'reveal':
      if (chosen.length === sizes[spread]) void reveal({ spread, cards: chosen.slice() });
      break;
    case 'reload':
      if (reading) void reveal(reading, source);
      break;
    case 'again': {
      reset();
      if (generator && (pickMode || dialog.open)) break;
      if (singleDraw) draw();
      break;
    }
    case 'restart':
      modal(
        'Change Spread?',
        (question?.value.trim() ? '<p>Changing spreads clears your selection and your typed question.</p>'
          : '<p>Changing spreads clears your current selection.</p>') +
          button('close', 'Keep My Cards', 'primary') +
          button('free-spreads', 'Free Reading · 1, 3 or 6 Cards') +
          button('all-spreads', 'Browse All Spreads'),
        'shuffle',
      );
      break;
    case 'free-spreads':
      reset();
      if (!freeReading) location.assign('/free-tarot-reading');
      break;
    case 'all-spreads':
      reset();
      location.assign('/tarot-spreads');
      break;
    case 'history':
      if(signedIn()){location.assign('/my-account#saved');break;}
      void historyList();
      break;
    case 'close':
    case 'open':
      dialog.close();
      break;
    case 'save':
      if(signedIn()){
        endReplay();
        modal('Save reading','<p>Save the cards, positions and date across your signed-in devices or keep a copy here. Your question stays out.</p>'+
          button('account-save','Save to account','primary')+button('confirm-save','Save in this browser')+button('close','Cancel'),'bookmark');
        break;
      }
      modal(
        u('history.save'),
        `<p>${u('history.notice')}</p><p>${daily ? 'This copy includes your local draw date.' : u('history.excludes')} <a href="/cookie-policy">How browser storage works</a></p>` +
          button('confirm-save', 'Save Reading', 'primary') +
          button('close', 'Cancel'),
        'bookmark',
      );
      break;
    case 'account-save': {
      if(!reading || target.hasAttribute('disabled'))break;
      target.setAttribute('disabled','');
      const form = stage.querySelector<HTMLFormElement>('#reportCheckout');
      void accountRequest<{added:boolean;ref:string}>('library',{action:'save',key:encode(reading),drawDate:daily&&source==='own'?day:savedEntry?.drawDate})
        .then(({added,ref})=>{
          if (form && ref) form.dataset.savedRef = ref;
          if(!target.isConnected||!dialog.open)return;
          dialog.close();
          notice(added?'Saved to your account.':'Already saved to your account.');
        }).catch(e=>{
          if(!target.isConnected||!dialog.open)return;
          modal('Couldn’t save to account','<p>'+(e.message==='full'?'Remove an account reading to make room.':'Check your connection and sign in again, or save a copy in this browser.')+'</p>'+
            button('confirm-save','Save in this browser')+button('close','Close'));
        });
      break;
    }
    case 'confirm-save':
      confirmSave();
      break;
    case 'delete':
      modal(
        'Delete Reading',
        `<p>${u('history.confirm')}</p>` +
          button('confirm-delete', u('history.delete.yes')) +
          button('history', u('history.keep'), 'primary'),
        'bookmark',
      );
      break;
    case 'confirm-delete':
      try {
        forget(localStorage, ids, pendingDelete);
        if (source === 'saved' && setup.isConnected && savedEntry?.ref === pendingDelete) reset();
        notice(u('history.deleted'));
        void historyList();
      } catch {
        modal('Delete Reading', `<p>${u('history.delete.error')}</p>` + button('history', 'Keep Reading'));
      }
      break;
    case 'share':
      modal(
        'Share Reading',
        `<p>${sharingNotice()}</p><p>${u('share.extra')}</p>` +
          button('copy', u('share.copy'), 'primary') +
          button('close', 'Done'),
        'share',
      );
      break;
    case 'copy':
      void copyLink();
      break;
    case 'select':
      el<HTMLInputElement>('#manual').select();
      break;
  }
});
let journalDay:DayState|undefined;
let journalDate='';
let resolving:Promise<void>|undefined;
function prepareDay(){
  const date=localDate();
  if(journalDay && journalDate===date)return Promise.resolve();
  if(resolving)return resolving;
  resolving=resolveDay(signedIn(),date,ids).then(info=>{
    journalDay=info;
    journalDate=date;
  }).catch(()=>{
    if(signedIn()){
      journalDay=undefined;
      notice('Couldn’t load your account’s daily card. Check your connection and try again.');
    } else { journalDay={scope:guestScope,sync:false};journalDate=date; }
  }).finally(()=>{resolving=undefined;});
  return resolving;
}
let temporaryDaily = false;
let day = localDate(),
  drawing = false;
let pendingReturn: 'daily_tarot_return' | 'daily_restored' | undefined;
function dayLabel() {
  return new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
}
async function refreshDay() {
  if (!setup.isConnected || drawing) return;
  if(day!==localDate() && reading){
    if(!stage.querySelector('.newDay')){
      const write=stage.querySelector<HTMLAnchorElement>('.dayJournal a');
      if(write){write.href='/my-account#journal';write.textContent='View earlier entries →';}
      const link=document.createElement('a');
      link.className='btn primary newDay';
      link.textContent='A new day · Draw today’s card →';
      link.href='/daily-tarot';
      stage.prepend(link);
    }
    return;
  }
  await prepareDay();
  if(!journalDay || journalDate!==localDate() || drawing || !setup.isConnected)return;
  el('#local-day').textContent = dayLabel();
  if (day !== localDate()) {
    day = localDate();
    pendingReturn = undefined;
    reset();
    notice('It’s a new day. You can draw today’s card when you’re ready.');
  }
  try {
    const card = currentCard(journalDay.scope,day,ids) ?? (journalDay.item && decode(journalDay.item.key,ids));
    if (card && (!reading || encode(card) !== encode(reading))) {
      temporaryDaily = false;
      pendingReturn = 'daily_restored';
      void reveal(card);
    }
  } catch {
    dailyStorageWarning();
  }
}
function dailyStorageWarning() {
  el('#setup .trust').textContent = 'Storage is unavailable. Reloading may change your card.';
  setup.classList.add('storageWarning');
}
async function drawToday(card: Picked) {
  if (drawing || reading) return;
  drawing = true;
  // Preferences can change in a second tab while the card is face down.
  if(signedIn())journalDay=undefined;
  await prepareDay();
  const info=journalDay;
  if(!info || journalDate!==localDate()){drawing=false;return;}
  const slot=drawKey(info.scope);
  const commit = () => {
    day = localDate();
    const prior=currentCard(info.scope,day,ids) ?? (info.sync && info.item && decode(info.item.key,ids));
    if(prior)return {kind:'restore',reading:prior} as const;
    return dailyDraw(localStorage, ids, card, day, slot);
  };
  let result;
  try {
    result = navigator.locks ? await navigator.locks.request(slot, commit) : commit();
    if(result.kind!=='restore'){
      try{
        const warning=await remember(info,day,result.reading,ids);
        if(warning)notice(warning);
      }catch{notice('Your card is here. Journal saving failed. Open My Tarot Journal to try again.');}
    }
  } catch {
    const accountCard=info.item && decode(info.item.key,ids);
    result = { kind: 'temporary', reading: accountCard || { spread: 'daily' as const, cards: [card] } };
    dailyStorageWarning();
    notice('This browser couldn’t save today’s card. Reloading may give you a different one.');
  } finally {
    drawing = false;
  }
  temporaryDaily = result.kind === 'temporary';
  if (result.kind !== 'restore') begin('daily', 'random');
  pendingReturn =
    result.kind === 'return'
      ? 'daily_tarot_return'
      : result.kind === 'restore'
        ? 'daily_restored'
        : undefined;
  void reveal(result.reading);
}
if (daily) {
  setup.addEventListener('focusin',()=>warmReading('daily'),{once:true});
  refreshDay();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  window.addEventListener('focus', refreshDay);
  window.addEventListener('storage', (e) => {
    if (journalDay && e.key === drawKey(journalDay.scope)) refreshDay();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshDay();
  });
  const tick = () => {
    if (day !== localDate()) refreshDay();
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    window.setTimeout(tick, Math.min(60000, Math.max(100, tomorrow.getTime() - Date.now())));
  };
  tick();
}
window.addEventListener('pagehide', () => {
  if (guidedTopic || (focusedSpread && setup.isConnected)) reset();
  if (focusedSpread && !setup.isConnected) stage.querySelector('.timeQuery')?.remove();
  clearDaily?.();
  clearDaily = undefined;
  clearOffer?.();
  if (question) question.value = '';
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted && location.pathname === '/my-reports') return location.reload();
  if (e.persisted && question) {
    question.value = '';
    if (yesTool) syncExamples();
  }
  if (e.persisted && source === 'saved') syncHash();
});
window.addEventListener('storage', () => {
  if (source === 'saved' && location.hash.startsWith('#saved=')) syncHash();
});
if (singleDraw) {
  const prepare = () => {
    if (!reading && setup.isConnected && !setup.hidden && !location.hash && !document.hidden)
      warmReading('one');
  };
  for (const type of ['pointerdown', 'focusin']) setup.addEventListener(type, prepare, {once:true});
  const connection = (navigator as Navigator & { connection?: {saveData?: boolean; effectiveType?: string} }).connection;
  const idle = () => {
    if (connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')) return;
    if ('requestIdleCallback' in window) window.requestIdleCallback(prepare);
    else setTimeout(prepare, 400);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, {once:true});
}
window.addEventListener('rtc-account-change',()=>{
  if ((guidedTopic || focusedSpread) && (guidedTopic?.focus || question?.value || selecting || reading || setup.hidden)) reset();
  if(daily || location.hash.startsWith('#saved=cloud-'))return location.reload();
  const saveLabel=document.querySelector('#stage [data-action="save"]')?.lastChild;
  if(saveLabel?.nodeType===Node.TEXT_NODE && signedIn())saveLabel.textContent='Save to Readings';
});
window.addEventListener('hashchange', syncHash);
syncHash();
