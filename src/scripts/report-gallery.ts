export function setupGallery(root: HTMLElement) {
  const all = (q: string) => Array.from(root.querySelectorAll<HTMLElement>(q));
  const covers = all('[data-cover]');
  const label = root.querySelector<HTMLElement>('.sfIntro .sfOver')!;
  const sampleButton = root.querySelector<HTMLAnchorElement>('.sfCopy .btn[href="#samples"]');
  const targeted = location.hash.startsWith('#report-');
  const intro = root.querySelector<HTMLElement>('.sfCopy > p')!;
  const topics = [
    [
      'Personal Love Report',
      'Explore the pattern between you, compare two ways forward and find words for a conversation about what you need.',
    ],
    [
      'Personal Career Report',
      'Compare two paths at work, prepare a question for your next conversation and plan a small experiment this week.',
    ],
    [
      'Personal Decision Report',
      'Compare two options through six cards, consider the support you have and sketch out a first step for the week ahead.',
    ],
  ];
  const modal = root.querySelector<HTMLDialogElement>('#sfZoom')!;
  const panel = modal.querySelector<HTMLElement>('.sfZoomBody')!;
  const scale = modal.querySelector<HTMLButtonElement>('#sfScale')!;
  const big = panel.querySelector('img')!;
  const titles = [
    'Opening insight',
    'Your six cards',
    'Hopes and fears',
    'Support and obstacles',
    'The pattern',
    'Two ways forward',
    'Words to use',
    'Your seven-day plan',
  ];
  let topic = 0,
    page = 1;
  function number(n: number) {
    return ((n + titles.length - 1) % titles.length) + 1;
  }
  function name(n: number) {
    return covers[topic].dataset.cover + ' sample, page ' + n + ' of ' + titles.length + '. ' + titles[n - 1];
  }
  function path(n: number, small = true) {
    return '/report-samples/pages/' + covers[topic].dataset.cover + '-' + n + (small ? '-sm' : '') + '.webp';
  }
  function render() {
    all('[data-count]').forEach((e) => (e.textContent = page + ' / ' + titles.length));
    for (const b of all('[data-sheet]')) {
      const n = number(page + Number(b.dataset.sheet));
      b.querySelector('img')!.src = path(n);
      b.setAttribute('aria-label', (page === n ? 'Enlarge ' : 'Show ') + name(n));
    }
    if (modal.open) {
      big.src = path(page, false);
      big.alt = name(page);
      panel.scrollTo(0, 0);
    }
  }
  function choose(i: number) {
    topic = i;
    page = 1;
    if (targeted) {
      label.textContent = '✦ ' + topics[i][0];
      intro.textContent = topics[i][1];
      if (sampleButton) {
        sampleButton.href = '#' + covers[i].dataset.cover + '/read';
        sampleButton.textContent = 'Read Free Sample →';
      }
    }
    covers.forEach((e, j) => (e.hidden = i !== j));
    all('[data-excerpt]').forEach((e, j) => (e.hidden = i !== j));
    all('[data-sf-topic]').forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.sfTopic) === topic)),
    );
    root.querySelectorAll<HTMLImageElement>('.sfLeaf').forEach((e, j) => (e.src = path(j ? 5 : 2)));
    render();
  }
  function turn(n: number) {
    page = number(page + n);
    render();
  }
  function zoom(active: boolean) {
    panel.classList.toggle('enlarged', active);
    scale.textContent = active ? 'Fit page' : 'Zoom +';
    panel.scrollTo(0, 0);
  }
  function openPreview() {
    modal.showModal();
    zoom(false);
    render();
  }
  for (const b of all('[data-sf-topic]')) b.onclick = () => choose(Number(b.dataset.sfTopic));
  for (const b of all('[data-zoom]'))
    b.onclick = () => {
      if (b.classList.contains('sfShow')) page = 1;
      openPreview();
    };
  for (const b of all('[data-sheet]'))
    b.onclick = () => {
      const step = Number(b.dataset.sheet);
      if (step) turn(step);
      else openPreview();
    };
  for (const b of all('[data-turn]')) b.onclick = () => turn(Number(b.dataset.turn));
  scale.onclick = () => zoom(!panel.classList.contains('enlarged'));
  big.onclick = scale.onclick;
  modal.querySelector<HTMLButtonElement>('#sfClose')!.onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  modal.onclose = () => zoom(false);
  root.addEventListener('keydown', (e) => {
    if (!modal.open && !(e.target as Element).closest('.sfView')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  for (const area of all('[data-swipe]')) {
    let start: Touch | undefined;
    area.ontouchstart = (e) => {
      start = e.touches.length === 1 ? e.touches[0] : undefined;
    };
    area.ontouchend = (e) => {
      if (!start || area.classList.contains('enlarged')) return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (e.cancelable) e.preventDefault();
        turn(dx < 0 ? 1 : -1);
      }
      start = undefined;
    };
  }
  function sync() {
    if (modal.open) modal.close();
    const key = location.hash
      .slice(1)
      .split('/')[0]
      .replace(/^report-/, '');
    const i = covers.findIndex((e) => e.dataset.cover === key);
    if (i >= 0) choose(i);
  }
  window.addEventListener('hashchange', sync);
  choose(0);
  sync();
}
