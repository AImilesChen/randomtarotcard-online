import {
  access,
  action,
  call,
  labelOf,
  options,
  stamp,
  tag,
  type Data,
  type Ticket,
  type List,
} from "./support-api";
import { states, areas, kinds, levels, contacts } from "../lib/feedback.mjs";
import {
  insights,
  directory,
  type Business,
  type Traffic,
  type Directory,
} from "./operations";
type Overview = {
  counts: Record<string, number>;
  recent: Ticket[];
  areas: { area: string; n: number }[];
  stale: number;
};
type RecordRow = Record<string, number> & { entry: string; spread: string };
const by = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const app = by("admin"),
  gate = by("gate"),
  space = by("workspace"),
  drawer = by<HTMLDialogElement>("thread"),
  days = by<HTMLSelectElement>("days");
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("rtc-account")
    : null;
let session = "",
  version = 0,
  detailVersion = 0,
  pending = false;
const pages: Record<string, string> = {
  overview: "运营总览",
  traffic: "访客分析",
  users: "用户管理",
  orders: "订单管理",
  conversion: "转化分析",
  list: "用户反馈",
  report: "报告与交付",
  system: "系统状态",
};
const statusMap = {
  ...states,
  due: "待回复",
  openReport: "未解决的报告求助",
  failed: "邮件异常",
  stale: "超过 180 天未处理",
};
let filter: Data = {};
function page() {
  return Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : "overview";
}
function button(s: string, f: () => void, cls = "") {
  return action(s, f, cls);
}
function error(e: unknown) {
  const msg: Record<string, string> = {
    invalid: "请检查输入内容。",
    sensitive: "请勿填写私人链接或支付详情。",
    disabled: "发送功能尚未开启，可以保留内部备注。",
    limit: "操作过于频繁，请稍后再试。",
    missing: "记录已清理。",
    closed: "记录已归档。",
    conflict: "这条反馈已经更新，请重新打开。",
  };
  return msg[(e as Error).message] || "操作未确认，请检查网络后重试。";
}
function stop(msg: string) {
  session = "";
  version++;
  detailVersion++;
  app.hidden = true;
  gate.hidden = false;
  drawer.close();
  drawer.replaceChildren();
  space.replaceChildren();
  const link = tag("a", "", "返回个人中心 →");
  link.href = "/my-account";
  gate.replaceChildren(tag("p", "", msg), link);
}
async function api<T>(p: string, data: Data = {}) {
  try {
    return await call<T>("admin/" + p, { ...data, stamp: session });
  } catch (e) {
    if (["access", "session"].includes((e as Error).message))
      stop("会话已变更或没有管理权限。");
    throw e;
  }
}
function select(
  name: string,
  map: Record<string, string>,
  value: string,
  choose?: (v: string) => void,
) {
  const el = tag("select");
  el.setAttribute("aria-label", name);
  options(el, map, value);
  el.onchange = () => choose?.(el.value);
  return el;
}
function panel(title: string) {
  const el = tag("section", "panel");
  el.append(tag("h2", "", title));
  return el;
}
function empty(target: HTMLElement, text = "目前没有符合条件的记录。") {
  target.append(tag("p", "empty", text));
}
function jump(stage = "") {
  filter = stage === "stale" ? { stage } : { stage, ...rangeDates() };
  location.hash = "list";
}
function badge(stage: string) {
  return tag("span", "badge " + stage, labelOf(states, stage));
}
function line(t: Ticket, compact = false) {
  const row = button(
    "",
    () => openThread(t.id),
    "ticket" + (compact ? " compact" : ""),
  );
  const about = tag("div", "about");
  about.append(
    tag("strong", "", labelOf(kinds, t.category)),
    tag("small", "", "#" + t.ref),
  );
  row.append(about, tag("span", "feature", labelOf(areas, t.area)));
  if (!compact) {
    const copy = tag("div", "preview");
    copy.append(
      tag("span", "", t.message),
      tag(
        "small",
        "",
        labelOf(contacts, t.contact) +
          " · " +
          (t.channel === "member" ? "会员" : "游客"),
      ),
    );
    row.append(
      copy,
      tag("span", "priority " + t.priority, labelOf(levels, t.priority)),
    );
  }
  row.append(
    badge(t.stage),
    tag("time", "", stamp(t.created, "zh-CN")),
    tag("span", "arrow", "›"),
  );
  return row;
}
function overview(d: Overview) {
  const cards = tag("div", "cards");
  for (const [key, name, view] of [
    ["fresh", "待查看", "new"],
    ["due", "待回复", "due"],
    ["reports", "未解决报告求助", "openReport"],
    ["failed", "邮件异常", "failed"],
  ]) {
    const c = button("", () => jump(view), "metric");
    c.append(
      tag("span", "", name),
      tag("strong", "", String(d.counts[key])),
      tag("span", "arrow", "↗"),
    );
    cards.append(c);
  }
  const cols = tag("div", "cols"),
    recent = panel("最新反馈"),
    top = panel("反馈来源");
  d.recent.forEach((t) => recent.append(line(t, true)));
  if (!d.recent.length) empty(recent);
  recent.append(button("查看本期反馈 →", () => jump(), "goldLink"));
  top.append(tag("small", "", "本期收到 " + d.counts.total + " 条"));
  for (const a of d.areas) {
    const r = tag("div", "source"),
      bar = tag("progress");
    bar.max = d.counts.total;
    bar.value = a.n;
    r.append(
      tag("span", "", labelOf(areas, a.area)),
      tag("strong", "", String(a.n)),
      bar,
    );
    top.append(r);
  }
  cols.append(recent, top);
  space.replaceChildren(cards, cols);
  if (d.stale)
    space.append(
      button(
        "有 " + d.stale + " 条超过 180 天未处理，点击复核 →",
        () => jump("stale"),
        "goldLink",
      ),
    );
  space.append(
    tag(
      "p",
      "hint",
      "按反馈提交时间统计。待回复含尚未回复的可联系用户和邮件异常，可能与其他分类重叠。",
    ),
  );
}
function inboxView() {
  const form = tag("form", "filters"),
    q = tag("input");
  q.type = "search";
  q.maxLength = 120;
  q.placeholder = "搜索工单号或正文";
  q.setAttribute("aria-label", q.placeholder);
  q.value = String(filter.q || "");
  const run = () => {
    filter.q = q.value.trim();
    filter.page = 1;
    void render();
  };
  const search = tag("button", "primary", "搜索");
  form.onsubmit = (e) => {
    e.preventDefault();
    run();
  };
  form.append(
    q,
    search,
    button("重置", () => {
      filter = {};
      void render();
    }),
  );
  const selects = tag("div", "selects");
  if (filter.member || filter.from) {
    selects.append(
      button(
        (filter.member
          ? String(filter.member)
          : filter.from + " 至 " + filter.end) + " ×",
        () => {
          filter = {};
          void render();
        },
      ),
    );
  }
  const sets: Record<string, [string, Record<string, string>]> = {
    stage: ["全部状态", statusMap],
    category: ["全部类型", kinds],
    area: ["全部功能", areas],
    priority: ["全部优先级", levels],
    contact: ["回复状态", contacts],
    days: ["全部时间", { "7": "最近 7 天", "30": "最近 30 天" }],
  };
  for (const [k, [title, map]] of Object.entries(sets)) {
    const el = select(title, map, String(filter[k] || ""), (v) => {
      if (k === "days") {
        delete filter.from;
        delete filter.end;
      }
      filter[k] = k === "days" ? Number(v) : v;
      run();
    });
    el.add(new Option(title, ""), 0);
    el.value = String(filter[k] || "");
    selects.append(el);
  }
  const list = panel("反馈收件箱");
  space.replaceChildren(form, selects, list);
  return (data: List) => {
    list
      .querySelector("h2")!
      .append(tag("small", "", "  ·  " + data.count + " 条"));
    if (!data.count) empty(list);
    data.rows.forEach((t) => list.append(line(t)));
    if (data.count > 20) {
      const bar = tag("div", "bar pager");
      const move = (p: number) => {
        filter.page = p;
        void render();
      };
      if (data.page > 1)
        bar.append(button("上一页", () => move(data.page - 1)));
      bar.append(
        tag("small", "", data.page + " / " + Math.ceil(data.count / 20)),
      );
      if (data.page * 20 < data.count)
        bar.append(button("下一页", () => move(data.page + 1)));
      list.append(bar);
    }
  };
}
function reports(rows: RecordRow[]) {
  const n = (key: string) => rows.reduce((s, r) => s + Number(r[key] || 0), 0);
  const cards = tag("div", "cards");
  const entries: Record<string, string> = {
    ...areas,
    "saved-device": "本机收藏",
    "saved-account": "账号收藏",
    "free-reading": "Free Reading",
    "yes-no": "Yes or No",
    "six-card": "Six Cards",
    "three-card": "Three Cards",
    store: "报告销售页",
  };
  const spreads: Record<string, string> = {
    love3: "爱情",
    career3: "事业",
    money3: "金钱",
    next3: "下一步",
    one: "单牌",
    three: "时间线",
    six: "决策",
    unknown: "未记录",
  };
  const pct = (key: string, total: string) =>
    n(total) ? Math.round((n(key) / n(total)) * 100) + "%" : "—";
  for (const [k, title] of [
    ["checkouts", "发起结账"],
    ["paid", "付款成功"],
    ["generated", "生成成功"],
    ["mail_accepted", "邮件服务接受"],
    ["first_opens", "首次打开"],
    ["repeat_opens", "重复打开"],
    ["refunded", "已退款"],
    ["refund_pending", "退款中或待处理"],
  ]) {
    const c = tag("div", "metric");
    c.append(tag("span", "", title), tag("strong", "", String(n(k))));
    cards.append(c);
  }
  const scores = panel("报告满意度"),
    detail = panel("按入口与牌阵分组");
  scores.append(
    tag("strong", "score", pct("helpful", "responses")),
    tag(
      "small",
      "",
      "  有帮助  ·  " + n("helpful") + " / " + n("responses") + " 票",
    ),
  );
  for (const [key, name] of [
    ["generic", "过于笼统"],
    ["missed_question", "没有回答问题"],
    ["similar_to_free", "接近免费解读"],
    ["missing_action", "行动建议不清晰"],
  ]) {
    scores.append(tag("p", "hint", name + "  ·  " + n(key)));
  }
  for (const row of rows) {
    const d = tag("div", "breakdown");
    d.append(
      tag(
        "strong",
        "",
        [
          labelOf(entries, row.entry || "其他"),
          row.size + " 张",
          labelOf(spreads, row.spread),
        ].join("  ·  "),
      ),
      tag(
        "small",
        "",
        "付款 " +
          row.paid +
          " / 结账 " +
          row.checkouts +
          "　生成 " +
          row.generated +
          "　首次打开 " +
          row.first_opens,
      ),
      tag(
        "small",
        "",
        "平均生成 " +
          (row.generation_ms == null
            ? "—"
            : (row.generation_ms / 1000).toFixed(1) + " 秒") +
          "　有帮助 " +
          row.helpful +
          " / " +
          row.responses +
          " 票",
      ),
    );
    detail.append(d);
  }
  if (!rows.length) empty(detail, "所选周期暂无结账记录。");
  const cols = tag("div", "cols report");
  cols.append(detail, scores);
  space.replaceChildren(
    cards,
    cols,
    tag(
      "p",
      "hint",
      "按发起结账的时间统计，付款数包含后续退款。邮件服务接受不代表送达。每份报告仅保留最后一次投票，原因可不填。",
    ),
  );
}
function system(data: Record<string, boolean | number>) {
  const info = panel("服务配置");
  for (const [k, label] of [
    ["session", "后台授权"],
    ["traffic", "Cloudflare D1 访客统计"],
    ["intake", "反馈收集"],
    ["replies", "用户回复"],
    ["email", "游客邮件发送"],
  ]) {
    const row = tag("p", "system");
    row.append(
      tag("span", "", label),
      tag("strong", "", data[k] ? "已启用" : "未启用"),
    );
    info.append(row);
  }
  info.append(
    tag(
      "p",
      "hint",
      "有 " + data.failed + " 条邮件异常待复核。配置状态不代表实际投递结果。",
    ),
    button("查看访客统计 →", () => (location.hash = "traffic"), "goldLink"),
  );
  space.replaceChildren(info);
}
const rangeForm = by<HTMLFormElement>("range"),
  fromInput = by<HTMLInputElement>("from"),
  endInput = by<HTMLInputElement>("end");
const iso = (t: number) => new Date(t).toISOString().slice(0, 10),
  day = 86400000;
let custom = { from: iso(Date.now() - day * 6), end: iso(Date.now()) },
  scope: Data = {},
  last = "";
for (const input of [fromInput, endInput]) {
  input.max = iso(Date.now());
  input.min = "2024-01-01";
  input.oninput = () => endInput.setCustomValidity("");
}
fromInput.value = custom.from;
endInput.value = custom.end;
function rangeDates() {
  const n = Number(days.value);
  return n === 0
    ? custom
    : {
        from: iso(Date.now() - (n === -1 ? 1 : n - 1) * day),
        end: iso(Date.now() - (n === -1 ? 1 : 0) * day),
      };
}
rangeForm.onsubmit = (e) => {
  e.preventDefault();
  const diff = endInput.valueAsNumber - fromInput.valueAsNumber;
  if (diff < 0 || diff >= 90 * day) {
    endInput.setCustomValidity("结束日期不能早于开始日期，最多选择 90 天。");
    endInput.reportValidity();
    return;
  }
  custom = { from: fromInput.value, end: endInput.value };
  scope.page = 1;
  void render();
};
async function render() {
  if (!session) return;
  const v = ++version,
    p = page(),
    period = { ...rangeDates(), view: p };
  if (last !== p) scope = {};
  last = p;
  document.querySelector("h1")!.textContent = pages[p];
  days.hidden = ["system", "list"].includes(p);
  rangeForm.hidden = days.hidden || days.value !== "0";
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.setAttribute(
        "aria-current",
        a.getAttribute("href") === "#" + p ? "page" : "false",
      ),
    );
  space.replaceChildren();
  const list = p === "list" ? inboxView() : null;
  const loading = tag("p", "hint", "正在读取…");
  space.append(loading);
  try {
    if (p === "orders" || p === "users") {
      days.hidden = p === "users" && !scope.recent;
      rangeForm.hidden = days.hidden || days.value !== "0";
      const d = await api<Directory>("operations", { ...scope, ...period });
      if (v !== version) return;
      space.replaceChildren(
        directory(
          p,
          d,
          scope,
          (next) => {
            scope = next;
            void render();
          },
          (ref) => {
            filter = { member: ref };
            location.hash = "list";
          },
        ),
      );
      return;
    }
    if (["overview", "traffic", "conversion"].includes(p)) {
      const traffic = api<Traffic>("traffic", period).catch(
        () => ({ state: "partial" }) as Traffic,
      );
      const data =
        p === "traffic"
          ? null
          : await api<Business & { feedback: Overview }>("operations", period);
      if (v !== version) return;
      const root = tag("div", "business");
      if (data && p === "overview") overview(data.feedback);
      else space.replaceChildren();
      space.prepend(root);
      const drill = (target: string) => {
        if (target === "list") {
          jump();
          return;
        }
        scope = target === "users" ? { recent: true } : { kind: "paid" };
        last = target;
        location.hash = target;
      };
      insights(root, p, data, { state: "loading" }, period, drill);
      const t = await traffic;
      if (v === version) insights(root, p, data, t, period, drill);
      return;
    }
    const data = await api<unknown>(p, list ? filter : period);
    if (v !== version) return;
    loading.remove();
    if (list) list(data as List);
    else if (p === "report") reports((data as { rows: RecordRow[] }).rows);
    else system(data as Record<string, boolean | number>);
  } catch (e) {
    if (v === version) {
      loading.textContent = error(e);
      space.append(button("重试", render));
    }
  }
}
async function openThread(id: string) {
  const v = ++detailVersion;
  drawer.replaceChildren(tag("p", "", "正在打开…"));
  drawer.showModal();
  try {
    const t = await api<Ticket>("thread", { id });
    if (detailVersion === v && drawer.open) detail(t);
  } catch (e) {
    if (v === detailVersion)
      drawer.replaceChildren(
        tag("p", "", error(e)),
        button("关闭", () => drawer.close()),
      );
  }
}
function detail(t: Ticket) {
  const head = tag("div", "drawerHead");
  head.append(
    tag("h2", "", "反馈 #" + t.ref),
    button("关闭", () => {
      if (!pending) drawer.close();
    }),
  );
  const props = tag("div", "bar");
  const stage = select("处理状态", states, t.stage),
    priority = select("优先级", levels, t.priority);
  const note = tag("p", "hint");
  note.setAttribute("role", "status");
  const history = tag("div", "thread");
  const meta = tag(
    "p",
    "hint",
    [
      labelOf(kinds, t.category),
      labelOf(areas, t.area),
      t.channel === "member" ? "会员站内对话" : t.email || "游客未留邮箱",
      labelOf(contacts, t.contact),
    ].join("  ·  "),
  );
  const update = button("保存状态", () =>
    change("update", { stage: stage.value, priority: priority.value }),
  );
  props.append(stage, priority, update);
  const compose = tag("form", "composer"),
    input = tag("textarea"),
    send = tag("button", "primary"),
    tabs = tag("div", "bar");
  input.rows = 4;
  input.maxLength = 1500;
  input.required = true;
  let mode = "note",
    request = crypto.randomUUID();
  const drafts: Record<string, string> = { note: "", reply: "" };
  const choose = (k: string) => {
    drafts[mode] = input.value;
    mode = k;
    input.value = drafts[k];
    request = crypto.randomUUID();
    for (const b of tabs.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    input.placeholder =
      mode === "note"
        ? "仅管理员可见，不会发送给用户。"
        : t.email
          ? "以英文回复至 " + t.email
          : "英文回复将出现在用户的 My Feedback。";
    input.setAttribute("aria-label", mode === "note" ? "内部备注" : "回复用户");
    send.textContent =
      mode === "note"
        ? "保存内部备注"
        : t.email
          ? "发送邮件回复"
          : "发送站内回复";
  };
  async function change(path: string, fields: Data) {
    if (pending) return;
    const controls = drawer.querySelectorAll<
      HTMLButtonElement | HTMLTextAreaElement | HTMLSelectElement
    >("button,textarea,select");
    pending = true;
    controls.forEach((x) => (x.disabled = true));
    note.textContent = "处理中…";
    const v = detailVersion;
    try {
      const fresh = await api<Ticket>(path, {
        id: t.id,
        updated: t.updated,
        ...fields,
      });
      if (v !== detailVersion || !drawer.open) return;
      if (
        path === "update" &&
        t.stage !== "archived" &&
        fresh.stage !== "archived"
      ) {
        t = fresh;
        note.textContent = "状态已保存。";
        return;
      }
      detail(fresh);
      const alert = drawer.querySelector<HTMLElement>("[role=status]")!;
      alert.textContent =
        path === "update"
          ? "状态已保存。"
          : path === "note"
            ? "已保存内部备注。"
            : fresh.contact === "failed"
              ? "发送失败。"
              : fresh.contact === "unknown"
                ? "结果待核实，请勿重复发送。"
                : fresh.email
                  ? "已更新邮件状态。"
                  : "站内回复已保存。";
    } catch (e) {
      note.textContent = error(e);
    } finally {
      pending = false;
      controls.forEach((x) => (x.disabled = false));
    }
  }
  const messages = [
    {
      kind: "follow",
      created: t.created,
      body: t.message,
      seq: 0,
      mail: "none",
    },
    ...t.messages,
  ];
  for (const [i, m] of messages.entries()) {
    const article = tag("article", m.kind);
    const state = labelOf(
      {
        none: "",
        failed: " · 邮件失败",
        unknown: " · 结果待核实",
        pending: " · 发送中",
        sent: " · 邮件服务已接受",
      },
      m.mail,
    );
    article.append(
      tag(
        "strong",
        "",
        m.kind === "note"
          ? "内部备注"
          : m.kind === "reply"
            ? "管理员回复"
            : i
              ? "用户补充"
              : "用户留言",
      ),
      tag("small", "", stamp(m.created, "zh-CN") + state),
      tag("p", "", m.body),
    );
    if (
      m.mail !== "none" &&
      !messages.slice(i + 1).some((x) => x.mail !== "none")
    ) {
      if (m.mail === "failed" && t.stage !== "archived")
        article.append(
          button("重试发送", () => change("retry", { seq: m.seq })),
        );
      if (m.mail === "unknown")
        for (const result of ["sent", "failed"])
          article.append(
            button(result === "sent" ? "核实已接受" : "核实失败", () => {
              if (confirm("已向邮件服务核实此次结果？"))
                void change("confirm", { seq: m.seq, result });
            }),
          );
    }
    history.append(article);
  }
  const reply =
    t.channel !== "anonymous" &&
    t.stage !== "archived" &&
    !["pending", "unknown"].includes(t.contact);
  for (const k of reply ? ["reply", "note"] : ["note"]) {
    const b = button(k === "note" ? "内部备注" : "回复用户", () => choose(k));
    b.dataset.mode = k;
    tabs.append(b);
  }
  choose(reply ? "reply" : "note");
  input.oninput = () => {
    request = crypto.randomUUID();
  };
  compose.onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) void change(mode, { body: input.value, request });
  };
  compose.append(tabs, input, note, send);
  drawer.replaceChildren(head, meta, props, history, compose);
  if (t.previous) {
    const link = button(
      "查看关联的历史反馈 →",
      () => {
        if (!pending) void openThread(t.previous!);
      },
      "goldLink",
    );
    meta.after(link);
  }
  history.scrollTop = history.scrollHeight;
}
drawer.oncancel = (e) => {
  if (pending) e.preventDefault();
};
drawer.onclose = () => {
  detailVersion++;
  drawer.replaceChildren();
  if (session) void render();
};
window.addEventListener("hashchange", () => {
  if (drawer.open) drawer.close();
  else void render();
});
days.onchange = () => {
  scope.page = 1;
  void render();
};
by("refresh").onclick = render;
by("logOut").onclick = async () => {
  try {
    await call("stripe/auth/logout");
    channel?.postMessage("changed");
    stop("已退出登录。");
    location.replace("/");
  } catch {
    stop("退出未确认，请在个人中心重试。");
  }
};
if (channel) channel.onmessage = () => stop("登录状态已变更。");
window.addEventListener("pagehide", () => stop("请重新验证身份。"));
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
async function verify() {
  try {
    const a = await access();
    if (!a.admin || (session && session !== a.stamp))
      return stop("请使用已授权的账号登录。");
    if (!session) {
      session = a.stamp;
      gate.hidden = true;
      app.hidden = false;
      await render();
    }
  } catch {
    stop("暂时无法验证管理权限，请刷新重试。");
  }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && session) void verify();
});
void verify();
