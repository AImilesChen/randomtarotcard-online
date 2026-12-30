import { readingFile } from './reading-files';
import { shuffle, type Picked } from '../lib/model';
import { parseSearch, matchesCard } from '../lib/library';
import { combine, decodePair, fragment, validatePairs, type PairData, type Slots } from '../lib/combinations';
import { metric } from './analytics';

type Mode = 'manual' | 'example' | 'random';
export function setupPairs(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const buttons = (s: string) => Array.from(root.querySelectorAll<HTMLButtonElement>(s));
  const picker = get<HTMLDialogElement>('#pair-picker');
  const grid = get('.pairGrid');
  const search = get<HTMLInputElement>('#pair-search');
  const filters = buttons('.pairFilters button');
  const steps = buttons('.pairSteps button');
  const choices = buttons('[data-choice]');
  const names = new Map(choices.map((b) => [b.dataset.choice!, b.querySelector('span')!.textContent!]));
  const ids = new Set(names.keys());
  const options = buttons('.pairChoose');
  const turns = buttons('.pairTurn');
  const text = get('.pairText');
  const title = get('.pairText h2');
  const retry = get('#pair-retry');
  const notice = get('#pair-notice');
  const copied = get('#pair-copied');
  const fallback = get<HTMLInputElement>('#pair-fallback');
  const clear = get('#pair-clear');
  let cards: Slots = [null, null];
  let target = 0;
  let filter = 'All';
  let version = 0;
  let pendingMode: Mode | undefined;
  let started = false;
  let book: Promise<PairData> | undefined;
  const side = (c: Picked) => (c.reversed ? 'Reversed' : 'Upright');
  const image = (c: Picked) => '/cards/' + c.id + '.webp';
  function load() {
    book ??= readingFile('/combinations.json')
      .then((res) => {
        if (!res.ok) throw Error('Pair data unavailable');
        return res.json();
      })
      .then((data) => validatePairs(data, ids))
      .catch((error) => {
        book = undefined;
        throw error;
      });
    return book;
  }
  function remember() {
    // Keep unshared changes in this history entry. Strip any now stale invitation.
    try {
      const state = { ...history.state };
      delete state.tarotPair;
      if (cards.some(Boolean)) state.tarotPair = { code: fragment(cards), secondOnly: !cards[0] };
      history.replaceState(state, '', location.pathname + location.search);
    } catch {
      /* Browsing without history still supports copying. */
    }
  }
  function filterChoices() {
    const query = parseSearch(search.value);
    let count = 0;
    choices.forEach((button, index) => {
      const id = button.dataset.choice!;
      const disabled = cards[1 - target]?.id === id;
      button.disabled = disabled;
      button.querySelector('small')!.hidden = !disabled;
      button.hidden =
        (filter !== 'All' && filter !== button.dataset.suit) ||
        !matchesCard(query, names.get(id)!, index < 22 ? index : undefined);
      if (!button.hidden) count++;
    });
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === filter)));
    get('#pair-count').textContent = count
      ? count +
        (count === 1 ? ' match' : ' matches') +
        (query.direction === 'reversed' ? ' · Select reversed' : '')
      : 'No matching cards';
    get('#pair-reset').hidden = !!count;
    grid.scrollTop = 0;
  }
  function resetSearch() {
    search.value = '';
    filter = 'All';
    filterChoices();
    const mobile = matchMedia('(pointer: coarse)').matches;
    (mobile ? get('#pair-prompt') : search).focus({ preventScroll: true });
  }
  function open(i: number) {
    if (!started && !cards.every(Boolean)) {
      metric('pair_started', 'combinations', undefined, 'manual');
      started = true;
    }
    target = i;
    get('#pair-prompt').textContent = (cards[i] ? 'Change ' : 'Choose ') + (i ? 'second' : 'first') + ' card';
    steps.forEach((b, j) => {
      const c = cards[j];
      b.setAttribute('aria-pressed', String(i === j));
      const img = b.querySelector('img')!;
      img.hidden = !c;
      if (c) img.src = image(c);
      img.classList.toggle('pairInverted', !!c?.reversed);
      b.querySelector('span')!.textContent = c ? names.get(c.id)! : (j ? 'Second' : 'First') + ' card';
    });
    if (!picker.open) picker.showModal();
    get('.pairPickHead').scrollTop = 0;
    resetSearch();
    void load().catch(() => {
      /* Retry on completion. */
    });
  }
  function showFace(i: number) {
    const c = cards[i];
    const button = options[i];
    const img = button.querySelector('img')!;
    const label = (i ? 'second' : 'first') + ' card';
    const name = c ? names.get(c.id)! : 'Choose ' + label;
    button.querySelector('.pairName')!.textContent = name;
    button.setAttribute('aria-label', c ? 'Change ' + label + ', ' + name : name);
    img.src = c ? image(c) : '/iris-back.webp';
    img.classList.toggle('pairInverted', !!c?.reversed);
    const link = button.parentElement!.querySelector<HTMLAnchorElement>('.pairFull')!;
    link.hidden = turns[i].hidden = !c;
    if (!c) return;
    turns[i].querySelector('b')!.textContent = side(c);
    turns[i].setAttribute('aria-label', name + ', ' + side(c) + '. Turn card');
    link.href = '/tarot-card-meanings/' + c.id;
    link.dataset.orientation = side(c).toLowerCase();
    link.setAttribute('aria-label', name + ' full meaning');
  }
  async function render(focus = false, announce = '') {
    const token = ++version;
    const [a, b] = cards;
    const complete = !!a && !!b;
    root.classList.toggle('hasPair', complete);
    root.classList.toggle('hasSelection', !!a || !!b);
    text.hidden = !complete;
    clear.hidden = !a && !b;
    copied.textContent = notice.textContent = get('#pair-announcement').textContent = '';
    fallback.hidden = true;
    fallback.value = '';
    showFace(0);
    showFace(1);
    if (!a || !b) {
      get('#pair-announcement').textContent = announce;
      return;
    }
    retry.hidden = get('.pairAsk').hidden = true;
    get('.pairText .pairLabel').textContent = '';
    get('.pairBody').textContent = '';
    title.textContent = 'Reading your pair…';
    try {
      const data = await load();
      if (token !== version) return;
      const reading = combine(a, b, data, names);
      get('.pairText .pairLabel').textContent = reading.featured
        ? 'What they mean together'
        : 'How to read this pair';
      title.textContent = reading.title;
      get('.pairBody').textContent = reading.body;
      get('.pairAsk p').textContent = reading.question;
      get('.pairAsk').hidden = false;
      if (pendingMode) metric('pair_viewed', 'combinations', undefined, pendingMode);
      pendingMode = undefined;
      if (announce) get('#pair-announcement').textContent = announce + ' · ' + reading.title;
    } catch {
      if (token !== version) return;
      title.textContent = 'Your cards are still here';
      get('.pairBody').textContent = 'We couldn’t load the reading. Check your connection and try again.';
      retry.hidden = false;
    }
    if (focus && title.isConnected && !picker.open) {
      title.focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
    }
  }
  options.forEach((b, i) => (b.onclick = () => open(i)));
  steps.forEach((b, i) => (b.onclick = () => open(i)));
  filters.forEach(
    (b) =>
      (b.onclick = () => {
        filter = b.textContent!;
        filterChoices();
      }),
  );
  get('.dismiss').onclick = () => picker.close();
  picker.onclick = (e) => {
    if (e.target === picker && !picker.matches(':hover')) picker.close();
  };
  get('#pair-reset').onclick = resetSearch;
  search.oninput = filterChoices;
  search.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      picker.close();
    }
    if (e.key === 'Enter' && !e.isComposing) choices.find((b) => !b.hidden && !b.disabled)?.click();
  };
  choices.forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.choice!;
        if (cards[1 - target]?.id === id) return;
        const replacing = !!cards[target];
        const complete = cards.every(Boolean);
        cards[target] = { id, reversed: parseSearch(search.value).direction === 'reversed' };
        remember();
        if (replacing) metric('pair_changed', 'combinations');
        if (!cards[1 - target]) {
          void render();
          open(1 - target);
          return;
        }
        picker.close();
        if (!complete) pendingMode = 'manual';
        void render(true);
      }),
  );
  turns.forEach(
    (button, i) =>
      (button.onclick = () => {
        const c = cards[i];
        if (!c) return;
        c.reversed = !c.reversed;
        remember();
        metric('pair_turned', 'combinations');
        void render(false, names.get(c.id) + ' ' + side(c));
      }),
  );
  function start(next: Slots, mode: Mode) {
    started = false;
    cards = next;
    metric('pair_started', 'combinations', undefined, mode);
    pendingMode = mode;
    remember();
    void render(true);
  }
  get('#pair-draw').onclick = () =>
    start(shuffle([...ids], get<HTMLInputElement>('#pair-reversals').checked).slice(0, 2), 'random');
  document.querySelectorAll<HTMLAnchorElement>('.pairExample').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const example = decodePair(a.hash, ids);
        if (example) start(example, 'example');
      }),
  );
  get('#pair-change').onclick = () => open(0);
  retry.onclick = () => void render(true);
  get('#pair-copy').onclick = async () => {
    const url = location.origin + location.pathname + fragment(cards);
    const token = version;
    try {
      await navigator.clipboard.writeText(url);
      if (token !== version) return;
      fallback.hidden = true;
      copied.textContent = 'Pair link copied';
      metric('pair_copied', 'combinations');
    } catch {
      if (token !== version) return;
      copied.textContent = 'Copy the selected link to share this pair.';
      fallback.value = url;
      fallback.hidden = false;
      fallback.select();
    }
  };
  clear.onclick = () => {
    cards = [null, null];
    started = false;
    pendingMode = undefined;
    remember();
    void render();
    options[0].focus({ preventScroll: true });
    root.scrollIntoView();
  };
  function restore() {
    if (!root.isConnected) return;
    const hash = location.hash;
    if (hash && !/^#(pair|card)(=|$)/.test(hash)) return;
    const saved = history.state?.tarotPair;
    const value = hash || saved?.code;
    const next = typeof value === 'string' ? decodePair(value, ids) : null;
    cards = next || [null, null];
    if (!hash && saved?.secondOnly) cards.reverse();
    pendingMode = undefined;
    started = false;
    void render();
    if (value && !next)
      notice.textContent = 'This link doesn’t contain a valid selection. Choose cards below.';
  }
  document.querySelector<HTMLAnchorElement>('.pairGuide>a')!.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    root.scrollIntoView();
    options[0].focus({ preventScroll: true });
  };
  window.addEventListener('hashchange', restore);
  restore();
}
