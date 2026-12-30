import {
  action,
  tag,
  call,
  access,
  errorText,
  stamp,
  labelOf,
  type List,
  type Ticket,
  type Data,
} from "./support-api";
import { areas, stages, categories } from "../lib/feedback.mjs";
import "../styles/feedback.css";
export async function myFeedback(root: HTMLElement) {
  const auth = await access();
  if (!auth.member) throw Error("access");
  const load = <T>(path: string, data: Data = {}) =>
    call<T>("feedback/" + path, { stamp: auth.stamp, ...data });
  let page = 1;
  const newButton = (t?: Ticket) => {
    const b = tag(
      "button",
      "btn primary",
      t ? "Start a related conversation" : "Share feedback",
    );
    b.type = "button";
    b.dataset.feedback = t?.category || "";
    b.dataset.area = t?.area || "other";
    if (t) b.dataset.previous = t.id;
    return b;
  };
  async function show(fetcher: () => Promise<void>) {
    root.replaceChildren(tag("p", "", "Loading…"));
    try {
      await fetcher();
    } catch (e) {
      root.replaceChildren(
        tag("p", "", errorText(e)),
        action("Try again", () => show(fetcher)),
      );
    }
  }
  async function list() {
    const data = await load<List>("mine", { page });
    page = data.page;
    const intro = tag("div", "fbIntro");
    intro.append(
      tag("p", "", "Your conversations with Random Tarot Card"),
      newButton(),
    );
    root.replaceChildren(intro);
    if (!data.count)
      root.append(
        tag(
          "p",
          "mhPanel",
          "No feedback yet. Messages you send while signed in will appear here.",
        ),
      );
    for (const t of data.rows) {
      const b = action("", () => show(() => thread(t.id)), "fbTicket mhPanel");
      const title = tag(
        "strong",
        "",
        labelOf(areas, t.area) + " · " + labelOf(categories, t.category),
      );
      b.append(
        title,
        tag(
          "small",
          "fbStage",
          t.unread ? "New reply" : labelOf(stages, t.stage),
        ),
        tag("span", "", t.message),
        tag("small", "", "#" + t.ref + "  ·  " + stamp(t.updated)),
      );
      root.append(b);
    }
    const nav = tag("div", "fbIntro");
    if (page > 1)
      nav.append(
        action("← Previous", () => {
          page--;
          void show(list);
        }),
      );
    if (page * 20 < data.count)
      nav.append(
        action("Next →", () => {
          page++;
          void show(list);
        }),
      );
    root.append(nav);
  }
  async function thread(id: string, data?: Ticket) {
    const t = data ?? (await load<Ticket>("thread", { id }));
    const panel = tag("div", "mhPanel fbThread"),
      intro = tag("div", "fbIntro");
    intro.append(
      action("← All feedback", () => show(list)),
      tag("small", "fbStage", labelOf(stages, t.stage)),
    );
    panel.append(
      intro,
      tag(
        "h3",
        "",
        labelOf(areas, t.area) + " · " + labelOf(categories, t.category),
      ),
      tag("small", "", "#" + t.ref),
    );
    for (const m of [
      { kind: "follow", created: t.created, body: t.message },
      ...t.messages,
    ]) {
      const a = tag("article", m.kind === "reply" ? "fbReply" : "");
      a.append(
        tag("strong", "", m.kind === "reply" ? "Random Tarot Card" : "You"),
        tag("small", "", stamp(m.created)),
        tag("p", "", m.body),
      );
      panel.append(a);
    }
    root.replaceChildren(panel);
    if (t.stage === "archived") {
      panel.append(newButton(t));
      return;
    }
    const form = tag("form"),
      input = tag("textarea"),
      label = tag("label", "", "Add a message"),
      submit = tag("button", "btn primary", "Send message"),
      msg = tag("p");
    input.required = true;
    input.rows = 3;
    input.maxLength = 1500;
    input.placeholder = "Leave out private readings and payment details.";
    label.append(input);
    msg.setAttribute("role", "alert");
    form.append(label, msg, submit);
    panel.append(form);
    let request = crypto.randomUUID();
    input.oninput = () => {
      request = crypto.randomUUID();
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!input.value.trim() || submit.disabled) return;
      input.disabled = submit.disabled = true;
      submit.textContent = "Sending…";
      try {
        await thread(
          id,
          await load<Ticket>("follow", { id, body: input.value, request }),
        );
        root.querySelector("textarea")?.focus();
      } catch (e) {
        msg.textContent = errorText(e);
        submit.disabled = input.disabled = false;
        submit.textContent = "Send message";
      }
    };
  }
  await show(list);
}
