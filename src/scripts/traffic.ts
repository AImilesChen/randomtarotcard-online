import { pageCode, origins } from "../lib/traffic-pages.mjs";
const key = "rtc:traffic:v1",
  day = 86400000;
function classify(landing: URL) {
  const raw = landing.searchParams.get("utm_source")?.toLowerCase();
  if (raw) return origins.includes(raw) ? raw : "other";
  if (!document.referrer) return "direct";
  try {
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (host === landing.hostname) return "direct";
    if (/(^|\.)google\.(?:com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(host))
      return "google";
    for (const name of origins.slice(2, -1))
      if (host === name + ".com" || host.endsWith("." + name + ".com"))
        return name;
  } catch {}
  return "other";
}
function visitor() {
  const now = Date.now();
  try {
    const item = JSON.parse(localStorage.getItem(key) || "null");
    if (
      item?.until > now &&
      item.until <= now + 30 * day &&
      typeof item.id === "string" &&
      item.id.length === 36
    )
      return item;
  } catch {}
  const item = { id: crypto.randomUUID(), until: now + 30 * day };
  localStorage.setItem(key, JSON.stringify(item));
  return item;
}
export function trackTraffic(landing: URL, permitted: () => boolean) {
  const page = pageCode(landing.pathname);
  if (!page || !permitted()) return;
  let token = visitor(),
    view = crypto.randomUUID(),
    seq = 0,
    draws = 0,
    stage = 1;
  let last = Date.now(),
    active = last,
    utc = Math.floor(last / day),
    elapsed = 0,
    stopped = false,
    visible = document.visibilityState === "visible";
  const source = classify(landing);
  const device =
    innerWidth < 768 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop";
  const lifecycle = new AbortController();
  const options = { signal: lifecycle.signal, passive: true };
  function allowed() {
    return (
      !stopped &&
      permitted() &&
      !location.search &&
      !location.hash &&
      location.pathname === landing.pathname
    );
  }
  function elapsedAt(now: number) {
    if (visible && allowed())
      elapsed += Math.max(0, Math.min(now, active + 60000) - last);
    last = now;
  }
  function report(event?: string) {
    if (!allowed() || (!visible && event !== "hide")) return;
    const now = Date.now();
    if (token.until <= now || utc !== Math.floor(now / day)) {
      try {
        token = visitor();
      } catch {
        return stop();
      }
      utc = Math.floor(now / day);
      view = crypto.randomUUID();
      draws = 0;
      stage = 1;
      seq = 0;
      elapsed = 0;
      last = now;
    }
    elapsedAt(now);
    if (event === "draw_completed") {
      draws++;
      stage = Math.max(stage, 2);
    } else if (event === "report_offer_viewed" && stage === 2) stage = 3;
    else if (event === "report_checkout_started" && stage === 3) stage = 4;
    else if (event && event !== "hide") return;
    const seconds = Math.min(30, Math.floor(elapsed / 1000));
    if (seq && (!event || event === "hide") && seconds === 0) return;
    elapsed %= 1000;
    const body = JSON.stringify({
      consent: true,
      visitor: token.id,
      view,
      seq: ++seq,
      draws,
      stage,
      seconds,
      page,
      source,
      device,
      observed: now,
    });
    void fetch("/api/ops/traffic", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RTC-Traffic": "1" },
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      keepalive: true,
      body,
    }).catch(() => {});
  }
  function activity() {
    const now = Date.now();
    elapsedAt(now);
    if (visible && now - active >= 1800000) {
      view = crypto.randomUUID();
      seq = 0;
      stage = 1;
      draws = 0;
      elapsed = 0;
      report();
    }
    active = now;
  }
  function visibility() {
    const next = document.visibilityState === "visible";
    if (next === visible) return;
    if (!next) {
      report("hide");
      visible = false;
    } else {
      last = Date.now();
      visible = true;
      activity();
      if (!seq) report();
    }
  }
  function stop() {
    stopped = true;
    clearInterval(timer);
    lifecycle.abort();
  }
  const timer = window.setInterval(() => {
    if (!permitted()) {
      stop();
      return;
    }
    if (visible && Date.now() - active <= 90000) report();
  }, 30000);
  for (const e of ["pointerdown", "keydown", "scroll", "touchstart"])
    window.addEventListener(e, activity, options);
  document.addEventListener("visibilitychange", visibility, options);
  window.addEventListener(
    "pagehide",
    (e) => {
      if (visible) report("hide");
      visible = false;
      if (!e.persisted) stop();
    },
    options,
  );
  window.addEventListener("pageshow", visibility, options);
  report();
  return { report, stop };
}
