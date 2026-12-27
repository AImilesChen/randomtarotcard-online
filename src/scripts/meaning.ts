// A detail visit keeps the current draw/search in this document only.
// The history marker contains no question or reading. Reloads use static pages.
export function enableMeaningReturn(onRestore: () => void, onOpen: () => void) {
  const main = document.querySelector('main')!;
  const nav = document.querySelector('#links')!;
  const parent = nav.querySelector('[aria-current]');
  const guide = nav.querySelector('a[href="/tarot-card-meanings"]')!;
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
    guide.removeAttribute('aria-current');
    parent?.setAttribute('aria-current', 'page');
    current.from.focus({ preventScroll: true });
    scrollTo(0, current.scroll);
    onRestore();
  }
  function open() {
    if (!current) return;
    const link = document.createElement('button');
    link.className = 'returnToReading';
    link.textContent = current.from.closest('#library') ? '← Back to Card Meanings' : '← Back to My Reading';
    link.onclick = () => history.back();
    const article = current.page.querySelector('article.detail')!.cloneNode(true);
    parent?.removeAttribute('aria-current');
    guide.setAttribute('aria-current', 'page');
    document.head.querySelectorAll(meta).forEach((n) => n.remove());
    current.page.head.querySelectorAll(meta).forEach((n) => document.head.append(n.cloneNode(true)));
    main.replaceChildren(link, article);
    link.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.result .moreLink,#library .grid a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey)
      return;
    e.preventDefault();
    pending?.abort();
    const control = new AbortController();
    pending = control;
    a.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch(a.href, { signal: control.signal });
      if (!res.ok) throw Error();
      const page = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (!page.querySelector('article.detail')) throw Error();
      if (!a.isConnected || control.signal.aborted) return;
      current = { page, from: a, scroll: scrollY, url: a.href };
      history.pushState({ meaning: true }, '', a.href);
      open();
      onOpen();
    } catch {
      if (!control.signal.aborted && a.isConnected) location.assign(a.href);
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
