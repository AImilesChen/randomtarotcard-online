import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import { readFileSync } from "node:fs";
import { pageCode, origins } from "../src/lib/traffic-pages.mjs";
const script = stripTypeScriptTypes(
  readFileSync("src/scripts/traffic.ts", "utf8"),
)
  .replace(/^import .*$/m, "")
  .replace("export function", "function");
function setup() {
  let consent = true,
    t = Date.UTC(2026, 9, 3, 12),
    timer;
  const hits = [],
    events = new EventTarget(),
    storage = new Map(),
    location = new URL("https://randomtarotcard.online/love-tarot");
  const doc = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    referrer: "https://www.google.co.uk/?q=SECRET",
  });
  const counter = runInNewContext(
    script + ";trackTraffic(location,permitted)",
    {
      pageCode,
      origins,
      location,
      document: doc,
      permitted: () => consent,
      Date: { now: () => t },
      innerWidth: 390,
      AbortController,
      URL,
      crypto,
      fetch: async (path, o) => {
        assert.equal(path, "/api/ops/traffic");
        hits.push(JSON.parse(o.body));
      },
      localStorage: {
        getItem: (k) => storage.get(k),
        setItem: (k, v) => storage.set(k, v),
      },
      window: Object.assign(events, {
        setInterval(fn) {
          timer = fn;
          return 1;
        },
      }),
      clearInterval() {
        timer = () => {};
      },
    },
  );
  return {
    hits,
    counter,
    events,
    doc,
    location,
    deny() {
      consent = false;
    },
    advance(ms) {
      t += ms;
      timer();
    },
  };
}
test("Idle and hidden time are excluded, and withdrawal stops collection", () => {
  const { hits, events, advance, deny, doc, counter } = setup();
  assert.equal(hits[0].source, "google");
  assert.equal(hits[0].device, "mobile");
  advance(30000);
  advance(30000);
  advance(30000);
  advance(30000);
  assert.equal(
    hits.reduce((n, e) => n + e.seconds, 0),
    60,
  );
  events.dispatchEvent(new Event("scroll"));
  advance(10000);
  doc.visibilityState = "hidden";
  doc.dispatchEvent(new Event("visibilitychange"));
  const n = hits.length;
  advance(30000);
  counter.report("draw_completed");
  assert.equal(hits.length, n);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  events.dispatchEvent(new Event("keydown"));
  advance(10000);
  assert.equal(hits.at(-1).seconds, 10);
  assert.doesNotMatch(JSON.stringify(hits), /SECRET|co.uk|https/);
  deny();
  advance(30000);
  counter.report("draw_completed");
  assert.equal(hits.length, n + 1);
});
test("Only an ordered funnel on an eligible page advances stages, and persistent browsers rotate identifiers", () => {
  const { hits, counter, advance, location, events } = setup();
  counter.report("report_checkout_started");
  counter.report("report_offer_viewed");
  counter.report("draw_completed");
  counter.report("report_offer_viewed");
  counter.report("report_checkout_started");
  assert.deepEqual(
    hits.map((e) => e.stage),
    [1, 2, 3, 4],
  );
  location.hash = "#reading=SECRET";
  advance(30000);
  assert.equal(hits.length, 4);
  location.hash = "";
  advance(31 * 86400000);
  events.dispatchEvent(new Event("pointerdown"));
  assert.notEqual(hits.at(-1).visitor, hits[0].visitor);
  assert.equal(hits.at(-1).stage, 1);
});
