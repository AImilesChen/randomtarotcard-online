// A shuffle fixes the order and a potential orientation for each position.
// Apply an upright-only preference at reveal time, without changing that deck.
export function selectedCard(card: { id: string; reversed: boolean }, reversals: boolean) {
  return { id: card.id, reversed: reversals && card.reversed };
}

export function pageOffset(offset: number, step: number, total: number, forward: boolean) {
  const count = Math.ceil(total / step);
  return ((Math.floor(offset / step) + (forward ? 1 : count - 1)) % count) * step;
}

export function swipeAction(dx: number, dy: number) {
  if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.4) return dx < 0 ? 'next' : 'prev';
  return Math.hypot(dx, dy) > 10 ? 'cancel' : 'tap';
}

export function browseDeck(picker: HTMLElement, events: Window, browse: (forward: boolean) => void) {
  let drag: {x: number; y: number; id: number} | undefined;
  let cancelClick = false;
  picker.addEventListener('pointerdown', e => {
    cancelClick = false;
    if (!e.isPrimary || e.button !== 0 || !(e.target as Element).closest('.fan')) return;
    drag = {x:e.clientX, y:e.clientY, id:e.pointerId};
  });
  events.addEventListener('pointercancel', () => { drag = undefined; cancelClick = true; });
  events.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const action = swipeAction(e.clientX - drag.x, e.clientY - drag.y);
    drag = undefined;
    cancelClick = action !== 'tap';
    if (action === 'next' || action === 'prev') browse(action === 'next');
  });
  picker.addEventListener('click', e => {
    if (cancelClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    }
    cancelClick = false;
  }, true);
}
