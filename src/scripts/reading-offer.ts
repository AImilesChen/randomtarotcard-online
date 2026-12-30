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
        <label for="reportEmail">Delivery email</label>
        <input id="reportEmail" type="email" placeholder="you@example.com" autocomplete="email" maxlength="120" required>
        <button type="button" class="offerQuestion" aria-pressed="false" hidden>+ Include my question in the report</button>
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
  const toggle = form.querySelector<HTMLButtonElement>('.offerQuestion')!;
  const message = form.querySelector<HTMLElement>('[role=alert]')!;
  const reminder = stage.querySelector<HTMLAnchorElement>('.readingReminder a');
  if (reminder) reminder.onclick = event => {
    event.preventDefault();
    form.scrollIntoView({ block: 'center' });
    email.focus({ preventScroll: true });
  };
  let include = false;
  if (question && question.length <= 300) {
    toggle.hidden = false;
    toggle.onclick = () => {
      include = !include;
      toggle.setAttribute('aria-pressed', String(include));
      toggle.textContent = include ? '✓ Question included · Remove' : '+ Include my question in the report';
      message.hidden = true;
    };
  }
  bindCheckout(form, reading.spread, reading.cards, message, () => include ? question : '', true);
  return () => {
    question = '';
    include = false;
    toggle.hidden = true;
    email.value = '';
  };
}
