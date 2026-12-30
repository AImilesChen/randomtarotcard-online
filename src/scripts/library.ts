import { parseSearch, matchesCard, type Direction } from '../lib/library';
import { scheduleLibrarySearch } from './analytics';

export function setupLibrary(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const field = get<HTMLInputElement>('#find');
  const narrow = matchMedia('(max-width: 760px)');
  const updateHint = () => {
    field.placeholder = narrow.matches ? 'Try Moon or 2 of Cups' : 'Search by name or number, e.g. 2 of Cups';
  };
  updateHint();
  narrow.addEventListener('change', updateHint);
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-group]'));
  const cards = groups.flatMap(group =>
    Array.from(group.querySelectorAll<HTMLAnchorElement>('a[data-name]'), link => ({
      link, group, name: link.dataset.name!,
      major: link.dataset.number === undefined ? undefined : Number(link.dataset.number),
    })),
  );
  const single = get('.libSingle');
  const full = get<HTMLAnchorElement>('.libFull');
  const filterButtons = root.querySelectorAll<HTMLButtonElement>('[data-suit]');
  const faceButtons = root.querySelectorAll<HTMLButtonElement>('button[data-direction]');
  const other = get('#show-elsewhere');
  let suit = '';
  let manual: Direction = 'upright';
  let pending: number | undefined;

  function filter(searchChanged = false) {
    const q = field.value.trim();
    const parsed = parseSearch(q);
    const face = parsed.direction ?? manual;
    root.dataset.direction = face;
    root.classList.toggle('searching', !!q);
    root.classList.toggle('bySuit', !!suit);
    const found = cards.filter(c => matchesCard(parsed, c.name, c.major));
    const visible = found.filter(c => !suit || c.group.dataset.group === suit);
    const count = visible.length;
    const selected = new Set(visible);
    const visibleGroups = new Set(visible.map(c => c.group));
    for (const c of cards) c.link.hidden = !selected.has(c);
    for (const group of groups) group.hidden = !visibleGroups.has(group);
    for (const b of filterButtons) b.setAttribute('aria-pressed', String(b.dataset.suit === suit));
    for (const b of faceButtons) b.setAttribute('aria-pressed', String(b.dataset.direction === face));
    get('#groups').hidden = count <= 1;
    get('#clear-query').hidden = !field.value;
    get('#all-suits').hidden = !suit || !q;
    get('.libEmpty').hidden = count > 0;
    other.hidden = !found.length;
    get('#try-cards').hidden = !!found.length;
    get('#count').textContent = !q ? '' : count
      ? count + (count === 1 ? ' card found' : ' cards found') + (suit ? ' in ' + suit : '')
      : found.length ? 'No matches in ' + suit + '.' : 'No cards found. Check the spelling or try a different name.';
    if (count === 0 && found.length) {
      other.textContent = found.length === 1
        ? 'Show ' + found[0].name + ' in ' + found[0].group.dataset.group
        : 'Show all ' + found.length + ' matches';
    }
    single.hidden = count !== 1;
    if (count === 1) {
      const { link, name } = visible[0];
      const source = link.querySelector('img')!;
      get<HTMLImageElement>('.libSingle img').src = source.currentSrc || source.src;
      get('.libSingle h2').textContent = name;
      for (const direction of ['upright','reversed'] as const)
        get('[data-summary="' + direction + '"] p').textContent = link.dataset[direction]!;
      full.href = link.href;
      full.textContent = 'View full meaning →';
      full.setAttribute('aria-label', 'View full meaning for ' + name);
      const selectedSummary = get('[data-summary="' + face + '"]');
      get('.libSingle h2').after(selectedSummary);
    }
    if (searchChanged) {
      clearTimeout(pending);
      pending = q ? scheduleLibrarySearch(count) : undefined;
    }
  }

  field.oninput = () => filter(true);
  field.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing && !single.hidden) {
      e.preventDefault();
      full.focus();
    }
  };
  get('#clear-query').onclick = () => {
    field.value = '';
    filter(true);
    field.focus();
  };
  for (const button of filterButtons) button.onclick = () => {
    suit = button.dataset.suit!;
    filter(true);
  };
  for (const button of faceButtons) button.onclick = () => {
    manual = button.dataset.direction as Direction;
    if (parseSearch(field.value).direction)
      field.value = field.value.replace(/\b(upright|reversed?|rev)\b/gi, '').trim();
    filter();
  };
  other.onclick = get('#all-suits').onclick = () => {
    suit = '';
    filter(true);
    field.focus();
  };
  for (const button of root.querySelectorAll<HTMLButtonElement>('#try-cards button'))
    button.onclick = () => {
      field.value = button.textContent!;
      suit = '';
      filter(true);
      field.focus();
    };

  // A category link must still reach its heading after a search hid that group.
  function revealGroup(hash: string) {
    if (!root.isConnected || !hash || (!field.value && !suit)) return;
    const target = document.getElementById(hash.slice(1));
    if (!target || !root.contains(target) || !target.matches('[data-group], .libMinor')) return;
    field.value = '';
    suit = '';
    filter(true);
    target.scrollIntoView();
  }
  window.addEventListener('hashchange', () => revealGroup(location.hash));
  document.querySelector('header')?.addEventListener('click', e => {
    const link = (e.target as Element).closest('a');
    if (link && link.pathname === location.pathname && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)
      revealGroup(link.hash);
  });

  // In-page jumps should not add a history step or place the query in a URL.
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#library"],a[href="#learn"]'))
    link.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const target = document.querySelector<HTMLElement>(link.hash)!;
      (target === root ? field : target).focus({preventScroll:true});
      target.scrollIntoView();
    };
  get('.lookup').hidden = false;
  get('.libTools').hidden = false;
  filter();
}
