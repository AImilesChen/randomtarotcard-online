import { calculateBirthCard } from '../lib/birth';

export function setupBirth(section: HTMLElement) {
  // A restored page has a fresh form, not the result that set its former scroll position.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const form = section.querySelector('form')!;
  const entry = section.querySelector<HTMLElement>('#birth-entry')!;
  const result = section.querySelector<HTMLElement>('#birth-result')!;
  const error = section.querySelector<HTMLElement>('#birth-error')!;
  const fields = {
    month: form.querySelector('select')!,
    day: form.querySelector<HTMLInputElement>('#birth-day')!,
    year: form.querySelector<HTMLInputElement>('#birth-year')!,
  };

  function clearError() {
    error.textContent = '';
    for (const field of Object.values(fields)) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }

  function reset() {
    result.replaceChildren();
    result.hidden = true;
    form.reset();
    clearError();
    entry.classList.remove('birthComplete');
    form.hidden = false;
  }

  form.addEventListener('input', clearError);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearError();
    const card = calculateBirthCard({
      month: fields.month.value,
      day: fields.day.value.trim(),
      year: fields.year.value.trim(),
    });
    if ('field' in card) {
      const invalid = fields[card.field];
      error.textContent = card.message;
      invalid.setAttribute('aria-invalid', 'true');
      invalid.setAttribute('aria-describedby', error.id);
      invalid.focus();
      return;
    }
    const template = section.querySelector<HTMLTemplateElement>('#birth-card-' + card.number)!;
    result.replaceChildren(template.content.cloneNode(true));
    const sum = String(card.sum);
    const total = result.querySelector('.birthSum span');
    if (total) total.textContent = card.sum > 22
      ? sum + ' → ' + [...sum].join(' + ') + ' = ' + card.number
      : 'Your digits add up to ' + sum;
    const math = result.querySelector('details')!;
    math.ontoggle = () => {
      math.querySelector('p')!.textContent = math.open ? [...card.digits].join(' + ') + ' = ' + sum : '';
    };
    result.querySelector('button')!.onclick = () => {
      reset();
      fields.month.focus({preventScroll: true});
      window.scrollTo(0, 0);
    };
    form.reset();
    form.hidden = true;
    entry.classList.add('birthComplete');
    result.hidden = false;
    result.querySelector('h2')!.focus({preventScroll: true});
    window.scrollTo(0, 0);
  });

  // Discard the entire result, including the disclosure that can reconstruct the date.
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      reset();
      window.scrollTo(0, 0);
    }
  });
  reset();
  form.querySelector('fieldset')!.disabled = false;
}
