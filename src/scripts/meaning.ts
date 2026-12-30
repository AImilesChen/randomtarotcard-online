import detailStyles from '../styles/card-detail.css?url';

// In-page detail visits replace only <main>, so start fetching the shared
// stylesheet alongside the article, before switching the visible content.
let guideStyles: Promise<void> | undefined;
function ensureGuideStyles() {
  return guideStyles ??= new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = detailStyles;
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      guideStyles = undefined;
      reject(Error('Guide stylesheet unavailable'));
    };
    document.head.append(link);
  });
}

export function setupMeaningGuide(article: HTMLElement, from?: HTMLAnchorElement, back?: HTMLButtonElement) {
  const lightbox = article.querySelector<HTMLDialogElement>('.guideLightbox')!;
  article.querySelector('.guideZoom')!.addEventListener('click', () => lightbox.showModal());
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) lightbox.close();
  });
  if (!from || !back) return;
  article.querySelector('.guideTrail')!.replaceChildren(back);
  const end = document.createElement('button');
  end.className = 'btn primary';
  end.textContent = back.textContent;
  end.onclick = () => history.back();
  article.querySelector('.guideEnd .primary')!.replaceWith(end);

  // Keep the original reading one history step away, even after jumping to a section.
  article.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const target = article.querySelector<HTMLElement>(a.hash);
      if (!target) return;
      e.preventDefault();
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    });
  });
  const face = from.dataset.orientation;
  if (face !== 'upright' && face !== 'reversed') return;
  const combine = article.querySelector<HTMLAnchorElement>('.combineLink')!;
  if (face === 'reversed') combine.hash = combine.hash.replace('~u','~r');
  const position = from.closest('article[id^="pos-"]')?.querySelector('.cardHeading b')?.textContent;
  const drawn = article.querySelector<HTMLElement>('.guideDrawn')!;
  drawn.hidden = false;
  drawn.textContent = (from.closest('#pair-tool') ? 'In your pair · ' : 'You drew this card ') + face + (position ? ' · ' + position : '');
  const intro = article.querySelector<HTMLElement>('.guideIntro p')!;
  intro.textContent = intro.dataset[face]!;
  article.querySelectorAll<HTMLImageElement>('.guidePortrait img, .guideLightbox img').forEach(img => {
    img.alt = article.dataset.card + ', ' + face;
    img.classList.toggle('guideFlipped', face === 'reversed');
  });
  article.querySelectorAll('.guideKeys, .guideDuo').forEach(pair => {
    const selected = pair.querySelector('[data-side="' + face + '"]')!;
    selected.classList.add('guideSelected');
    pair.prepend(selected);
  });
}

// A detail visit keeps the current draw/search in this document only.
// The history marker contains no question or reading. Reloads use static pages.
export function enableMeaningReturn(onRestore: () => void, onOpen: () => void) {
  const main = document.querySelector('main')!;
  const originalLinks = document.querySelectorAll('header nav a[aria-current]');
  const guides = document.querySelectorAll('header nav a[href="/tarot-card-meanings"]');
  function highlight(links: NodeListOf<Element>) {
    document.querySelectorAll('header nav a[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    links.forEach(a => a.setAttribute('aria-current', 'page'));
  }
  const meta =
    'title,link[rel=canonical],meta[name=description],meta[property^="og:"],script[type="application/ld+json"]';
  const cachedHead = Array.from(document.head.querySelectorAll(meta));
  const original = Array.from(main.childNodes);
  let current: { page: Document; from: HTMLAnchorElement; scroll: number; url: string } | undefined;
  let pending: AbortController | undefined;
  function restore() {
    if (!current) return;
    main.replaceChildren(...original);
    document.head.querySelectorAll(meta).forEach((n) => n.remove());
    document.head.append(...cachedHead);
    highlight(originalLinks);
    current.from.focus({ preventScroll: true });
    scrollTo(0, current.scroll);
    onRestore();
  }
  function open() {
    if (!current) return;
    const link = document.createElement('button');
    link.className = 'returnToReading';
    link.textContent = current.from.closest('#pair-tool') ? '← Back to My Pair' : current.from.closest('#library,.libraryGuide') ? '← Back to Card Meanings' : '← Back to My Reading';
    link.onclick = () => history.back();
    const article = document.importNode(current.page.querySelector<HTMLElement>('article.meaningGuide')!, true);
    setupMeaningGuide(article, current.from, link);
    highlight(guides);
    document.head.querySelectorAll(meta).forEach((n) => n.remove());
    current.page.head.querySelectorAll(meta).forEach((n) => document.head.append(n.cloneNode(true)));
    main.replaceChildren(article);
    link.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('#pair-tool .pairFull,.result .moreLink,#library .grid a,#library .libFull,.libraryGuide a[href^="/tarot-card-meanings/"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey)
      return;
    e.preventDefault();
    pending?.abort();
    const control = new AbortController();
    pending = control;
    const href = a.href;
    const stillCurrent = () => a.isConnected && !control.signal.aborted &&
      (!a.closest('#library, #pair-tool') || (a.getClientRects().length > 0 && href === a.href));
    a.setAttribute('aria-busy', 'true');
    try {
      const [res] = await Promise.all([fetch(href, { signal: control.signal }), ensureGuideStyles()]);
      if (!res.ok) throw Error();
      const page = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (!page.querySelector('article.meaningGuide')) throw Error();
      if (!stillCurrent()) return;
      current = { page, from: a, scroll: scrollY, url: a.href };
      history.pushState({ meaning: true }, '', a.href);
      open();
      onOpen();
    } catch {
      if (stillCurrent()) location.assign(href);
    } finally {
      a.removeAttribute('aria-busy');
    }
  });
  window.addEventListener('popstate', (e) => {
    pending?.abort();
    if (e.state?.meaning) {
      if (current?.url === location.href) open();
      else location.reload();
    } else if (main.querySelector('.returnToReading')) restore();
  });
}
