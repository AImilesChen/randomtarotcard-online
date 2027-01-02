const site = 'https://randomtarotcard.online';
const ga = 'G-J8ZPZ2V208';
const key = 'rtc:analytics:v1';
const lifetime = 180 * 86400000;

type Tag = ((...args: unknown[]) => void) & { q?: IArguments[] };
const browser = window as Window & {
  clarity?: Tag;
  gtag?: Tag;
  dataLayer?: IArguments[];
  'ga-disable-G-J8ZPZ2V208'?: boolean;
};

// Decide once, before routing can remove a private fragment or replace the page.
const landing = new URL(location.href);
const privateTool = ['/birth-tarot-card','/free-tarot-reading','/yes-or-no-tarot','/yes-no-tarot'].includes(location.pathname.replace(/\/$/, '')) ||
  Boolean(document.querySelector('[data-private-tool]'));
const campaign =
  Boolean(landing.search) &&
  [...landing.searchParams.keys()].every((key) => /^utm_(source|campaign|medium|content|term|id)$/.test(key));
const eligible =
  !privateTool &&
  location.origin === site &&
  (!location.search || campaign) &&
  !location.hash &&
  !document.querySelector('#question,meta[name="robots"]') &&
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ===
    location.origin + location.pathname;
let replayAllowed = !['/next-step-tarot', '/money-tarot', '/tarot-card-combinations'].includes(landing.pathname.replace(/\/$/, '')) &&
  !document.querySelector('#find');
let running = false;
let counter: {report(event:string):void;stop():void}|undefined;
let pending:string[]=[];
function startCounter(){
  if (!window.crypto?.randomUUID || readChoice()!==true) return;
  const permitted=()=>running&&readChoice()===true;
  void import('./traffic').then(({trackTraffic})=>{
    if(!permitted())return;
    counter=trackTraffic(landing,permitted);
    for (const name of pending) counter?.report(name);
    pending=[];
  }).catch(()=>{pending=[]});
}
let onStart: (() => void) | undefined;
type Metric =
  | 'money_topic_selected'
  | 'money_follow_up'
  | 'report_offer_viewed'
  | 'report_sample_opened'
  | 'report_checkout_started'
  | 'draw_mode_selected'
  | 'deck_shuffled'
  | 'deck_browsed'
  | 'reversal_toggled'
  | 'draw_settings_opened'
  | 'spread_opened'
  | 'tool_view'
  | 'pair_started'
  | 'pair_viewed'
  | 'pair_turned'
  | 'pair_changed'
  | 'pair_copied'
  | 'draw_started'
  | 'draw_completed'
  | 'spread_selected'
  | 'reading_completed'
  | 'single_topics_viewed'
  | 'single_practice_viewed'
  | 'card_meaning_viewed'
  | 'reading_saved'
  | 'reading_shared'
  | 'daily_tarot_return'
  | 'daily_restored';

// Only categorical values from the tool. No IDs, directions, free text or URLs.
export function metric(event: Metric, tool?: string, spread?: string, mode?: string) {
  if (
    !running ||
    location.search ||
    location.hash ||
    !tool ||
    ![
      'home',
      'generator',
      'love',
      'career',
      'next',
      'money',
      'spreads',
      'free-reading',
      'three-card',
      'six-card',
      'yes-no',
      'daily',
      'library',
      'combinations',
      'detail',
    ].includes(tool) ||
    (spread && !['one', 'three', 'love3', 'career3', 'money3', 'next3', 'six', 'daily', 'yes'].includes(spread)) ||
    (mode && !['manual', 'example', 'random', 'pick', 'direct', 'result', 'library'].includes(mode))
  )
    return false;
  try {
    if(event==='draw_completed'||event==='report_offer_viewed'||event==='report_checkout_started'){
      try{if(counter)counter.report(event);else if(pending.length<20)pending.push(event)}catch{/* Optional counts never block the tool. */}
    }
    browser.gtag?.('event', event, {
      tool,
      ...(spread && { spread }),
      ...(mode && { draw_mode: mode }),
      send_to: ga,
      entry_type: campaign ? 'campaign' : 'standard',
    });
    return true;
  } catch {
    return false;
  }
}

// Capture consent when the visitor searches, then recheck it after typing settles.
export function scheduleLibrarySearch(count: number) {
  if (!running || location.search || location.hash || landing.pathname !== '/tarot-card-meanings') return;
  const bucket = count === 0 ? 'none' : count === 1 ? 'one' : count <= 4 ? 'two_to_four' : 'five_plus';
  return window.setTimeout(() => {
    if (!running || location.search || location.hash || !document.querySelector('#library')) return;
    try {
      browser.gtag?.('event', 'library_search', { tool: 'library', result_bucket: bucket, send_to: ga });
    } catch { /* A blocked analytics tag should not affect lookup. */ }
  }, 750);
}

export function endReplay() {
  if (!replayAllowed) return;
  replayAllowed = false;
  browser.clarity?.('stop');
}

function inject(src: string, dataKey?: string) {
  const node = document.createElement('script');
  node.async = true;
  node.src = src;
  if (dataKey) node.dataset.key = dataKey;
  document.head.append(node);
}

function start() {
  if (running || !eligible || location.hash) return;
  // Strip campaign parameters before any vendor loads.
  if (campaign && location.href === landing.href) history.replaceState(history.state, '', location.pathname);
  if (location.search) return;
  running = true;
  startCounter();
  const layer = (browser.dataLayer ??= []);
  const tag: Tag = function () {
    layer.push(arguments);
  };
  browser.gtag = tag;
  tag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  tag('js', new Date());
  tag('config', ga, {
    page_location: location.origin + location.pathname,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: lifetime / 1000,
  });
  inject('https://www.googletagmanager.com/gtag/js?id=' + ga);

  onStart?.();
  if ('PerformanceObserver' in window) {
    // No attribution build, DOM nodes, URLs or reading data in performance events.
    void import('web-vitals').then(({onLCP, onINP, onCLS}) => {
      const send = ({name, value}: {name:string; value:number}) => {
        if (!running || location.pathname !== landing.pathname || location.search || location.hash ||
            !Number.isFinite(value) || readChoice() !== true) return;
        browser.gtag?.('event', 'web_vital', {
          metric_name: name, value: Math.round(name === 'CLS' ? value * 1000 : value),
          metric_unit: name === 'CLS' ? 'thousandths' : 'ms', send_to: ga,
        });
      };
      if (running) { onLCP(send); onINP(send); onCLS(send); }
    }).catch(() => { /* Metrics must never block reading. */ });
  }
  const template = document.querySelector<HTMLTemplateElement>('#ahrefs-tag')!;
  const script = template.content.querySelector('script')!;
  inject(script.src, script.dataset.key);

  if (replayAllowed) {
    const queue: Tag = function () {
      (queue.q ??= []).push(arguments);
    };
    browser.clarity = queue;
    queue('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' });
    inject('https://www.clarity.ms/tag/zzmy307udl');
  }
}

export function readChoice(): boolean | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (
      typeof saved?.allow === 'boolean' &&
      Number.isSafeInteger(saved.until) &&
      saved.until > Date.now() &&
      saved.until <= Date.now() + lifetime
    )
      return saved.allow;
  } catch {
    /* Storage may be disabled. */
  }
  return null;
}

function clearCookies() {
  let cookies: string[];
  try {
    cookies = document.cookie.split(';').map((item) => item.trim().split('=')[0]);
  } catch {
    return;
  }
  for (const name of ['_ga', '_ga_J8ZPZ2V208', '_clck', '_clsk']) {
    if (!cookies.includes(name)) continue;
    for (const domain of ['', '; Domain=' + location.hostname]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure' + domain;
    }
  }
}

export function setupAnalytics(whenReady?: () => void) {
  if (privateTool) return;
  onStart = whenReady;
  const settings = document.querySelector<HTMLButtonElement>('#privacy-settings')!;
  const panel = document.querySelector<HTMLElement>('#analytics')!;
  const deny = document.querySelector<HTMLButtonElement>('#decline')!;
  const allow = document.querySelector<HTMLButtonElement>('#allow')!;
  const note = panel.querySelector('small')!;
  settings.hidden = false;
  let choice = readChoice();

  function render(open: boolean) {
    panel.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    note.hidden = !running;
    deny.setAttribute('aria-pressed', String(choice === false));
    allow.setAttribute('aria-pressed', String(choice === true));
  }
  function applyChoice() {
    if (choice === true) start();
    else if (location.origin === site) {
      if (running) {
        browser['ga-disable-G-J8ZPZ2V208'] = true;
        browser.gtag?.('consent', 'update', { analytics_storage: 'denied' });
        browser.clarity?.('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
        endReplay();
      }
      counter?.stop();
      counter=undefined;
      pending=[];
      try{localStorage.removeItem('rtc:traffic:v1')}catch{/* storage blocked */}
      clearCookies();
      if (running) {
        running = false;
        location.reload();
      }
    }
    // Reading links are ineligible for analytics. Keep settings accessible without covering the result.
    render(choice === null && !/^#(saved|reading|pair|card)=/.test(landing.hash));
  }
  function choose(value: boolean) {
    choice = value;
    try {
      localStorage.setItem(key, JSON.stringify({ allow: value, until: Date.now() + lifetime }));
    } catch {
      /* The choice applies only to this page. */
    }
    applyChoice();
    settings.focus({ preventScroll: true });
  }
  deny.onclick = () => choose(false);
  allow.onclick = () => choose(true);
  settings.onclick = () => {
    render(true);
    deny.focus();
  };
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      render(false);
      settings.focus({ preventScroll: true });
    }
  };
  function sync() {
    choice = readChoice();
    applyChoice();
  }
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) sync();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) sync();
  });
  applyChoice();
}
