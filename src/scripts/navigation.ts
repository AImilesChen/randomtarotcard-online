// Native popovers keep links usable before hydration and provide Escape and light dismissal.
export function setupNavigation() {
  const header = document.querySelector('header')!;
  const menu = header.querySelector<HTMLButtonElement>('#menu')!;
  const panels = header.querySelectorAll<HTMLElement>('[popover]');
  const native = typeof HTMLElement.prototype.showPopover === 'function';
  const banner = document.querySelector<HTMLElement>('#analytics');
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
    const limit = banner && !banner.hidden && getComputedStyle(banner).position === 'fixed' ? banner.getBoundingClientRect().top - 8 : window.innerHeight;
    panel.style.setProperty('--available', Math.max(100, limit - bounds.bottom - 8) + 'px');
    if (trigger !== menu) {
      const group = trigger.parentElement!.getBoundingClientRect();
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
  if (banner) new ResizeObserver(fit).observe(banner);
  panels.forEach(panel => {
    const trigger = header.querySelector<HTMLButtonElement>('[popovertarget="' + panel.id + '"]')!;
    if (native) {
      panel.addEventListener('toggle', () => update(panel, isOpen(panel)));
    } else {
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
      panel.querySelector('a')?.focus({ preventScroll: true });
    });
    panel.addEventListener('click', e => {
      if ((e.target as Element).closest('a')) close(panel);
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
