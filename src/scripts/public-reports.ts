import { bindReader } from './reader-controls';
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
root.querySelectorAll<HTMLButtonElement>('[data-print]').forEach(b => b.onclick = () => window.print());
bindReader(root);
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('hashchange', route);
route();

const availability = document.querySelector('[data-order-note]');
if(availability) fetch('/api/stripe/status',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(status=>{
if(status) availability.textContent=status.sales ? 'Pay once through Stripe. No subscription.' : 'Orders are temporarily unavailable. Samples are free.';
}).catch(()=>{availability.textContent='Check availability in the preview.'});
