import { setupGallery } from './report-gallery';
const root = document.getElementById('reports')!;
const front = document.getElementById('storeFront')!;
const books = Array.from(root.querySelectorAll<HTMLElement>('[data-reader]'));
setupGallery(front);
function route() {
  const key = location.hash.slice(1);
  const book = books.find((b) => b.dataset.reader + '/read' === key);
  const previous = front.hidden;
  front.hidden = !!book;
  books.forEach((b) => (b.hidden = b !== book));
  if (book) {
    window.scrollTo(0, 0);
    book.querySelector<HTMLElement>('.rpCover h2')?.focus({ preventScroll: true });
    highlight();
  } else {
    const sample = books.some((b) => b.dataset.reader === key);
    const target = sample ? 'sample-' + key : key;
    if (sample || ['inside', 'pricing', 'faq', 'chapters', 'samples'].includes(key)) {
      const el = document.getElementById(target);
      el?.scrollIntoView({ block: sample ? 'center' : 'start' });
      if (previous) el?.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true });
    } else if (previous) window.scrollTo(0, 0);
  }
}
function highlight() {
  const reader = root.querySelector<HTMLElement>('[data-reader]:not([hidden])');
  if (!reader) return;
  let current = '1';
  for (const target of reader.querySelectorAll<HTMLElement>('[data-chapter]')) {
    if (target.getBoundingClientRect().top <= innerHeight * 0.35) current = target.dataset.chapter!;
  }
  reader.querySelectorAll<HTMLElement>('[data-jump]').forEach((button) => {
    button.setAttribute('aria-current', button.dataset.jump === current ? 'location' : 'false');
  });
}
function bindReader(root: HTMLElement) {
  root.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(
    (b) =>
      (b.onclick = () => {
        const target = b
          .closest('.rpReader')!
          .querySelector<HTMLElement>('[data-chapter="' + b.dataset.jump + '"]')!;
        target.tabIndex = -1;
        target.scrollIntoView({ block: 'start' });
        target.focus({ preventScroll: true });
      }),
  );
  root.querySelectorAll<HTMLSelectElement>('.rpMobileIndex label select').forEach(
    (select) =>
      (select.onchange = () => {
        if (select.value)
          select
            .closest('.rpReader')!
            .querySelector<HTMLButtonElement>('[data-jump="' + select.value + '"]')!
            .click();
        select.value = '';
      }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach(
    (b) =>
      (b.onclick = async () => {
        const original = (b.dataset.label ??= b.textContent!);
        const text = b.parentElement!.querySelector('p')!;
        try {
          await navigator.clipboard.writeText(text.textContent!);
          b.textContent = 'Copied ✓';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(text);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          b.textContent = 'Text selected · Copy manually';
        }
        window.setTimeout(() => (b.textContent = original), 3200);
      }),
  );
}
bindReader(root);
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('hashchange', route);
route();
