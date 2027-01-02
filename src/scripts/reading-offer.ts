import moneyTopics from '../../content/money-topics.json' with { type: 'json' };
import careerTopics from '../../content/career-topics.json' with { type: 'json' };
import { metric } from "./analytics";
import { bindCheckout, savedOrder, goToOrder } from "./report-checkout";
import type { Spread, Reading } from '../lib/model';
import { reportPrice } from '../lib/report-price';

import { spreads } from '../lib/model';

const focus: Record<Spread, string> = {
  love3: 'Explore two ways forward with these three cards, words to try and a seven-day plan.',
  career3: 'See how your strength could help with the challenge you drew. Try a small change at work.',
  next3: 'Explore two ways to take your next step, with words to try and a seven-day plan for your situation.',
  money3: 'Explore the patterns behind a spending choice and compare two ways to respond. For reflection only.',
  three: 'Trace a thread from the past to the present and explore two ways the next chapter could unfold.',
  six: 'Compare two options through your hopes, fears, support and obstacles. Try a first step for each.',
  yes: 'Explore what a yes would involve and what a no would leave open.',
  daily: 'Explore two ways to approach your question with today’s card. Get a personal seven-day plan you can revisit or save as a PDF.',
  one: 'Explore what this card could mean for you. Get two practical ways to act on it.',
};

export function readingOffer(spread: Spread, firstCard: string, area?:keyof typeof careerTopics | keyof typeof moneyTopics, reportCopy?:string) {
  const angle = spread === "career3" && area && Object.hasOwn(careerTopics,area) ? careerTopics[area as keyof typeof careerTopics] :
    spread === "money3" && area && Object.hasOwn(moneyTopics,area) ? moneyTopics[area as keyof typeof moneyTopics] : undefined;
  const count = spreads[spread].slots.length;
  const label = ['','One-card','','Three-card','','','Six-card'][count];
  const topic = spread === 'six' ? 'personal' : spread;
  const title = spread === 'next3' ? 'Turn Your Reading Into a 7-Day Action Plan' : spread === 'six' ? 'Explore Both Paths Before You Decide' : spread === 'three' ? 'Explore Two Possible Futures' : spread === 'daily' ? 'Your Personal 7-Day Tarot Report' : angle ? `Your ${angle.report} Report` : count === 1 ? 'Go deeper with ' + firstCard : 'Your ' +
    spreads[spread].title + ' Report';
  const sample = '/six-card-report#' + topic + '/read';
  const attrs = 'target="_blank" rel="noopener noreferrer"';
  const compact = `<div class="readingReminder"><a href="#reportCheckout">
    <span aria-hidden="true">✦</span> Get My ${spread === 'next3' ? 'Next Step' : label} Report · ${reportPrice} →
  </a></div>`;
  const panel = `<aside class="readingOffer" aria-labelledby="offerTitle">
    <div class="offerBody">
      <div class="offerIntro">
        <div class="offerLabel"><span aria-hidden="true">✦</span> ${label} report</div>
        <h2 id="offerTitle">${title}</h2>
        <p>${reportCopy ?? angle?.offer ?? focus[spread]}</p>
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
          <small id="focusHint">Write in English. Leave out names and sensitive details.${spread === 'money3' ? ' Omit amounts and account details.' : ''}</small>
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
          ${spread !== 'six' ? '<span class="offerBook">✦<br>' + spreads[spread].title + '<br>Report</span>' : [2, 1].map((n) => `<img loading="lazy" src="/report-samples/pages/${topic}-${n}-sm.webp" width="510" height="721" alt="">`).join('')}
        </span>
        <span>Read the ${spreads[spread].title.toLowerCase()} sample&nbsp;↗</span>
      </a>
    </div>
  </aside>`;
  return { panel, compact };
}

export function bindOffer(stage: HTMLElement, reading: Reading, question: string, tool?:string, ref?:string, area?:keyof typeof careerTopics | keyof typeof moneyTopics) {
  const form = stage.querySelector<HTMLFormElement>('#reportCheckout')!;
  const email = form.querySelector<HTMLInputElement>('#reportEmail')!;
  const message = form.querySelector<HTMLElement>('[role=alert]')!;
  const reminder = stage.querySelector<HTMLAnchorElement>('.readingReminder a');
  if (reminder) reminder.onclick = event => {
    event.preventDefault();
    form.scrollIntoView({ block: 'center' });
    email.focus({ preventScroll: true });
  };
  const offer = form.closest<HTMLElement>('.readingOffer')!;
  const sample = offer.querySelector<HTMLAnchorElement>('.offerSample')!;
  const entry = ref ? (ref.length === 48 ? 'saved-account' : 'saved-device') : tool;
  const track = (event: 'report_offer_viewed'|'report_sample_opened'|'report_checkout_started') =>
    !ref && metric(event, tool, reading.spread);
  const observer = !ref && 'IntersectionObserver' in window ? new IntersectionObserver(rows => {
    if (rows.some(row => row.isIntersecting) && track('report_offer_viewed')) observer?.disconnect();
  }, { threshold: 0.25 }) : null;
  observer?.observe(offer);
  sample.onclick = () => { track('report_sample_opened'); };
  if (ref && /^(?:[a-f0-9]{32}|[a-f0-9]{48})$/.test(ref)) {
    form.dataset.savedRef = ref;
    // Look up only the opaque bookmark. Never send the cards before checkout.
    void savedOrder(ref).then(({existing}) => {
      if (!existing || !form.isConnected || form.matches(':focus-within') ||
          email.disabled || form.querySelector('[aria-expanded=true]') || form.querySelector('textarea')?.value) return;
      const prior = document.createElement('div');
      prior.className = 'offerPurchase priorOrder';
      const title = document.createElement('h3');
      title.textContent = 'An order for this reading';
      const open = document.createElement('button');
      open.className = 'btn primary';
      open.textContent = existing.status === 'ready' ? 'View report →' :
        existing.status === 'checkout' ? 'Resume checkout →' : 'Check order status →';
      open.onclick = () => goToOrder(existing);
      const start = document.createElement('button');
      start.className = 'offerQuestion';
      start.textContent = 'Ask a new question · ' + reportPrice;
      start.onclick = () => {
        prior.remove();
        form.hidden = false;
        form.querySelector<HTMLButtonElement>('.offerQuestion')!.click();
        const question = form.querySelector('textarea')!;
        question.required = true;
        form.querySelector('.optional')!.textContent = '(new question required)';
        question.focus();
        if (reminder) reminder.textContent = 'New report · ' + reportPrice + ' →';
      };
      if (reminder) {
        reminder.textContent = open.textContent;
        reminder.onclick = e => {
          e.preventDefault();
          if (form.hidden) open.click();
          else form.querySelector('textarea')!.focus();
        };
      }
      prior.append(title, open, start);
      form.hidden = true;
      form.after(prior);
    }).catch(() => { /* The server repeats the check before creating a checkout. */ });
  }
  const resetPrompt = bindPersonalization(form, question);
  bindCheckout(form, reading.spread, reading.cards, message,
    () => form.querySelector<HTMLTextAreaElement>('#reportPrompt')!.value.trim(), true, entry, () => { track('report_checkout_started'); }, area);
  return () => {
    observer?.disconnect();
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
  const dailyPrompt=form.closest('[data-tool="daily"]')?.querySelector<HTMLTextAreaElement>('#dailyPrompt');
  if (dailyPrompt || (question && form.closest('[data-tool="love"],[data-tool="career"],[data-tool="three-card"],[data-tool="six-card"],[data-tool="next"]'))) {
    toggle.after(reuse);
    reuse.classList.add('loveReuse');
  }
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
  const revise=()=>{question=dailyPrompt?.value.trim()||'';sync();};
  dailyPrompt?.addEventListener('input',revise);
  prompt.oninput = sync;
  const replace = (value: string) => {
    prompt.value = value;
    prompt.dispatchEvent(new Event('input', { bubbles: true }));
    prompt.focus();
  };
  // Only an explicit action copies a free-reading question into the paid order.
  reuse.onclick = () => { expand(true); replace(question); };
  clear.onclick = () => replace('');
  sync();
  return () => {
    dailyPrompt?.removeEventListener('input',revise);
    question = '';
    prompt.value = '';
    expand(false);
  };
}
