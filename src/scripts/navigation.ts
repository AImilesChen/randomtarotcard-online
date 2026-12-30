// Native popovers keep links usable before hydration and provide Escape and light dismissal.
export function setupNavigation() {
  const header = document.querySelector('header')!;
  prepareNavigation(header);
  const menu = header.querySelector<HTMLButtonElement>('#menu')!;
  const panels = header.querySelectorAll<HTMLElement>('[popover]');
  const native = typeof HTMLElement.prototype.showPopover === 'function';
  const isOpen = (panel: HTMLElement) => native ? panel.matches(':popover-open') : panel.classList.contains('open');
  function close(panel: HTMLElement) {
    if (!isOpen(panel)) return;
    if (native) panel.hidePopover();
    else {
      panel.classList.remove('open');
      update(panel, false);
    }
  }
  function update(panel: HTMLElement, open: boolean) {
    const trigger = header.querySelector<HTMLButtonElement>('[popovertarget="' + panel.id + '"]')!;
    trigger.setAttribute('aria-expanded', String(open));
    if (trigger === menu) {
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.firstElementChild!.className = open ? 'icon close' : 'icon menu';
    }
    if (open) {
      panel.scrollTop = 0;
      position(panel, trigger);
    }
  }
  function position(panel: HTMLElement, trigger: HTMLElement) {
    const bounds = header.getBoundingClientRect();
    panel.style.setProperty('--available', Math.max(100, window.innerHeight - bounds.bottom - 8) + 'px');
    if (trigger !== menu) {
      const group = trigger.getBoundingClientRect();
      panel.style.setProperty('--center', group.left + group.width / 2 + 'px');
    }
  }
  function fit() {
    panels.forEach(panel => {
      if (!isOpen(panel)) return;
      const trigger = header.querySelector<HTMLButtonElement>('[popovertarget="' + panel.id + '"]')!;
      if (!trigger.getClientRects().length) close(panel);
      else position(panel, trigger);
    });
  }
  window.addEventListener('resize', fit);
  panels.forEach(panel => {
    const trigger = header.querySelector<HTMLButtonElement>('[popovertarget="' + panel.id + '"]')!;
    if (native) {
      panel.addEventListener('beforetoggle', () => {
        if (!isOpen(panel)) position(panel, trigger);
      });
      panel.addEventListener('toggle', () => update(panel, isOpen(panel)));
    } else {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.addEventListener('click', () => {
        if (isOpen(panel)) return close(panel);
        panels.forEach(close);
        panel.classList.add('open');
        update(panel, true);
      });
    }
    trigger.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      if (!isOpen(panel)) trigger.click();
      panel.querySelector<HTMLElement>('a:not([hidden]), button:not([hidden])')?.focus({ preventScroll: true });
    });
    panel.addEventListener('click', e => {
      const action = (e.target as Element).closest('a, button');
      if (!action) return;
      close(panel);
      if (action.matches('button')) trigger.focus({ preventScroll: true });
    });
    const outside = (e: Event) => {
      const target = e.target as Node;
      if (!panel.contains(target) && !trigger.contains(target)) close(panel);
    };
    document.addEventListener('focusin', outside);
    if (!native) {
      document.addEventListener('click', outside);
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && isOpen(panel)) {
          close(panel);
          trigger.focus();
        }
      });
    }
  });
  window.addEventListener('pagehide', () => panels.forEach(close));
}

// Use a browser hint only after sustained intent on a public navigation link.
// Don't fetch on touch scroll, slow networks, private links, report access or checkout.
function prepareNavigation(header: HTMLElement) {
  const net = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}}).connection;
  if (document.body.dataset.privateTool || !document.createElement('link').relList.supports('prefetch')) return;
  const seen = new Set<string>();
  let pending = 0;
  const cancel = () => clearTimeout(pending);
  const intent = (e: Event) => {
    if (e instanceof PointerEvent && e.pointerType !== 'mouse') return;
    const a = (e.target as Element).closest('a');
    if (!a || a.origin !== location.origin || a.search || a.hash || a.pathname === location.pathname ||
        a.pathname.startsWith('/my-reports') || a.pathname.includes('/create') || seen.has(a.pathname)) return;
    cancel();
    pending = window.setTimeout(() => {
      if (seen.size >= 2 || seen.has(a.pathname) || document.hidden || location.hash || location.search ||
          !a.getClientRects().length || net?.saveData || /2g|3g/.test(net?.effectiveType ?? '')) return;
      seen.add(a.pathname);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = a.pathname;
      link.referrerPolicy = 'no-referrer';
      document.head.append(link);
    }, 180);
  };
  header.addEventListener('pointerover', intent);
  header.addEventListener('focusin', intent);
  for (const event of ['pointerout','focusout','click']) header.addEventListener(event, cancel);
}
