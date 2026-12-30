import type { Spread } from '../lib/model';
import { reportPrice } from '../lib/report-price';
import '../styles/reading-offer.css';

const focus: Record<Spread, string> = {
  love3:
    'Speak up or give it time? Compare both paths and find words for a conversation about what you need.',
  career3:
    'Would a new role change your workday? Compare two paths and find the right questions to ask before deciding.',
  money3:
    'Explore the feelings and habits behind a choice with six cards. For personal reflection only. No financial advice or predictions.',
  three:
    'You’ve traced a pattern over time. See how a six-card report compares two possible next steps and turns each into a small experiment.',
  six: 'What happens when hope and hesitation point in different directions? See how a report connects six positions to compare two options.',
  yes: 'What would a yes involve? What would a no leave open? See how six cards can help you explore both possibilities.',
  daily:
    'Take one thought from today into the week ahead. See how six cards can turn a question into a seven-day plan.',
  one: 'Have a choice in mind? See how a six-card report compares two paths and gives you a concrete first step for each.',
};

export function readingOffer(spread: Spread, canExtend: boolean, draw?: string) {
  const love = spread === 'love3',
    career = spread === 'career3';
  const topic = love ? 'love' : career ? 'career' : 'personal';
  const title = love
    ? 'Personal Love Report'
    : career
      ? 'Personal Career Report'
      : spread === 'one' || spread === 'daily'
        ? 'Personal Tarot Report'
        : 'Personal Decision Report';
  const explore = love
    ? 'Explore My Love Report'
    : career
      ? 'Explore My Career Report'
      : 'Explore the Report';
  const product = '/six-card-report#report-' + topic;
  const sample = '/six-card-report#' + topic + '/read';
  const attrs = 'target="_blank" rel="noopener noreferrer"';
  const demo = import.meta.env.PUBLIC_REPORT_COMMERCE === '1';
  const note = draw ? 'Free preview · Check availability' : demo ? 'Local demo only · No charge' : 'One report · Check availability';
  const compact = `<div class="readingReminder"><a href="${product}" ${attrs}>
    <span aria-hidden="true">✦</span> Explore the ${title}&nbsp;<span aria-hidden="true">↗</span>
  </a></div>`;
  const panel = `<aside class="readingOffer" aria-labelledby="offerTitle">
    <div class="offerBody">
      <div class="offerIntro">
        <div class="offerLabel"><span aria-hidden="true">✦</span> Six-card report</div>
        <h2 id="offerTitle">${title}</h2>
        <p>${focus[spread]}</p>
        <ul><li>8 chapters</li><li>7-day plan</li><li>Print or save as PDF</li></ul>
      </div>
      <div class="offerPurchase">
        <div class="offerPrice"><strong>${reportPrice}</strong> USD · One-time fee</div>
        <small>${note}</small>
        <a class="btn primary" href="${draw ? '/six-card-report/create#draw='+draw : product}" ${attrs}>${draw ? 'Preview My Report' : explore} ↗</a>
      </div>
      <a class="offerSample" href="${sample}" ${attrs}>
        <span class="offerPages" aria-hidden="true">
          ${[2, 1].map((n) => `<img loading="lazy" src="/report-samples/pages/${topic}-${n}-sm.webp" width="510" height="721" alt="">`).join('')}
        </span>
        <span>Read free sample&nbsp;↗</span>
      </a>
    </div>
    ${
      canExtend
        ? `<div class="offerExtra">
      <span>Keep your three cards. Explore hope, fear and support.</span>
      <button type="button" class="btn" data-action="extra-cards" aria-controls="extraCards" aria-expanded="false">Draw 3 More Cards Free</button>
    </div><section id="extraCards" tabindex="-1" aria-label="Three additional cards" hidden></section>`
        : ''
    }
  </aside>`;
  return { panel, compact };
}
