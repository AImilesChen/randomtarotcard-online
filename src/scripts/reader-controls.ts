export function bindReader(root: HTMLElement) {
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
