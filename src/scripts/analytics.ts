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
const eligible = location.origin === site && !location.search && !location.hash &&
  !document.querySelector('#question,meta[name="robots"]') &&
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href === location.href;
let replayAllowed = !document.querySelector('#find');
let running = false;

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
  if (running || !eligible || location.hash || location.search) return;
  running = true;
  const layer = (browser.dataLayer ??= []);
  const tag: Tag = function () { layer.push(arguments); };
  browser.gtag = tag;
  tag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  });
  tag('js', new Date());
  tag('config', ga, {
    page_location: location.origin + location.pathname,
    allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: lifetime / 1000,
  });
  inject('https://www.googletagmanager.com/gtag/js?id=' + ga);

  const template = document.querySelector<HTMLTemplateElement>('#ahrefs-tag')!;
  const script = template.content.querySelector('script')!;
  inject(script.src, script.dataset.key);

  if (replayAllowed) {
    const queue: Tag = function () { (queue.q ??= []).push(arguments); };
    browser.clarity = queue;
    queue('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' });
    inject('https://www.clarity.ms/tag/zzmy307udl');
  }
}

function readChoice(): boolean | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof saved?.allow === 'boolean' && Number.isSafeInteger(saved.until) &&
      saved.until > Date.now() && saved.until <= Date.now() + lifetime) return saved.allow;
  } catch { /* Storage may be disabled. */ }
  return null;
}

function clearCookies() {
  let cookies: string[];
  try {
    cookies = document.cookie.split(';').map((item) => item.trim().split('=')[0]);
  } catch { return; }
  for (const name of ['_ga', '_ga_J8ZPZ2V208', '_clck', '_clsk']) {
    if (!cookies.includes(name)) continue;
    for (const domain of ['', '; Domain=' + location.hostname]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure' + domain;
    }
  }
}

export function setupAnalytics() {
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
      clearCookies();
      if (running) location.reload();
    }
    render(choice === null);
  }
  function choose(value: boolean) {
    choice = value;
    try {
      localStorage.setItem(key, JSON.stringify({ allow: value, until: Date.now() + lifetime }));
    } catch { /* The choice applies only to this page. */ }
    applyChoice();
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
  window.addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  applyChoice();
}
