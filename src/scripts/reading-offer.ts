import { bindCheckout } from "./report-checkout";
import type { Spread, Reading } from '../lib/model';
import { reportPrice } from '../lib/report-price';

import { spreads } from '../lib/model';

const focus: Record<Spread, string> = {
  love3: 'Connect your needs with the pattern in your reading and find words for a conversation.',
  career3: 'See how your strength could help with the challenge you drew. Try a small change at work.',
  money3: 'Reflect on a habit, a trade-off and one small change. No financial advice or predictions.',
  three: 'Trace a thread from the past to the present and explore two ways the next chapter could unfold.',
  six: 'Compare two options through your hopes, fears, support and obstacles. Try a first step for each.',
  yes: 'Explore what a yes would involve and what a no would leave open.',
  daily: 'Take one thought from today into a week of small experiments.',
  one: 'Explore what this card could mean for you. Get two practical ways to act on it.',
};

export function readingOffer(spread: Spread, firstCard: string) {
  const count = spreads[spread].slots.length;
  const label = ['','One-card','','Three-card','','','Six-card'][count];
  const topic = spread === 'love3' ? 'love' : spread === 'career3' ? 'career' : 'personal';
  const title = count === 1 ? 'Go deeper with ' + firstCard : 'Your ' +
    (spread === 'six' ? 'Decision' : spread === 'three' ? 'Three-Card' : spreads[spread].title) + ' Report';
  const sample = '/six-card-report#' + topic + '/read';
  const attrs = 'target="_blank" rel="noopener noreferrer"';
  const compact = `<div class="readingReminder"><a href="#reportCheckout">
    <span aria-hidden="true">✦</span> Get My ${label} Report · ${reportPrice} →
  </a></div>`;
  const panel = `<aside class="readingOffer" aria-labelledby="offerTitle">
    <div class="offerBody">
      <div class="offerIntro">
        <div class="offerLabel"><span aria-hidden="true">✦</span> ${label} report</div>
        <h2 id="offerTitle">${title}</h2>
        <p>${focus[spread]}</p>
        <ul><li>8 chapters</li><li>7-day plan</li><li>Print or save as PDF</li></ul>
      </div>
      <form id="reportCheckout" class="offerPurchase" autocomplete="off" method="post" data-clarity-mask="true">
        <div class="offerPrice"><strong>${reportPrice}</strong> USD · One-time payment</div>
        <button type="button" class="offerQuestion" aria-expanded="false" aria-controls="reportFocus">
          <span class="focusTitle">Personalize your report <span class="optional">(optional)</span></span>
          <span class="focusAdded" hidden>✓ Question added · Edit</span>
        </button>
        <div id="reportFocus" hidden>
          <label for="reportPrompt">What would you like to focus on?</label>
          <textarea id="reportPrompt" rows="3" maxlength="300" autocomplete="off" spellcheck="false"
            aria-describedby="focusHint" placeholder="Add a question or a little background…"></textarea>
          <div class="focusTools">
            <button type="button" class="useQuestion" hidden>Use my earlier question</button>
            <button type="button" class="clearQuestion" hidden>Clear</button>
            <span class="focusCount">0 / 300</span>
          </div>
          <small id="focusHint">Write in English. Leave out names and sensitive details.</small>
        </div>
        <label for="reportEmail">Delivery email</label>
        <input id="reportEmail" type="email" placeholder="you@example.com" autocomplete="email" maxlength="120" required>
        <small id="reportNotice">By continuing, I confirm I’m 18+, accept the <a href="/terms" ${attrs}>Terms</a> and request my AI report immediately after payment. <a href="/privacy-policy" ${attrs}>Privacy</a></small>
        <button type="submit" value="request-report" aria-describedby="reportNotice" class="btn primary">Continue to Stripe · ${reportPrice} →</button>
        <small class="inline-foot">Email delivery · 30-day access</small>
        <div role="alert" hidden></div>
      </form>
      <a class="offerSample" href="${sample}" ${attrs}>
        <span class="offerPages" aria-hidden="true">
          ${[2, 1].map((n) => `<img loading="lazy" src="/report-samples/pages/${topic}-${n}-sm.webp" width="510" height="721" alt="">`).join('')}
        </span>
        <span>See a sample report&nbsp;↗</span>
      </a>
    </div>
  </aside>`;
  return { panel, compact };
}

export function bindOffer(stage: HTMLElement, reading: Reading, question: string) {
  const form = stage.querySelector<HTMLFormElement>('#reportCheckout')!;
  const email = form.querySelector<HTMLInputElement>('#reportEmail')!;
  const message = form.querySelector<HTMLElement>('[role=alert]')!;
  const reminder = stage.querySelector<HTMLAnchorElement>('.readingReminder a');
  if (reminder) reminder.onclick = event => {
    event.preventDefault();
    form.scrollIntoView({ block: 'center' });
    email.focus({ preventScroll: true });
  };
  const resetPrompt = bindPersonalization(form, question);
  bindCheckout(form, reading.spread, reading.cards, message,
    () => form.querySelector<HTMLTextAreaElement>('#reportPrompt')!.value.trim(), true);
  return () => {
    resetPrompt();
    email.value = '';
  };
}

function bindPersonalization(form: HTMLFormElement, question: string) {
  const toggle = form.querySelector<HTMLButtonElement>('.offerQuestion')!;
  const title = form.querySelector<HTMLElement>('.focusTitle')!;
  const editor = form.querySelector<HTMLElement>('#reportFocus')!;
  const prompt = form.querySelector<HTMLTextAreaElement>('#reportPrompt')!;
  const reuse = form.querySelector<HTMLButtonElement>('.useQuestion')!;
  const clear = form.querySelector<HTMLButtonElement>('.clearQuestion')!;
  const count = form.querySelector<HTMLElement>('.focusCount')!;
  const added = form.querySelector<HTMLElement>('.focusAdded')!;
  const sync = () => {
    const hasText = !!prompt.value.trim();
    reuse.hidden = !!prompt.value || !question;
    clear.hidden = !prompt.value;
    count.textContent = `${prompt.value.length} / ${prompt.maxLength}`;
    const tooLong = prompt.value.length > prompt.maxLength;
    prompt.setCustomValidity(tooLong ? 'Shorten your question to 300 characters or fewer.' : '');
    count.classList.toggle('tooLong', tooLong);
    added.hidden = !hasText || !editor.hidden;
    title.hidden = !added.hidden;
  };
  const expand = (open: boolean) => {
    editor.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    sync();
  };
  toggle.onclick = () => {
    if (!editor.hidden && !prompt.reportValidity()) return;
    expand(editor.hidden);
    if (!editor.hidden && reuse.hidden) prompt.focus();
  };
  prompt.oninput = sync;
  const replace = (value: string) => {
    prompt.value = value;
    prompt.dispatchEvent(new Event('input', { bubbles: true }));
    prompt.focus();
  };
  // Only an explicit action copies a free-reading question into the paid order.
  reuse.onclick = () => replace(question);
  clear.onclick = () => replace('');
  sync();
  return () => {
    question = '';
    prompt.value = '';
    expand(false);
  };
}
