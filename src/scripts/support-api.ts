export type Access = {
  member: boolean;
  admin: boolean;
  stamp: string;
  intake: boolean;
};
export type Message = {
  kind: "follow" | "reply" | "note";
  body: string;
  created: number;
  seq: number;
  mail: string;
};
export type Ticket = {
  id: string;
  ref: string;
  created: number;
  updated: number;
  unread: number;
  area: string;
  category: string;
  stage: string;
  message: string;
  previous?: string;
  messages: Message[];
  priority: string;
  contact: string;
  email?: string;
  channel: string;
};
export type List = { rows: Ticket[]; page: number; count: number };
export type Data = Record<string, unknown>;
export async function call<T>(path: string, body: Data = {}): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    headers: { "Content-Type": "application/json", "X-RTC-Feedback": "1" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "unavailable");
  return data;
}
export const access = () => call<Access>("feedback/access");
export const errorText = (e: unknown) => {
  const messages: Record<string, string> = {
    limit: "Too many messages. Please try again later.",
    email: "Check the email address.",
    sensitive: "Leave out links to readings, codes and payment details.",
    session: "Your sign-in changed. Close and reopen to continue.",
    closed: "This conversation is closed. Try Contact for help.",
    invalid: "Check your message and try again.",
    missing: "This conversation is no longer available.",
  };
  return (
    messages[(e as Error).message] ||
    "Couldn’t connect. Try again or use Contact."
  );
};
export function tag<K extends keyof HTMLElementTagNameMap>(
  k: K,
  cls = "",
  value = "",
) {
  const e = document.createElement(k);
  e.className = cls;
  e.textContent = value;
  return e;
}
export function action(label: string, fn: () => void, cls = "fbLink") {
  const b = tag("button", cls, label);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export const labelOf = (map: Record<string, string>, key: string) =>
  Object.hasOwn(map, key) ? map[key] : key;
export function options(
  el: HTMLSelectElement,
  map: Record<string, string>,
  value = "",
) {
  for (const [key, label] of Object.entries(map))
    el.add(new Option(label, key));
  el.value = value;
}
export const stamp = (v: number, lang = "en-US") =>
  new Date(v).toLocaleString(lang, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
