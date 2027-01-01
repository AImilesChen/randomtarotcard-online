import { signedIn } from "./account";
import { decode, encode, shuffle, spreads, type Spread, type Picked } from "../lib/model";
import { api, bindCheckout, deliveryField, errors, openCheckout, goToOrder, readingTheme, type CheckoutResult } from "./report-checkout";
import { render } from "./report-reader";
import { bindReader, trackChapter } from "./reader-controls";

type Draft = {
  spread?: Spread;
  theme?: string;
  question: string;
  context: string;
  focus: number;
  hand: Picked[];
  choices: string;
  deadline: string;
};
type Progress = {done:number;revision:number;stale?:boolean};
type Row = {
  planProgress?:Progress;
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
  timer = 0;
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

function themeField(form: HTMLFormElement, spread: Spread, value?: string) {
  const theme = form.elements.namedItem("theme") as HTMLSelectElement;
  if (spread === "money3") theme.add(new Option("Money habits · reflection only", "money"));
  theme.value = value ?? readingTheme(spread);
  return theme;
}
function editAnswers(o: Row) {
  const d = panel("Edit your answers", "Same reading · No charge");
  const form = by<HTMLFormElement>("reportQuestion").cloneNode(
    true,
  ) as HTMLFormElement;
  form.id = "editAnswers";
  form.querySelector("#orderNotice")!.remove();
  form.querySelector("button")!.removeAttribute("aria-describedby");
  themeField(form, o.input!.spread ?? "six", o.input!.theme);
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
  submit.value = "save-changes";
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
        input: { ...values, focus: Number(values.focus), spread: o.input!.spread ?? "six", hand: o.input!.hand },
        requestId,
        orderAction: submit.value,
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
    node("p", o.input!.question || "Based on your cards and theme"),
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
    node("p", "Theme · " + (answers.theme ?? "general")),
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
    email = input(form, "Email address", "email");
  deliveryField(email);
  const terms = by("orderNotice").cloneNode(true) as HTMLElement;
  terms.id = "resumeNotice";
  const pay = node(
    "button",
    "Continue to Stripe · " + total(o).replace(" ", "\u00a0"),
    "btn primary",
  );
  pay.value = "request-report";
  pay.setAttribute("aria-describedby", terms.id);
  form.append(
    node(
      "small",
      "Payment through Chen Studio. Your card statement may include TAROT. Keep your order number for support.",
    ),
    terms,
    pay,
  );
  d.append(form, link("Back to My Reports", "/my-reports"));
  form.onsubmit = activate(pay, async () => {
    edit.disabled = true;
    try {
      const result = await api<CheckoutResult>("checkout", {
        id: o.id,
        version: o.version,
        email: email.value.trim(),
        orderAction: pay.value,
      });
      if (result.existing) return goToOrder(result.existing);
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
function withdrawal(id = "") {
  const d = panel("Withdraw from contract", "Personal report");
  const f=node("form");
  f.method="post";
  const ref=input(f,"Order number","text");
  ref.value=id;
  ref.placeholder="R-…";
  ref.pattern="[Rr]-[a-fA-F0-9]{16}";
  const email=input(f,"Checkout email","email");
  const submit=node("button","Confirm withdrawal","btn primary");
  submit.type="submit";
  f.append(node("p","I withdraw from the purchase of my personal tarot report for this order."),submit);
  d.append(node("p","Use the email you paid with. We’ll acknowledge a matching order by email and review any refund separately. You don’t need to give a reason."),
    f,link("Refund Policy","/refund-policy","orderLink"),
    link("Lost your order number? Email support","/contact#paid-help","orderLink"),
    link("Back to My Reports","/my-reports"));
  f.onsubmit=activate(submit,async()=>{
    const v=version;
    try {
      await api("withdraw",{id:ref.value.toUpperCase(),email:email.value.trim(),confirm:true});
      if(v!==version)return;
      const receipt=node("p","If the order and email match a paid purchase, we’ll email you a receipt for your notice. If it doesn’t arrive, check spam or email contact@randomtarotcard.online directly. Do not pay again.");
      receipt.tabIndex=-1;receipt.setAttribute("role","status");
      f.replaceWith(receipt);
      receipt.focus();
    } catch {
      if(v!==version)return;
      msg.hidden=false;
      msg.textContent="We couldn’t confirm submission. Email contact@randomtarotcard.online with your withdrawal notice and order number.";
      msg.scrollIntoView({block:"nearest"});
    }
  });
}
function recovery(id = "") {
  const d = panel("Email me a report link", "Report recovery"),
    f = node("form");
  d.append(
    node(
      "p",
      "Enter your order number and checkout email. A link works once within 15 minutes. Each new link gives you 30 minutes of access once opened. You can request another link during the 30 days after generation at no extra charge.",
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
    link("Lost your order number? Get help", "/contact#paid-help", "orderLink"),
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
  const profile = node("button", "Sign in to find your reports", "btn");
  profile.type = "button";
  profile.setAttribute("data-account", "");
  const recoveryLinks = node("div", "", "reportAccess");
  recoveryLinks.append(profile, link("Find with order number and email →", "#recover", "orderLink"));
  d.append(recoveryLinks);
  const { rows, count } = await api<{ rows: Row[]; count: number }>("orders", {
    offset,
  });
  if (v !== version) return;
  if (rows.length)
    d.append(
      node(
        "p",
        "This list includes reports opened here from your email while their 30-minute access is active.",
      ),
    );
  if (!rows.length)
    d.append(
      node(
        "p",
        "No orders saved or active on this browser. Already paid? Use your order number and email to reopen a report without paying again.",
      ),
      link("Get help with a purchase", "/contact#paid-help", "orderLink"),
      link("Start a six-card report →", "/six-card-report/create", "btn"),
    );
  for (const o of rows) {
    const row = link("", "#order/" + o.id, "reportRow");
    const label = o.status === "ready" ? "Read report" : status[o.status] || o.status;
    row.append(
      node("strong", label + " →"),
      node("span", total(o)),
      node("small", stamp(o.created) + " · " + o.id),
    );
    d.append(row);
    if (o.delivery === "failed")
      d.append(node("p", "Email not sent. Open this order for help.", "fieldError"));
  }
  if (offset) d.append(link("← Newer orders", "#page/" + (offset - 25)));
  if (offset + 25 < count)
    d.append(link("Older orders →", "#page/" + (offset + 25)));
  if (rows.length) d.append(recoveryLinks);
  d.append(link("Refunds & cancellations","/refund-policy","orderLink"),link("Withdraw from contract","#withdraw","orderLink"));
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
    link("Contact support", "/contact#paid-help"),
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
    link("Contact support", "/contact#paid-help", "orderLink"),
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

type ResponseState = {vote?:string;reason?:string};
function reportFeedback(reader:HTMLElement, id:string) {
  const box = node("section", "", "rpFeedback rpScreen");
  const prompt = node("h3", "Was this report helpful?");
  const votes = node("div");
  const reasons = node("div");
  const note = node("small");
  note.setAttribute("role","status");
  reasons.hidden = true;
  const buttons:HTMLButtonElement[] = [];
  let touched = false;
  function display(data:ResponseState) {
    const negative = data.vote === "no";
    reasons.hidden = !negative;
    for (const b of buttons) b.setAttribute("aria-pressed", String(
      b.value === data.vote || (negative && b.value === data.reason)));
    note.textContent = data.vote ? "Thanks. You can change your answer." : "";
  }
  function choice(parent:HTMLElement, value:string, label:string) {
    const b = node("button",label);
    b.value = value;
    b.type = "button";
    b.setAttribute("aria-pressed","false");
    buttons.push(b);
    parent.append(b);
    b.onclick = async () => {
      touched = true;
      buttons.forEach(el => el.disabled = true);
      const answer = parent === votes ? {vote:value} : {vote:"no",reason:value};
      try {
        display(await api<ResponseState>("feedback",{id,...answer}));
      } catch {
        note.textContent = "Couldn’t save your answer. Please try again.";
      } finally { buttons.forEach(el => el.disabled = false); }
    };
  }
  choice(votes,"yes","Yes");
  choice(votes,"no","No");
  reasons.append(node("p","What could be better? (optional)"));
  choice(reasons,"generic","Too general");
  choice(reasons,"question","Missed my question");
  choice(reasons,"free","Too close to the free reading");
  choice(reasons,"action","Unclear next steps");
  const more=node("button","Tell us more");
  more.type="button";more.dataset.feedback="report";
  reasons.append(more);
  box.append(prompt,votes,reasons,note);
  reader.querySelector(".rpEnd")!.before(box);
  void api<ResponseState>("opened",{id}).then(data => {
    if (!touched && data) display(data);
  }).catch(() => { /* Reading remains available offline. */ });
}
function bindPlan(reader:HTMLElement,o:Row) {
  const list=reader.querySelector<HTMLOListElement>('.rpWeek')!;
  const rows=Array.from(list.querySelectorAll('li'));
  const total=rows.length;
  if(![3,7].includes(total))return;
  let state=o.planProgress ?? {done:0,revision:0};
  const panel=node('div','','planMeter rpScreen');
  const label=node('strong');
  const bar=node('progress');
  bar.max=total;
  bar.setAttribute('aria-label','Plan progress');
  const note=node('small');
  note.setAttribute('role','status');
  panel.append(label,bar,note);
  list.before(panel);
  const boxes=rows.map((li,step)=>{
    const input=node('input');
    input.type='checkbox';
    input.id='step-'+step;
    const text=node('label');
    text.htmlFor=input.id;
    text.append(...li.childNodes);
    li.append(input,text);
    li.classList.add('planStep');
    input.onchange=async()=>{
      boxes.forEach(b=>b.disabled=true);
      note.textContent='Saving…';
      try{
        state=await api<Progress>('plan',{id:o.id,step,completed:input.checked,revision:state.revision});
        note.textContent=state.stale?'Updated elsewhere. Check the latest steps and try again.':'Progress saved';
      }catch{
        note.textContent='Couldn’t confirm the change. Reopen the report to check your progress.';
      }finally{
        boxes.forEach(b=>b.disabled=false);
        paint();
      }
    };
    return input;
  });
  function paint(){
    boxes.forEach((b,i)=>b.checked=Boolean(state.done & (1<<i)));
    const n=boxes.filter(b=>b.checked).length;
    label.textContent=n+' of '+total+' completed · '+Math.round(n*100/total)+'%';
    bar.value=n;
  }
  paint();
  note.textContent='Choose any step. Progress saves with this report.';
}
function highlightReport() {
  const reader = doc.querySelector<HTMLElement>('[data-reader="private"]');
  if (reader) trackChapter(reader);
}
if (portal) {
  window.addEventListener("scroll", highlightReport, {passive:true});
  window.addEventListener("resize", highlightReport);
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
        link("Reports", signedIn()?"/my-account":"/my-reports"),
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
  bindPlan(reader,o);
  trackChapter(reader);
  reportFeedback(reader, o.id);
  const bar = doc.querySelector<HTMLElement>(".rpBar")!;
  const print = bar.querySelector("button");
  if (print) print.textContent = "Print / PDF";
  if (location.hash === "#pdf/"+o.id) {
    history.replaceState(null,"","#order/"+o.id);
    void Promise.all([document.fonts.ready,...Array.from(reader.querySelectorAll('img'),async img=>{
      img.loading='eager';
      try{await img.decode();}catch{ /* Keep the text printable if artwork is unavailable. */ }
    })]).then(()=>{if(reader.isConnected && location.hash==="#order/"+o.id) print?.click();});
  }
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
        (signedIn() ? " · Available for 30 days after generation. You can print or save a copy." : " · Access lasts 30 minutes after delivery or opening the link in your email. Request a fresh link with your order number and checkout email during the 30-day period."),
    ),
    copyNumber(o.id),
    link("Email me a report link", "#recover/" + o.id),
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
  if(location.hash==='#plan/'+o.id) {
    reader.querySelector<HTMLButtonElement>('[data-jump="8"]')?.click();
    return;
  }
  doc.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function progressMessage(state: string) {
  return state === "refunding"
    ? "Your refund is being processed. No further payment is needed."
    : "Your payment is confirmed. Open your report here when it’s ready. We’ll also email you a link. Keep your order number to check back here.";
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
        link("Contact support", "/contact#paid-help", "orderLink"),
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
      node("p", "A full refund has been issued to your original payment method. Your bank may take 5–10 business days to show it, or the original charge may disappear. Report access has ended."),
    );
  d.append(
    copyNumber(id),
    link("Refunds & cancellations","/refund-policy","orderLink"),
    ...(["ready","working","queued","retry"].includes(o.status) ? [link("Withdraw from contract","#withdraw/"+id,"orderLink")] : []),
    link("Back to My Reports", "/my-reports", "orderLink"),
    link("Contact support", "/contact#paid-help"),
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
  if (key === "order" || key === "details") view.append(link("Find with order number and email →", "#recover"));
  if (key === "withdraw") return withdrawal(/^R-[0-9A-F]{16}$/.test(id) ? id : "");
  if (key === "recover") return recovery(/^R-[0-9A-F]{16}$/.test(id) ? id : "");
  if ((key === "order" || key === "details" || key === "pdf" || key === "plan") && /^R-[0-9A-F]{16}$/.test(id))
    return order(id, key === "details");
  if(signedIn())return location.replace("/my-account");
  return list(key === "page" && /^\d{1,6}$/.test(id) ? Number(id) : 0);
}
async function start() {
  const raw = location.hash.slice(1);
  const match = /^draw=([^&]+)(?:&keep=([13]))?$/.exec(raw);
  const r = match ? decode(match[1], ids) : null;
  const keep = match?.[2];
  if ((!r && raw) || (keep && r?.spread !== "six")) {
    by("reportGuide").hidden = true;
    panel("This spread link is incomplete").append(
      link("Start a free reading", "/free-tarot-reading", "btn primary"),
    );
    return;
  }
  // Old purchase URLs inserted three cards in the middle, or five at the end.
  const spread: Spread = keep === "1" ? "one" : keep === "3" ? "three" : r?.spread ?? "six";
  hand = !r ? shuffle([...ids], true).slice(0, 6) : keep === "1" ? [r.cards[0]]
    : keep === "3" ? [r.cards[0], ...r.cards.slice(4)] : r.cards;
  history.replaceState(null, "", location.pathname + "#draw=" + encode({ spread, cards: hand }));
  const size = hand.length;
  const title = ["","one-card","","three-card","","","six-card"][size];
  by("chosen").dataset.size = String(size);
  by("reportTitle").textContent = "Your " + title.replace("-", "‑") + " report";
  by("reportKind").textContent = ({ one:"Personal tarot", three:"Past · Present · Future", six:"Personal decision" } as Record<string,string>)[spread] ?? spreads[spread].label;
  if (!r) {
    by("drawSource").hidden = false;
    by("drawSource").textContent = "A fresh six-card spread for your report.";
  }
  by("reportScope").textContent = ({
    one: "Look closely at your card’s imagery and orientation. Explore where the message might help and where it might mislead.",
    yes: "Consider what a yes might involve and what saying no could protect. Explore the reason behind the answer without treating it as a prediction.",
    daily: "Connect today’s card to a moment you can notice, a small change to try and an evening reflection.",
    three: "Follow the connection between past and present. Explore a possible future and what you could change today.",
    love3: "Look at how a need can shape a relationship pattern. Find a next step within your control.",
    career3: "Connect your strength to a challenge at work. Design a manageable experiment to test a different approach.",
    next3: "Compare two ways to act, find words to start and try a seven-day plan with your cards.",
    money3: "Explore a habit, the trade-off behind it and a small change. For reflection only, without financial advice.",
    six: "Compare what you want with what gives you pause. Weigh support and obstacles before choosing a direction."
  })[spread];
  const slots = spreads[spread].slots;
  const info = hand.map((c) =>
    deck.find(
      ([k]) => k === c.id + ":" + (c.reversed ? "reversed" : "upright"),
    )!,
  );
  hand.forEach((c, i) => {
    const li = node("li"),
      img = new Image(106, 188);
    img.alt = "";
    img.src = "/cards/" + c.id + ".webp";
    if (c.reversed) img.className = "rpReverse";
    li.append(
      img,
      node("b", slots[i]),
      info[i][1],
      node("small", c.reversed ? "Reversed" : "Upright"),
    );
    by("chosen").append(li);
    if (size === 6) {
      by("cardKey").hidden = false;
      by("cardKey").querySelector("ol")!.append(node("li", slots[i]+" · "+info[i][1]+(c.reversed ? " (reversed)" : " (upright)")));
    }
  });
  by("firstTitle").textContent = info[0][1] + (hand[0].reversed ? " · Reversed" : " · Upright");
  by("firstText").textContent = info[0][2];
  by("prompt").textContent = info[size - 1][3];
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
  form.after(msg);
  const topic = spread === 'six' ? 'personal' : spread;
  by<HTMLAnchorElement>("fullSample").href = "/six-card-report#" + topic + "/read";
  const question = form.elements.namedItem("question") as HTMLTextAreaElement;
  bindCheckout(form, spread, hand, msg, () => question.value);
  available.hidden = true;
  form.hidden = false;
}
if (portal) {
  window.addEventListener("rtc-account-change", () => { if (!location.hash || location.hash.startsWith("#page/")) void route().catch(warn); });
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
