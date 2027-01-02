import moneyTopics from '../../content/money-topics.json' with { type: 'json' };
import careerTopics from '../../content/career-topics.json' with { type: 'json' };
import type { Picked, Spread } from "../lib/model";
import type { ReportContent } from "../lib/reports";
import { spreads } from "../lib/model";
type Report = ReportContent & {
  focus?: number;
  spread?: Spread;
  theme?: string;
  moneyTopic?: keyof typeof moneyTopics;
  careerTopic?: keyof typeof careerTopics;
  mode: "messages" | "experiments";
};
const one = (el: ParentNode, q: string) => el.querySelector<HTMLElement>(q)!;
const all = (el: ParentNode, q: string) =>
  Array.from(el.querySelectorAll<HTMLElement>(q));
function lengthLabel({
  mode,
  focus,
  status,
  ...body
}: Report & { status?: string }) {
  const count =
    Object.values(body)
      .flat(3)
      .join(" ")
      .match(/[a-z0-9]+(?:['’‐‑–-][a-z0-9]+)*/gi)?.length ?? 0;
  return count.toLocaleString("en-US") + " words";
}
function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  txt: string,
  cls = "",
) {
  const el = document.createElement(tag);
  el.textContent = txt;
  el.className = cls;
  return el;
}
function button(label: string, fn: () => void, cls = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = cls;
  btn.textContent = label;
  btn.onclick = fn;
  return btn;
}
function faces(hand: Picked[], names: Map<string, string>, slots: readonly string[]) {
  const art = node("div", "", "rpCoverArt");
  hand.forEach((card, i) => {
    const img = new Image(78, 137);
    img.src = "/cards/" + card.id + ".webp";
    img.alt =
      slots[i] +
      ", " +
      names.get(card.id) +
      (card.reversed ? ", reversed" : ", upright");
    img.classList.toggle("rpReverse", card.reversed);
    art.append(img);
  });
  return art;
}
export function render(
  r: Report,
  question: string,
  context: string,
  hand: Picked[],
  names: Map<string, string>,
  bar: () => HTMLElement,
  earlier = false,
  template?: DocumentFragment,
) {
  const reader = one(template ?? document, '[data-reader="love"]').cloneNode(
    true,
  ) as HTMLElement;
  reader.dataset.reader = "private";
  reader.hidden = false;
  const chapter = (n: number) => one(reader, '[data-chapter="' + n + '"]');
  const set = (el: ParentNode, q: string, value: string) => {
    one(el, q).textContent = value;
  };
  const fill = (el: ParentNode, q: string, values: string[]) =>
    all(el, q).forEach((n, i) => (n.textContent = values[i]));
  const print = () => window.print();
  const controls = bar();
  controls.insertBefore(button("Print / PDF ↓", print), controls.lastChild);
  one(reader, ".rpBar").replaceWith(controls);
  set(reader, ".rpIndex .rpLabel", "Your report");
  one(reader, ".rpIndex a").replaceWith(button("Print / Save PDF ↓", print));
  const actions = node("div", "", "rpEnd rpScreen");
  actions.append(
    button("Print / Save PDF ↓", print, "btn primary"),
    node("small", "Save a copy now. Leaving this page clears your report."),
  );
  one(reader, ".rpEnd").replaceWith(actions);
  const spread = r.spread ?? "six";
  const angle = spread === "career3" && r.careerTopic && Object.hasOwn(careerTopics,r.careerTopic) ? careerTopics[r.careerTopic] :
    spread === 'money3' && r.moneyTopic && Object.hasOwn(moneyTopics,r.moneyTopic) ? moneyTopics[r.moneyTopic] : undefined;
  const slots = angle?.slots ?? spreads[spread].slots;
  if (hand.length !== slots.length || hand.length !== r.notes.length) throw Error("invalid");
  const single = hand.length === 1;
  const short = hand.length < 6;
  const title = angle ? angle.report : single ? names.get(hand[0].id)! : spreads[spread].label;
  const theme = ({love:"Love",career:"Career",growth:"Personal growth",money:"Money habits",general:"General"} as Record<string,string>)[r.theme ?? "general"];
  reader.dataset.size = String(hand.length);
  if (short) {
    const labels = single ? ["Your card", "A closer look", "Limits & choices"] :
      ["Your three cards", "The connection", "A closer look"];
    labels.forEach((label,i)=>{
      const n = i+2;
      one(reader, '[data-jump="'+n+'"]').replaceChildren(node("small","0"+n),label);
      set(reader, 'option[value="'+n+'"]', n+". "+label);
      set(chapter(n), ".rpLabel", "0"+n+" / "+label);
    });
    set(chapter(2), "h2", single ? "Your card in focus" : "Your three positions");
  }
  const cover = chapter(1);
  set(
    cover,
    ".rpLabel",
    (r.spread ? spreads[spread].label + " · " + theme : "Six-card decision report") + " · AI-assisted · " + lengthLabel(r),
  );
  set(cover, "h1", question || title);
  one(cover, ".rpCoverArt").replaceWith(faces(hand, names, slots));
  fill(cover, "p", [context, r.insight]);
  set(cover, "blockquote", r.ask);
  set(
    cover,
    "small",
    "For reflection and entertainment · Adults only · AI can make mistakes.",
  );
  const art = faces(hand, names, slots);
  all(chapter(2), "li").forEach((li, i) => {
    if (!hand[i]) return li.remove();
    set(li, ".rpLabel", slots[i]);
    one(li, "img").replaceWith(art.children[i].cloneNode());
    set(li, "b", names.get(hand[i].id)!);
    set(li, "small", hand[i].reversed ? "Reversed" : "Upright");
    set(li, "p", r.notes[i]);
  });
  [r.want, r.support].forEach(([title, p1, p2], i) => {
    const ch = chapter(3 + i);
    set(ch, "h2", title);
    fill(ch, "p", [p1, p2]);
    all(ch, ".rpPair span").forEach((n, j) => {
      if (single && j) return n.remove();
      const idx = single ? 0 : short ? i + j : 1 + i * 2 + j;
      n.replaceChildren(
        art.children[idx].cloneNode(),
        names.get(hand[idx].id)! + (hand[idx].reversed ? " reversed" : ""),
      );
    });
  });
  set(chapter(5), "h2", r.pattern[0]);
  fill(chapter(5), "p", [r.pattern[1], r.pattern[2], r.pattern[4]]);
  set(chapter(5), "blockquote", r.pattern[3]);
  all(chapter(6), ".rpPath").forEach((section, i) => {
    const [title, detail, cost, test] = r.paths[i];
    one(section, "h3").replaceChildren(node("span", i ? "B" : "A"), title);
    fill(section, "p", [detail, cost, test]);
    all(section, "p")[1].prepend(node("b", "The trade-off "));
  });
  const solo = r.mode === "experiments";
  const scripts = chapter(7);
  set(scripts, "h2", r.scriptsTitle);
  one(scripts, ":scope > h3").textContent = solo
    ? "Before you try it"
    : "Before you reply";
  if (solo) {
    set(scripts, ".rpLabel", "07 / Small experiments");
    one(reader, '[data-jump="7"]').replaceChildren(
      node("small", "07"),
      "Small experiments",
    );
    set(reader, 'option[value="7"]', "7. Small experiments");
    set(scripts, ".rpWrite", "What I want to try");
  }
  all(scripts, ".rpMessage").forEach((m, i) => {
    set(m, "h3", r.scripts[i][0]);
    set(m, "p", r.scripts[i][1]);
    if (solo) set(m, "button", "Copy experiment");
  });
  fill(scripts, ".rpChecks li", r.check);
  if (!earlier && (!r.spread || r.week.length === 3)) {
    one(scripts, ":scope > h3").textContent = "What to notice next";
    set(chapter(8), ".rpLabel", "08 / Your next steps");
    set(
      chapter(8),
      "h2",
      r.week.length === 3
        ? "Before, during and after your choice"
        : "A flexible week to reflect",
    );
    one(reader, '[data-jump="8"]').replaceChildren(
      node("small", "08"),
      "Your next steps",
    );
    set(reader, 'option[value="8"]', "8. Your next steps");
    set(chapter(8), ".rpWrite", "What I want to remember");
    if (r.week.length === 3) {
      one(chapter(8), ".rpWeek").replaceChildren(
        ...r.week.map((text, i) => {
          const item = node("li", "");
          item.append(
            node("b", ["Before", "Decide", "Revisit"][i]),
            node("span", text),
          );
          return item;
        }),
      );
    }
    const focus = r.focus ?? 0;
    const actions = node("div", "", "pilotTakeaway");
    const title =
      focus === 0
        ? "Two ways forward"
        : focus === 1
          ? r.scriptsTitle
          : "Your first step";
    actions.append(node("span", title, "rpLabel"));
    const jump = (text: string, n: number) =>
      button(
        text + " →",
        () => one(reader, '[data-jump="' + n + '"]').click(),
        "rpScreen",
      );
    if (focus === 1) {
      const text = node("p", r.scripts[0][1]);
      const copy = button(
        solo ? "Copy experiment" : "Copy message",
        () => {},
        "rpScreen",
      );
      copy.dataset.copy = "";
      copy.setAttribute("aria-live", "polite");
      actions.append(
        text,
        copy,
        jump(solo ? "Both experiments" : "Both messages", 7),
      );
    } else if (focus === 2)
      actions.append(node("p", r.week[0]), jump("All steps", 8));
    else {
      r.paths.forEach(([name], i) =>
        actions.append(node("p", (i ? "B  ·  " : "A  ·  ") + name)),
      );
      actions.append(jump("Compare benefits and costs", 6));
    }
    actions.classList.add("rpScreen");
    one(cover, ".folioHero").after(actions);
    one(chapter(6), "h2").textContent = "What each choice asks of you";
  }
  fill(chapter(8), ".rpWeek li span", r.week);
  const due = context.match(
    /\b(?:by|until|before|due on|deadline is) (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|tonight)\b/i,
  );
  if (earlier && due)
    one(chapter(8), ".rpWeek").before(
      node(
        "p",
        "Your timing comes first. You wrote “" +
          due[0] +
          "”. Move any steps needed for your answer ahead of that deadline. Use the rest of the week to review what happened.",
        "pilotTiming",
      ),
    );
  set(chapter(8), "blockquote", r.closing);
  set(
    chapter(8),
    "small",
    "Your choices are yours. Cards cannot predict outcomes or reveal what someone else thinks.",
  );
  return reader;
}
