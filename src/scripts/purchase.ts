import { decode, encode, shuffle, spreads, type Picked } from "../lib/model";
import product from "../../content/reports/product.json";
import { render } from "./report-reader";
import { bindReader } from "./reader-controls";

type Draft = {
  question: string;
  context: string;
  focus: number;
  hand: Picked[];
  choices: string;
  deadline: string;
};
type Row = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  created: number;
  expires: number;
  email: string;
  version?: string;
  input?: Draft;
  report?: Parameters<typeof render>[0];
  question?: string;
  hand?: Picked[];
  delivery?: string;
};
const by = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const root = by("purchase"),
  portal = root.dataset.portal === "true",
  view = by("orderView"),
  msg = by("buyError"),
  doc = by("document");
const deck = JSON.parse(root.dataset.deck!) as string[][];
const names = new Map(deck.map(([k, name]) => [k.split(":")[0], name]));
const ids = new Set(names.keys());
let hand: Picked[] = [],
  version = 0,
  timer = 0,
  session: Promise<unknown> | undefined;
const status: Record<string, string> = {
  checkout: "Awaiting payment",
  cancelled: "Checkout closed",
  declined: "Payment failed",
  expired: "Expired",
  ready: "Ready",
  working: "Writing your report",
  retry: "Preparing your report",
  queued: "Payment confirmed",
  refunded: "Refunded",
  refunding: "Refund in progress",
  review: "Under review",
  deleted: "Deleted",
  preview: "Order draft",
};
const errors: Record<string, string> = {
  mail_unavailable:
    "Email recovery is unavailable right now. Please contact support with your order number.",
  closed: "New orders are paused. No new payment was started.",
  invalid: "Check your details and try again.",
  email: "Check your email address.",
  scope:
    "Please choose a personal reflection question without medical, legal or financial advice.",
  revise: "Use plain English without names, links or sensitive information.",
  clarify: "Please add a little context in English, at least four words.",
  limit: "Please wait before trying again.",
  missing:
    "We could not find that order in this browser. Use the recovery link below.",
  expired:
    "This draft or link has expired. Please request a fresh link or preview.",
  conflict: "The order changed. Open My Reports to see its current status.",
  access: "Allow essential cookies for this site, then refresh.",
};
function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  cls = "",
) {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function link(text: string, href: string, cls = "") {
  const a = node("a", text, cls);
  a.href = href;
  return a;
}
function warn(err: unknown) {
  msg.textContent =
    errors[(err as Error).message] ||
    "Unable to check your order. If you already paid, check My Reports before trying again.";
  msg.hidden = false;
  msg.scrollIntoView({ block: "nearest" });
}
async function post<T>(path: string, data: unknown = {}): Promise<T> {
  const res = await fetch("/api/stripe/" + path, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000),
  });
  const body = await res.json();
  if (!res.ok) throw Error(body.error);
  return body;
}
async function api<T>(path: string, body?: unknown) {
  session ??= post("session").catch((e) => {
    session = undefined;
    throw e;
  });
  await session;
  return post<T>(path, body);
}
function activate(b: HTMLButtonElement, fn: () => Promise<void>) {
  return async (e: Event) => {
    e.preventDefault();
    if (b.disabled) return;
    const v = version;
    b.disabled = true;
    msg.hidden = true;
    try {
      await fn();
    } catch (err) {
      if (v === version) warn(err);
    } finally {
      b.disabled = false;
    }
  };
}
function action(text: string, fn: () => Promise<void>, primary = false) {
  const b = node("button", text, primary ? "btn primary" : "btn");
  b.type = "button";
  b.onclick = activate(b, fn);
  return b;
}
function panel(title: string, tag = "Personal report") {
  const d = node("section", "", "buyPanel");
  const h = node("h1", title);
  h.tabIndex = -1;
  d.append(node("span", tag, "rpLabel"), h);
  view.replaceChildren(d);
  view.hidden = false;
  by("buyer")?.setAttribute("hidden", "");
  h.focus({ preventScroll: true });
  return d;
}
const stamp = (n: number) =>
  new Date(n).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const total = (o: Row) => "$" + (o.amount / 100).toFixed(2) + " " + o.currency;
function input(parent: HTMLElement, label: string, type: string) {
  const l = node("label", label);
  const el = node("input");
  el.type = type;
  el.required = true;
  el.maxLength = type === "email" ? 120 : 18;
  el.autocomplete = type === "email" ? "email" : "off";
  l.append(el);
  parent.append(l);
  return el;
}
function copyNumber(id: string) {
  const button = action("Copy order number", async () => {
    try {
      await navigator.clipboard.writeText(id);
      button.textContent = "Order number copied";
    } catch {
      button.textContent = "Select and copy " + id;
    }
  });
  button.className = "copyOrder";
  return button;
}

function editAnswers(o: Row) {
  const d = panel("Edit your answers", "Same six cards · No charge");
  const form = by<HTMLFormElement>("reportQuestion").cloneNode(
    true,
  ) as HTMLFormElement;
  form.id = "editAnswers";
  form.hidden = false;
  form.querySelector(".rpLabel")?.remove();
  const fields = [
    "question",
    "context",
    "focus",
    "choices",
    "deadline",
  ] as const;
  for (const field of fields) {
    const control = form.elements.namedItem(field) as HTMLInputElement;
    control.value = String(o.input![field] ?? "");
  }
  form.querySelector("details")!.open = !!(
    o.input!.choices || o.input!.deadline
  );
  let requestId = crypto.randomUUID();
  form.oninput = () => {
    requestId = crypto.randomUUID();
  };
  const submit = form.querySelector("button")!;
  submit.textContent = "Save and review";
  const back = action("Cancel changes", async () => {
    msg.hidden = true;
    review(o);
  });
  d.append(form, back);
  const current = version;
  form.onsubmit = activate(submit, async () => {
    back.disabled = true;
    const values = Object.fromEntries(new FormData(form));
    try {
      const updated = await api<Row>("preview", {
        input: { ...values, focus: Number(values.focus), hand: o.input!.hand },
        requestId,
        consent: true,
        revision: { id: o.id, version: o.version },
      });
      if (current === version) {
        review(updated);
        window.scrollTo(0, 0);
      }
    } finally {
      back.disabled = false;
    }
  });
  window.scrollTo(0, 0);
}
function review(o: Row) {
  const d = panel("Review your order", "One-time payment");
  d.append(
    node("p", o.input!.question),
    node(
      "p",
      o
        .input!.hand.map(
          (c) => names.get(c.id) + (c.reversed ? " (reversed)" : ""),
        )
        .join(" · "),
    ),
    node("h2", total(o)),
    node(
      "p",
      "One AI-assisted digital report. No subscription. Read online for 30 days or print to PDF.",
    ),
    node("small", "Order " + o.id + " · Draft expires " + stamp(o.expires)),
  );
  const answers = o.input!;
  const summary = node("details", "", "answerSummary");
  summary.append(
    node("summary", "Review context and focus"),
    node("p", answers.context),
    node(
      "p",
      ["Compare two options", "Find the words", "Take a first step"][
        answers.focus
      ],
    ),
  );
  if (answers.choices)
    summary.append(node("p", "Options · " + answers.choices));
  if (answers.deadline)
    summary.append(node("p", "Timing · " + answers.deadline));
  const edit = action("Edit answers", async () => editAnswers(o));
  edit.className = "editOrder";
  d.append(summary, edit);
  const form = node("form"),
    email = input(form, "Delivery email", "email"),
    confirm = input(form, "Confirm email", "email");
  confirm.autocomplete = "off";
  const terms = node("label", "", "agree"),
    check = node("input");
  check.type = "checkbox";
  check.required = true;
  terms.append(
    check,
    " I agree to the ",
    link("Terms of Use", "/terms"),
    " and request digital delivery to begin when Stripe confirms payment. If we cannot generate the report, we will initiate a full refund.",
  );
  const pay = node(
    "button",
    "Continue to Stripe · " + total(o).replace(" ", "\u00a0"),
    "btn primary",
  );
  const mismatch = node(
    "small",
    "Your email addresses don’t match.",
    "fieldError",
  );
  mismatch.id = "emailError";
  mismatch.hidden = true;
  mismatch.setAttribute("role", "alert");
  const resetError = () => {
    confirm.removeAttribute("aria-invalid");
    confirm.removeAttribute("aria-describedby");
    mismatch.hidden = true;
  };
  email.oninput = confirm.oninput = resetError;
  form.append(
    mismatch,
    node(
      "small",
      "Payment through Chen Studio. Your card statement may include TAROT. Keep your order number for support.",
    ),
    terms,
    pay,
  );
  d.append(form, link("Back to My Reports", "/my-reports"));
  form.onsubmit = activate(pay, async () => {
    if (
      email.value.trim().toLowerCase() !== confirm.value.trim().toLowerCase()
    ) {
      confirm.setAttribute("aria-invalid", "true");
      confirm.setAttribute("aria-describedby", "emailError");
      mismatch.hidden = false;
      confirm.focus();
      return;
    }
    edit.disabled = true;
    try {
      await api("checkout", {
        id: o.id,
        version: o.version,
        email: email.value.trim(),
        accept: true,
      });
      await openCheckout(o.id);
    } catch (error) {
      if (form.isConnected) {
        edit.disabled = false;
        if ((error as Error).message === "email") throw error;
        panel("Check this order", o.id);
        orderProblem(o.id);
      }
    }
  });
}
async function openCheckout(id: string) {
  const { redirect } = await api<{ redirect: string }>("open", { id });
  const url = new URL(redirect);
  if (
    url.origin !== "https://checkout.stripe.com" ||
    url.username ||
    url.password
  )
    throw Error("redirect");
  // Back from Stripe must resume the same order, never resubmit the creation form.
  if (!portal) history.replaceState(null, "", "/my-reports#order/" + id);
  location.assign(url.href);
}
function recovery(id = "") {
  const d = panel("Get a private link", "Report recovery"),
    f = node("form");
  d.append(
    node(
      "p",
      "Enter your order number and checkout email. A link works once within 15 minutes. Each new link gives you 30 minutes of access once opened. You can request another link during the 30 days after delivery at no extra charge.",
    ),
  );
  const ref = input(f, "Order number", "text"),
    email = input(f, "Checkout email", "email");
  ref.value = id;
  ref.placeholder = "R-…";
  ref.pattern = "[Rr]-[a-fA-F0-9]{16}";
  const b = node("button", "Email me a link", "btn primary");
  f.append(b);
  d.append(
    f,
    link("Lost your order number? Get help", "/contact", "orderLink"),
    link("Back to My Reports", "/my-reports"),
  );
  f.onsubmit = activate(b, async () => {
    await api("recover", {
      id: ref.value.toUpperCase(),
      email: email.value.trim(),
    });
    f.replaceWith(
      node(
        "p",
        "If those details match an available report, a new link will be sent. Check your spam folder too.",
      ),
    );
  });
}
async function list(offset = 0) {
  const v = version,
    d = panel("My Reports", "Orders on this browser");
  d.append(link("Find with order number and email →", "#recover", "orderLink"));
  const { rows, count } = await api<{ rows: Row[]; count: number }>("orders", {
    offset,
  });
  if (v !== version) return;
  if (rows.length)
    d.append(
      node(
        "p",
        "This list includes reports opened here by private link while their 30-minute access is active.",
      ),
    );
  if (!rows.length)
    d.append(
      node(
        "p",
        "No orders saved or active on this browser. Already paid? Use your order number and email to reopen a report without paying again.",
      ),
      link("Get help with a purchase", "/contact", "orderLink"),
      link("Preview a report →", "/six-card-report/create", "btn"),
    );
  for (const o of rows)
    d.append(
      link(
        (status[o.status] || o.status) + " · " + total(o) + " →",
        "#order/" + o.id,
        "orderLink",
      ),
      node("small", stamp(o.created) + " · " + o.id),
      ...(o.delivery === "failed"
        ? [node("p", "Email not sent. Open this order for help.", "fieldError")]
        : []),
    );
  if (offset) d.append(link("← Newer orders", "#page/" + (offset - 25)));
  if (offset + 25 < count)
    d.append(link("Older orders →", "#page/" + (offset + 25)));
}
function deliveryWarning(id: string) {
  const box = node("aside", "", "deliveryIssue rpScreen");
  box.setAttribute("role", "status");
  box.append(
    node("strong", "Your report is ready, but the email couldn’t be sent."),
    node(
      "p",
      "Save a PDF now. Keep order " + id + " so you can reopen it later.",
    ),
    link("Request another email", "#recover/" + id),
    link("Contact support", "/contact"),
    copyNumber(id),
  );
  return box;
}

function orderProblem(id: string) {
  clearTimeout(timer);
  if (!view.querySelector("h1")) panel("Check this order", id);
  msg.replaceChildren(
    node("strong", "We couldn’t confirm the latest status."),
    node(
      "p",
      "Order " +
        id +
        " · If you already paid, don’t pay again. Check this same order or contact us.",
    ),
    action("Check this order again", async () => order(id), true),
    copyNumber(id),
    link("Contact support", "/contact", "orderLink"),
  );
  msg.hidden = false;
  msg.scrollIntoView({ block: "nearest" });
}

function scheduleCheck(fn: () => Promise<void>, delay: number) {
  clearTimeout(timer);
  const v = version;
  const check = () => {
    if (v !== version) return;
    if (document.hidden) {
      timer = window.setTimeout(check, delay);
      return;
    }
    void fn().catch(warn);
  };
  timer = window.setTimeout(check, delay);
}

function showReport(o: Row) {
  const reader = render(
    o.report!,
    o.question!,
    "Order " + o.id,
    o.hand!,
    names,
    () => {
      const bar = node("div", "", "rpBar rpScreen");
      bar.append(
        link("Reports", "/my-reports"),
        link("Details", "#details/" + o.id),
      );
      return bar;
    },
    false,
    by<HTMLTemplateElement>("paper").content,
  );
  reader.querySelector(".rpEnd small")!.textContent =
    "Available through " +
    stamp(o.expires) +
    ". Save a copy somewhere private.";
  bindReader(reader);
  root.hidden = true;
  doc.replaceChildren(reader);
  const bar = doc.querySelector<HTMLElement>(".rpBar")!;
  const print = bar.querySelector("button");
  if (print) print.textContent = "Print / PDF";
  const reportHelp = node("details", "", "readerHelp rpScreen");
  reportHelp.append(
    node("summary", "Save or reopen this report"),
    node(
      "p",
      "Use Print / PDF and select Save as PDF if available. On iPhone, open the print preview, then share it to Files. Save on a private device.",
    ),
    node(
      "p",
      "Order " +
        o.id +
        " · Access lasts 30 minutes after delivery or opening a private link. Request a fresh link with your order number and checkout email during the 30-day period.",
    ),
    copyNumber(o.id),
    link("Get a private link", "#recover/" + o.id),
  );
  bar.after(reportHelp);
  const v = version;
  function delivery(row: Row, tries = 0) {
    if (v !== version) return;
    if (row.delivery === "failed") {
      bar.after(deliveryWarning(o.id));
    } else if (["queued", "retry"].includes(row.delivery || "") && tries < 18) {
      scheduleCheck(async () => {
        try {
          const fresh = await api<Row>("view", { id: o.id });
          if (v !== version) return;
          if (!fresh.report) {
            await route();
            return;
          }
          delivery(fresh, tries + 1);
        } catch {
          if (v === version) delivery(row, tries + 1);
        }
      }, 5000);
    }
  }
  delivery(o);
  doc.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function progressMessage(state: string) {
  return state === "refunding"
    ? "Your refund is being processed. No further payment is needed."
    : "Your payment is confirmed. We’ll email a private link when your report is ready. Keep your order number to check back here.";
}
let lastView = 0;
async function order(id: string, details = false, n = 0) {
  const v = version;
  const request = ++lastView;
  clearTimeout(timer);
  let o: Row;
  try {
    o = await api<Row>("view", { id });
  } catch (e) {
    if (v !== version || request !== lastView) return;
    if (["missing", "access", "expired"].includes((e as Error).message)) {
      const d = panel("Reopen this order", id);
      d.append(
        node(
          "p",
          "If you already paid, request a new link. There’s no need to pay again.",
        ),
        link("Get a new link", "#recover/" + id, "btn primary"),
        copyNumber(id),
        link("Contact support", "/contact", "orderLink"),
      );
      return;
    }
    orderProblem(id);
    return;
  }
  if (v !== version || request !== lastView) return;
  msg.hidden = true;
  const waiting = ["working", "queued", "retry", "refunding"].includes(
    o.status,
  );
  if (waiting && n < 42) scheduleCheck(() => order(id, false, n + 1), 2400);
  const existing = view.querySelector<HTMLElement>("[data-progress]");
  if (waiting && existing?.dataset.progress === id) {
    const title = status[o.status];
    const h = existing.querySelector("h1")!;
    if (h.textContent !== title) {
      h.textContent = title;
      by("liveStatus").textContent = title;
      existing.querySelector(".progressCopy")!.textContent = progressMessage(
        o.status,
      );
    }
    return;
  }
  if (o.report && !details) return showReport(o);
  if (o.input && ["preview", "cancelled", "declined"].includes(o.status))
    return review(o);
  const d = panel(status[o.status] || "Order details", o.id);
  d.append(
    node("p", total(o) + " · " + stamp(o.created)),
    node("small", o.email || ""),
  );
  if (o.status === "checkout") {
    d.append(
      node(
        "p",
        "We have not received payment confirmation. If you just paid, check the status before returning to Stripe.",
      ),
      action("Check payment status", () => order(id), true),
      action("Return to Stripe", () => openCheckout(id)),
    );
  } else if (waiting) {
    d.dataset.progress = id;
    by("liveStatus").textContent = status[o.status];
    d.append(
      node("p", progressMessage(o.status), "progressCopy"),
      action("Check status", () => order(id)),
    );
  } else if (o.status === "ready") {
    d.append(
      node("p", "Available through " + stamp(o.expires)),
      ...(!o.report
        ? [
            node(
              "p",
              "Your 30-minute access has ended. Request a free link to reopen your report. Do not pay again.",
            ),
          ]
        : []),
      o.report
        ? link("Read my report", "#order/" + id, "btn primary")
        : link("Request a new link", "#recover/" + id, "btn primary"),
    );
    if (o.delivery === "failed")
      d.append(
        node(
          "p",
          "Delivery email could not be sent. Save your PDF now or contact support.",
        ),
      );
    if (o.report)
      d.append(
        action("Delete report", async () => {
          if (
            !window.confirm(
              "Permanently delete this report and its access links? This cannot be undone.",
            )
          )
            return;
          await api("delete", { id });
          location.replace("/my-reports");
        }),
      );
  } else if (o.status === "review")
    d.append(
      node(
        "p",
        "We could not confirm the refund. Contact support with your order number. Do not pay again.",
      ),
    );
  else if (o.status === "refunded")
    d.append(
      node("p", "A full refund has been issued. Report access has ended."),
    );
  d.append(
    copyNumber(id),
    link("Back to My Reports", "/my-reports", "orderLink"),
    link("Contact support", "/contact"),
  );
}
async function route() {
  const v = ++version;
  by("liveStatus").textContent = "";
  clearTimeout(timer);
  msg.hidden = true;
  root.hidden = false;
  doc.replaceChildren();
  view.replaceChildren();
  window.scrollTo(0, 0);
  const hash = location.hash.slice(1);
  if (!portal) return;
  const [key, id] = hash.split("/");
  if (key === "claim") {
    history.replaceState(null, "", "/my-reports");
    const d = panel("Your private report");
    d.append(
      action(
        "Open my report",
        async () => {
          const r = await api<{ id: string }>("claim", { key: id });
          if (v === version) location.replace("#order/" + r.id);
        },
        true,
      ),
      link("Request another link", "#recover"),
    );
    return;
  }
  view.append(link("Find with order number and email →", "#recover"));
  if (key === "recover") return recovery(/^R-[0-9A-F]{16}$/.test(id) ? id : "");
  if ((key === "order" || key === "details") && /^R-[0-9A-F]{16}$/.test(id))
    return order(id, key === "details");
  return list(key === "page" && /^\d{1,6}$/.test(id) ? Number(id) : 0);
}
async function start() {
  const raw = location.hash.slice(1);
  const match = /^draw=([^&]+)(?:&keep=([13]))?$/.exec(raw);
  const r = match ? decode(match[1], ids) : null;
  const keep = match?.[2];
  if (r?.spread === "six") hand = r.cards;
  else if (raw.startsWith("draw=")) {
    panel("This spread link is incomplete").append(
      link("Draw six cards free", "/six-card-tarot", "btn primary"),
    );
    return;
  } else hand = shuffle([...ids], true).slice(0, 6);
  history.replaceState(
    null,
    "",
    location.pathname + "#draw=" + encode({ spread: "six", cards: hand }) +
      (keep ? "&keep=" + keep : ""),
  );
  by("drawSource").textContent = keep === "1"
    ? names.get(hand[0].id) + (hand[0].reversed ? " (reversed)" : " (upright)") +
      " stays first. We’ve added five cards to complete your spread."
    : keep === "3"
      ? "Your three cards keep their orientation in positions 1, 5 and 6. Three new cards fill the middle."
      : r ? "Your six cards keep their original order and orientation."
          : "A free six-card preview. Refreshing keeps these cards.";
  const info = hand.map((c) =>
    deck.find(
      ([k]) => k === c.id + ":" + (c.reversed ? "reversed" : "upright"),
    )!,
  );
  hand.forEach((c, i) => {
    const li = node("li"),
      img = new Image(106, 188);
    img.alt = "";
    if (keep && (i === 0 || (keep === "3" && i >= 4))) li.className = "keptCard";
    img.src = "/cards/" + c.id + ".webp";
    if (c.reversed) img.className = "rpReverse";
    li.append(
      img,
      node("b", spreads.six.slots[i]),
      info[i][1],
      node("small", c.reversed ? "Reversed" : "Upright"),
    );
    by("chosen").append(li);
    by("cardList").append(node("li", spreads.six.slots[i] + " · " + info[i][1] +
      (c.reversed ? " (reversed)" : " (upright)")));
  });
  by("firstTitle").textContent = info[0][1];
  by("firstText").textContent = info[0][2];
  by("lastTitle").textContent = info[5][1];
  by("lastText").textContent = info[5][2];
  by("prompt").textContent = info[5][3];
  const available = by("availability");
  const res = await fetch("/api/stripe/status", {
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  if (res?.sales !== true) {
    available.textContent = res
      ? "Orders are temporarily unavailable. Your preview and samples are free."
      : "Could not check availability. Your preview is free.";
    available.append(action("Check availability again", async () => location.reload()),
      link("Read a free sample ↗", "/six-card-report#samples"));
    return;
  }
  const form = by<HTMLFormElement>("reportQuestion");
  const email = by<HTMLInputElement>("deliveryEmail");
  const confirm = by<HTMLInputElement>("confirmEmail");
  const context = form.querySelector<HTMLTextAreaElement>('[name="context"]')!;
  const error = by("deliveryError");
  const submit = by<HTMLButtonElement>("payNow");
  const label = submit.textContent;
  let leaving = false;
  let requestId = crypto.randomUUID();
  form.oninput = (event) => {
    const field = event.target as HTMLInputElement;
    if (field.name) requestId = crypto.randomUUID();
    if (field === email || field === confirm) {
      confirm.removeAttribute("aria-invalid");
      confirm.removeAttribute("aria-describedby");
      error.hidden = true;
    }
    context.setCustomValidity("");
    msg.hidden = true;
  };
  form.onsubmit = activate(submit, async () => {
    if (leaving) return;
    if (context.value.trim().split(/\s+/).length < 4) {
      context.setCustomValidity(errors.clarify);
      context.reportValidity();
      return;
    }
    const address = email.value.trim();
    if (address.toLowerCase() !== confirm.value.trim().toLowerCase()) {
      confirm.setAttribute("aria-invalid", "true");
      confirm.setAttribute("aria-describedby", "deliveryError");
      error.hidden = false;
      confirm.focus();
      return;
    }
    // Only the reading fields have names. Email is sent separately at checkout.
    const values = Object.fromEntries(new FormData(form));
    const input = { ...values, focus: Number(values.focus), hand };
    const controls = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input,textarea,select"));
    controls.forEach(el => el.disabled = true);
    leaving = true;
    submit.textContent = "Preparing secure checkout…";
    let orderId = "";
    try {
      const o = await api<Row>("preview", { input, consent: true, requestId });
      if (o.amount !== product.amount || o.currency !== product.currency ||
          !/^R-[0-9A-F]{16}$/.test(o.id) || !o.version || o.version !== requestId ||
          o.status !== "preview") throw Error("conflict");
      orderId = o.id;
      await api("checkout", { id: o.id, version: o.version, email: address, accept: true });
      await openCheckout(o.id);
    } catch (err) {
      const code = (err as Error).message;
      if (orderId && !["email", "closed", "limit"].includes(code)) {
        // Checkout might already exist. Resume by ID rather than starting over.
        location.replace("/my-reports#order/" + orderId);
        return;
      }
      leaving = false;
      controls.forEach(el => el.disabled = false);
      submit.textContent = label;
      throw err;
    }
  });
  available.hidden = true;
  form.hidden = false;
}
if (portal) {
  window.addEventListener("hashchange", () => void route().catch(warn));
  void route().catch(warn);
} else void start().catch(warn);
window.addEventListener("pagehide", () => {
  if (portal) {
    clearTimeout(timer);
    doc.replaceChildren();
    view.replaceChildren();
  }
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted && (portal || location.pathname === "/my-reports")) location.reload();
});
