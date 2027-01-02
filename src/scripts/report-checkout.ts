import type { Spread, Picked } from "../lib/model";
import { fillDeliveryEmail } from "./account";
import product from "../../content/reports/product.json";

let session: Promise<unknown> | undefined;
window.addEventListener("rtc-account-change", () => { session = undefined; });
export const errors: Record<string, string> = {
  mail_unavailable:
    "Email recovery is unavailable right now. Please contact support with your order number.",
  unavailable: "Checkout is temporarily unavailable. Please try again.",
  urgent: "Please leave out sensitive details or remove the question to continue.",
  closed: "New orders are paused. No new payment was started.",
  invalid: "Check your details and try again.",
  email: "Check your email address.",
  scope:
    "Please choose a personal reflection question without medical, legal or financial advice.",
  revise: "Use plain English without names, links or sensitive information.",
  clarify: "Use English words or leave the optional fields empty.",
  limit: "Please wait before trying again.",
  missing:
    "We could not find that order in this browser. Use the recovery link below.",
  expired:
    "This draft or link has expired. Please request a fresh link or preview.",
  conflict: "The order changed. Open My Reports to see its current status.",
  access: "Allow essential cookies for this site, then refresh.",
};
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
export async function api<T>(path: string, body?: unknown) {
  session ??= post("session").catch((e) => {
    session = undefined;
    throw e;
  });
  await session;
  return post<T>(path, body);
}
export function deliveryField(email: HTMLInputElement) {
  fillDeliveryEmail(email);
  email.pattern = String.raw`[\w+.\-]+@[\w.\-]+\.[a-zA-Z]{2,}`;
  email.title = "Enter a complete email address, including the domain.";
}
// New purchases have one optional field. Preserve the existing order format
// and the independent question and context fields for previously saved drafts.
function readingDetails(raw: string) {
  const text = raw.trim();
  const split = text.search(/\?\s+\S/);
  if (split >= 0 && split < 180 && /[a-z]{2}/i.test(text.slice(0, split)) &&
      /[a-z]{2}/i.test(text.slice(split + 1))) {
    return { question: text.slice(0, split + 1), context: text.slice(split + 1).trim() };
  }
  return text.length <= 180 ? { question: text, context: "" } : { question: "", context: text };
}
export function readingTheme(spread: Spread) {
  return spread === "love3" ? "love" : spread === "career3" ? "career" :
    spread === "money3" ? "money" : "general";
}
export async function openCheckout(id: string, beforeRedirect?: () => boolean) {
  const { redirect } = await api<{ redirect: string }>("open", { id });
  const url = new URL(redirect);
  if (
    url.origin !== "https://checkout.stripe.com" ||
    url.username ||
    url.password
  )
    throw Error("redirect");
  // Back from Stripe must resume the same order, never resubmit the creation form.
  if (beforeRedirect && !beforeRedirect()) return;
  location.assign(url.href);
}

type Existing = {id:string;status:string};
export type CheckoutResult = {existing?:Existing};
export function savedOrder(ref:string) {
  return post<CheckoutResult>("saved-order", {ref});
}
export function goToOrder(order:Existing) {
  if (!/^R-[0-9A-F]{16}$/.test(order.id)) throw Error("conflict");
  location.assign("/my-reports#order/" + order.id);
}
type DraftSummary = {id:string; amount:number; currency:string; version:string; status:string};

export function bindCheckout(
  form: HTMLFormElement, spread: Spread, hand: Picked[], msg: HTMLElement,
  getQuestion: () => string, inline = false, entry = "store", onStart?: () => void, area?:string
) {
  const email = form.querySelector<HTMLInputElement>('input[type=email]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  deliveryField(email);
  const label = submit.textContent;
  let leaving = false;
  let requestId = crypto.randomUUID();
  let lastText = getQuestion();
  const controls = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement>('input,textarea,button'));
  const current = () => form.isConnected && !form.closest('[hidden]');
  form.oninput = () => { msg.hidden = true; };
  form.onsubmit = async event => {
    event.preventDefault();
    event.stopPropagation();
    if (leaving || !current() || !form.reportValidity()) return;
    const text = getQuestion();
    if (text !== lastText) requestId = crypto.randomUUID();
    lastText = text;
    const address = email.value.trim();
    const input = { ...readingDetails(text), ...(spread === "career3" && area ? {careerTopic:area} : spread === "money3" && area ? {moneyTopic:area} : {}), theme: readingTheme(spread), focus: hand.length === 6 ? 0 : 2, spread, hand };
    const orderAction = submit.value;
    leaving = true;
    controls.forEach(el => el.disabled = true);
    msg.hidden = true;
    submit.textContent = "Preparing secure checkout…";
    let orderId = "";
    try {
      // Do not start a session or transmit a draft while the visitor is reading.
      if (inline) {
        const res = await fetch("/api/stripe/status", {
          cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer",
          signal:AbortSignal.timeout(12000)
        });
        if (!res.ok) throw Error("unavailable");
        if ((await res.json()).sales !== true) throw Error("closed");
        if (!current()) return;
      }
      onStart?.();
      const o = await api<DraftSummary & CheckoutResult>("preview", {input, orderAction, requestId, resume:true});
      if (!current()) return;
      if (o.existing) return goToOrder(o.existing);
      if (o.amount !== product.amount || o.currency !== product.currency ||
          !/^R-[0-9A-F]{16}$/.test(o.id) || o.version !== requestId ||
          o.status !== "preview") throw Error("conflict");
      if (!current()) return;
      orderId = o.id;
      const result = await api<CheckoutResult>("checkout", {
        id: o.id, version:o.version, email:address, orderAction, entry, ref:form.dataset.savedRef
      });
      if (!current()) return;
      if (result.existing) return goToOrder(result.existing);
      await openCheckout(o.id, () => {
        if (!current()) return false;
        // Keep order identifiers off public pages that may have analytics loaded.
        history.replaceState(null, "", inline ? "/my-reports" : "/my-reports#order/" + o.id);
        return true;
      });
    } catch (err) {
      if (!current()) return;
      const code = (err as Error).message;
      if (orderId && !["email", "closed", "limit"].includes(code)) {
        location.replace("/my-reports#order/" + orderId);
        return;
      }
      leaving = false;
      controls.forEach(el => el.disabled = false);
      submit.textContent = label;
      msg.textContent = errors[code] ?? "Couldn’t start checkout. Please try again.";
      msg.hidden = false;
      msg.scrollIntoView({block:"nearest"});
    }
  };
}
