import { tag, action, options, type Data } from "./support-api";
import { areas } from "../lib/feedback.mjs";
type Volume = {
  payments: number;
  gross: number;
  registrations: number;
  refunded: number;
};
export type Business = {
  current: Volume;
  prior: Volume;
  total: Volume & { members: number; legacy: number };
  funnel: {
    starts: number;
    payments: number;
    generated: number;
    delivered: number;
    opened: number;
  };
  feedback: { counts: { total: number } };
};
type Pair = { name: string; value: number };
type Day = { date: string; visitors: number; views: number };
export type Traffic = {
  state: string;
  live?: number;
  draws?: number;
  seconds?: number;
  visitors?: number;
  views?: number;
  sessions?: number;
  zone?: string;
  since?: string;
  at?: number;
  liveAt?: number;
  previous?: { visitors: number; views: number };
  trend?: Day[];
  sources?: Pair[];
  countries?: Pair[];
  devices?: Pair[];
  users?: Pair[];
  pages?: Pair[];
  flow?: number[];
};
type Entry = {
  ref: string;
  stamp: number;
  created: number;
  method: string;
  spent: number;
  buys: number;
  tickets: number;
  paid: number;
  amount: number;
  status: string;
  withdrawal?: number;
  partial?: number;
  entry: string;
  delivery: string;
  opened: number;
  ready: number;
  accepted: number;
  member: number;
  size: number;
};
export type Directory = { rows: Entry[]; page: number; count: number };
const number = (v?: number) => (v == null ? "—" : v.toLocaleString("en-US"));
const money = (v: number) =>
  "$" +
  (v / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const pct = (a: number, b: number) =>
  b ? ((a / b) * 100).toFixed(1) + "%" : "—";
const hint = (s: string) => tag("p", "hint", s);
const time = (n: number) =>
  n ? new Date(n).toISOString().slice(0, 16).replace("T", " ") : "未记录";
function panel(title: string) {
  const el = tag("section", "panel");
  el.append(tag("h2", "", title));
  return el;
}
function cards(...items: string[][]) {
  const row = tag("div", "cards");
  for (const [name, value, sub, path] of items) {
    const c = path
      ? action("", () => (location.hash = path), "metric")
      : tag("div", "metric");
    c.append(
      tag("span", "", name),
      tag("strong", "", value),
      tag("small", "", sub),
    );
    row.append(c);
  }
  return row;
}
const vs = (a?: number, b?: number) =>
  a == null || b == null
    ? "暂无对比"
    : !b
      ? "上期为 0"
      : "较上期 " +
        (a > b ? "↑ " : a < b ? "↓ " : "") +
        pct(Math.abs(a - b), b);
function chart(rows: Day[]) {
  const box = panel("访客趋势"),
    bar = tag("div", "bar"),
    grid = tag("div", "plot"),
    headline = tag("strong", "plotValue");
  const picker = tag("input");
  picker.type = "range";
  picker.setAttribute("aria-label", "查看某天的数据");
  picker.min = "0";
  picker.max = picker.value = String(rows.length - 1);
  const ticks = tag("div", "ticks");
  let mode: "visitors" | "views" = "visitors",
    selected = rows.length - 1;
  const uv = action("访客", () => draw("visitors"), ""),
    pv = action("浏览量", () => draw("views"), "");
  bar.append(headline, uv, pv);
  box.append(bar, grid, ticks);
  const show = (i: number) => {
    selected = i;
    const d = rows[i];
    headline.textContent = d.date + "  ·  " + number(d[mode]);
    grid.querySelector(".active")?.classList.remove("active");
    grid.children[i]?.classList.add("active");
    picker.value = String(i);
  };
  function draw(type: typeof mode) {
    mode = type;
    uv.setAttribute("aria-pressed", String(mode === "visitors"));
    pv.setAttribute("aria-pressed", String(mode === "views"));
    const max = Math.max(1, ...rows.map((r) => r[mode]));
    grid.replaceChildren();
    ticks.replaceChildren();
    rows.forEach((r, i) => {
      const col = tag("div", "column"),
        height = tag("i");
      height.style.height = (100 * r[mode]) / max + "%";
      col.title = r.date + " · " + number(r[mode]);
      col.append(height);
      col.onpointerenter = () => show(i);
      col.onclick = () => show(i);
      grid.append(col);
    });
    for (const i of [
      ...new Set([0, Math.floor(rows.length / 2), rows.length - 1]),
    ])
      ticks.append(tag("small", "", rows[i].date.slice(5)));
    show(selected);
  }
  picker.oninput = () => show(Number(picker.value));
  if (rows.length > 1) {
    picker.className = "chartPicker";
    box.append(picker);
    draw(mode);
  } else
    box.replaceChildren(
      tag("h2", "", "单日概览"),
      hint(rows[0].date),
      tag("strong", "score", number(rows[0].visitors)),
      hint("访客 · " + number(rows[0].views) + " 次浏览。选择多天查看趋势。"),
    );
  return box;
}
const labels: Record<string, string> = {
  desktop: "电脑",
  tablet: "平板",
  mobile: "手机",
  new: "新访客",
  returning: "回访者",
  "(direct)": "直接访问",
  direct: "直接访问",
  other: "其他来源",
  XX: "未知地区",
  duckduckgo: "DuckDuckGo",
  pinterest: "Pinterest",
  facebook: "Facebook",
  reddit: "Reddit",
  instagram: "Instagram",
  yahoo: "Yahoo",
  "/tarot-card-meanings/*": "牌义详情（汇总）",
  "(not set)": "未识别",
  "/": "首页",
  google: "Google",
  bing: "Bing",
};
function duration(s: number) {
  const t = Math.round(s);
  return t >= 3600
    ? Math.floor(t / 3600) + "小时 " + Math.floor((t % 3600) / 60) + "分"
    : t >= 60
      ? Math.floor(t / 60) + "分 " + (t % 60) + "秒"
      : t + "秒";
}
function ranking(title: string, items: Pair[], unit = "次会话") {
  const el = panel(title);
  if (!items.length) el.append(hint("这段时间内暂无记录。"));
  const high = Math.max(1, ...items.map((v) => v.value));
  for (const { name, value } of items) {
    const line = tag("div", "source"),
      progress = tag("progress");
    progress.max = high;
    progress.value = value;
    line.append(
      tag("span", "", Object.hasOwn(labels, name) ? labels[name] : name),
      tag("strong", "", number(value) + " " + unit),
      progress,
    );
    el.append(line);
  }
  return el;
}
function stages(
  title: string,
  values: number[],
  names: string[],
  unit: string,
) {
  const el = panel(title);
  values.forEach((n, i) => {
    const row = tag("div", "step"),
      meter = tag("progress");
    meter.value = n;
    meter.max = Math.max(...values, 1);
    row.append(
      tag("span", "", names[i]),
      tag("strong", "", number(n) + " " + unit),
      meter,
    );
    if (i) {
      const drop = values[i - 1] - n;
      row.append(
        tag(
          "small",
          "",
          values[i - 1]
            ? "上一步转化 " +
                pct(n, values[i - 1]) +
                " · 流失 " +
                number(drop) +
                " " +
                unit
            : "上一步暂无样本",
        ),
      );
    }
    el.append(row);
  });
  return el;
}
function note(t: Traffic) {
  const state = t.state;
  const el = tag("div", "notice");
  el.textContent =
    state === "loading"
      ? "正在读取访客统计…"
      : state === "missing"
        ? "本站访客统计未启用。请检查 D1 数据库绑定、采集开关和统计密钥。"
        : state === "expired"
          ? "所选日期超出访客统计的 180 天保留期。"
          : state === "clipped"
            ? "本站最早的可用记录为 " + t.since + "，更早的数据不参与统计。"
            : state === "empty"
              ? "本站尚未收到获准统计的访问，历史数据不会从外部平台导入。"
              : "暂时无法读取本站访客统计，请检查 D1 数据库、迁移状态和网络。";
  return el;
}
export function insights(
  root: HTMLElement,
  page: string,
  data: Business | null,
  t: Traffic,
  range: { from: string; end: string },
  drill: (key: string) => void,
) {
  root.replaceChildren();
  const scope = tag("div", "rangeCaption");
  scope.append(
    tag(
      "small",
      "",
      range.from +
        " 至 " +
        range.end +
        "  ·  UTC" +
        (t.zone ? "  ·  Cloudflare D1" : ""),
    ),
  );
  if (t.live != null)
    scope.append(tag("span", "live", "近 30 分钟活跃  " + number(t.live)));
  root.append(scope);
  if (t.state !== "ok") root.append(note(t));
  const traffic = [
    [
      "独立访客",
      number(t.visitors),
      vs(t.visitors, t.previous?.visitors),
      "traffic",
    ],
    ["浏览量", number(t.views), vs(t.views, t.previous?.views), "traffic"],
    ["完成抽牌", number(t.draws), "按完成次数统计", "conversion"],
  ];
  if (page === "overview" && data) {
    const { current: c, total, funnel: f } = data;
    const summary = cards(
      ...traffic,
      [
        "新增注册",
        number(c.registrations),
        "现有账号 " + number(total.members),
        "users",
      ],
      [
        "付款订单",
        number(c.payments),
        "累计 " + number(total.payments) + " 单",
        "orders",
      ],
      ["收款总额", money(c.gross), "累计 " + money(total.gross), "orders"],
      [
        "结账付款率",
        pct(f.payments, f.starts),
        number(f.payments) + " / " + number(f.starts) + " 单",
        "conversion",
      ],
      [
        "新增反馈",
        number(data.feedback.counts.total),
        "待回复 " +
          number((data.feedback.counts as Record<string, number>).due),
        "list",
      ],
    );
    const clicks = summary.querySelectorAll("button");
    for (const [i, target] of [
      [3, "users"],
      [4, "orders"],
      [5, "orders"],
      [7, "list"],
    ] as const)
      clicks[i].onclick = () => drill(target);
    root.append(summary);
    const block = tag("div", "charts");
    if (t.trend?.length) block.append(chart(t.trend));
    const revenue = panel("收款明细 · USD");
    for (const [name, value] of [
      ["本期收款", money(c.gross)],
      ["其中已退款", money(c.refunded)],
      ["扣除退款后", money(c.gross - c.refunded)],
      ["上期收款", money(data.prior.gross)],
    ]) {
      const r = tag("div", "system");
      r.append(tag("span", "", name), tag("strong", "", value));
      revenue.append(r);
    }
    revenue.append(
      hint("按付款日期归属，未扣手续费。"),
      action("查看订单 →", () => (location.hash = "orders"), "goldLink"),
    );
    block.append(revenue);
    root.append(
      block,
      hint(
        "上期为此前相同天数。访客和抽牌仅统计允许分析的访问。" +
          (total.legacy
            ? "有 " + total.legacy + " 个历史账号没有注册日期。"
            : ""),
      ),
      tag("h2", "sectionTitle", "反馈待办"),
    );
  } else if (page === "traffic") {
    root.append(
      cards(
        ...traffic.slice(0, 2),
        [
          "访问会话",
          number(t.sessions),
          t.sessions
            ? "每次浏览 " + ((t.views || 0) / t.sessions).toFixed(2) + " 页"
            : "按会话计数",
        ],
        [
          "平均活跃时长",
          t.sessions && t.seconds != null
            ? duration(t.seconds / t.sessions)
            : "—",
          t.seconds != null ? "共 " + duration(t.seconds) : "每次会话",
        ],
      ),
    );
    if (t.trend?.length) root.append(chart(t.trend));
    if (t.sources) {
      const groups = tag("div", "charts");
      for (const part of [
        ranking("访问来源", t.sources),
        ranking("国家和地区", t.countries || []),
        ranking("使用设备", t.devices || []),
        ranking("新老访客的会话", t.users || []),
        ranking("热门工具与入口", t.pages || [], "次浏览"),
      ])
        groups.append(part);
      root.append(groups);
    }
    root.append(
      hint(
        "仅含同意统计的公开页面。访客按浏览器去重，标识每 30 天更新。跨 UTC 日或无活动 30 分钟后重新计会话。隐藏页面和连续 60 秒无操作后的时间不计入活跃时长。近 30 分钟活跃独立于日期筛选。" +
          (t.at ? " 更新于 " + time(t.at) + " UTC。" : ""),
      ),
    );
  } else if (page === "conversion" && data) {
    const f = data.funnel,
      panels = tag("div", "charts");
    if (t.flow)
      panels.append(
        stages(
          "抽牌到购买意向 · 本站",
          t.flow,
          ["访问网站", "完成抽牌", "看到报告入口", "提交购买表单"],
          "人",
        ),
      );
    panels.append(
      stages(
        "结账到报告交付 · 订单",
        [f.starts, f.payments, f.generated, f.delivered],
        ["发起结账", "付款成功", "生成报告", "邮件服务接受"],
        "单",
      ),
    );
    root.append(
      cards(
        ["结账付款率", pct(f.payments, f.starts), "按发起结账日期"],
        ["报告生成率", pct(f.generated, f.payments), "占付款订单"],
        ["邮件接受率", pct(f.delivered, f.generated), "占已生成报告"],
        ["报告打开率", pct(f.opened, f.generated), "占已生成报告"],
      ),
      panels,
      hint(
        "购买意向统计同意分析且在同一页面依次完成步骤的浏览器，限抽牌结果中的报告表单。订单统计涵盖全部渠道，包含后续退款。两组数据不跨系统关联。邮件服务接受不代表送达，用户也可直接在站内打开报告。",
      ),
    );
  }
}
const stagesZh: Record<string, string> = {
  checkout: "结账中",
  cancelled: "已取消",
  expired: "已过期",
  declined: "付款失败",
  ready: "已生成",
  refunded: "已退款",
  refunding: "退款中",
  queued: "排队中",
  retry: "等待重试",
  working: "生成中",
  review: "待复核",
  deleted: "已删除",
};
export function directory(
  p: string,
  d: Directory,
  scope: Data,
  run: (s: Data) => void,
  tickets: (ref: string) => void,
) {
  const users = p === "users",
    el = tag("section", "registry"),
    filters = tag("form", "bar"),
    table = panel((users ? "用户" : "订单") + " · " + number(d.count));
  const search = tag("input");
  search.type = "search";
  search.placeholder = "输入订单编号";
  search.setAttribute("aria-label", "订单编号");
  search.value = String(scope.q || "");
  search.maxLength = 32;
  search.pattern = "[A-Za-z0-9\\-]*";
  function pick(k: string, title: string, map: Record<string, string>) {
    const select = tag("select");
    select.setAttribute("aria-label", title);
    options(select, map, String(scope[k] || ""));
    select.onchange = () => run({ ...scope, [k]: select.value, page: 1 });
    filters.append(select);
  }
  pick(
    "kind",
    users ? "用户类型" : "订单状态",
    users
      ? { "": "全部用户", paid: "付费用户", free: "未付费用户" }
      : {
          "": "全部订单",
          pending: "未付款",
          paid: "已付款",
          refund: "退款与复核",
          ready: "已生成",
          failed: "交付异常",
        },
  );
  if (users) {
    filters.classList.add("memberFilters");
    pick("method", "登录方式", {
      "": "全部登录方式",
      google: "Google",
      email: "邮箱验证码",
    });
    const recent = tag("input");
    recent.type = "checkbox";
    recent.checked = !!scope.recent;
    recent.onchange = () => run({ ...scope, recent: recent.checked, page: 1 });
    const label = tag("label");
    label.append(recent, " 仅本期新增");
    filters.append(label);
  } else {
    const submit = tag("button", "primary", "搜索");
    filters.append(search, submit);
  }
  filters.onsubmit = (e) => {
    e.preventDefault();
    run({ ...scope, q: search.value.trim(), page: 1 });
  };
  filters.append(action("重置", () => run({}), ""));
  el.append(
    filters,
    hint(
      users
        ? "默认显示现有账号，日期仅用于筛选本期新增。购买统计限当前可关联的未退款订单，登录记录从本版本启用后开始保存。"
        : (scope.kind === "paid"
            ? "按付款日期筛选，包含后续退款。"
            : "按发起结账日期筛选，历史订单缺少该日期时用创建时间。") +
            "仅展示必要信息，不显示邮箱、问题或报告正文。",
    ),
    table,
  );
  const fields = users
    ? [
        "账号编号",
        "最近登录方式",
        "注册时间 · UTC",
        "最近登录 · UTC",
        "购买 / 消费",
        "反馈",
      ]
    : [
        "订单编号",
        "入口",
        scope.kind === "paid" ? "付款时间 · UTC" : "结账时间 · UTC",
        "金额",
        "状态",
        "交付",
      ];
  const head = tag("div", "dataRow headings");
  fields.forEach((s) => head.append(tag("small", "", s)));
  table.append(head);
  if (!d.rows.length) table.append(hint("未找到匹配记录。"));
  for (const r of d.rows) {
    const row = tag("div", "dataRow");
    const cells = users
      ? [
          r.ref,
          ({ email: "邮箱验证码", google: "Google" } as Record<string, string>)[
            r.method
          ] || "未记录",
          time(r.created),
          time(r.stamp),
          r.buys + " 单 / " + money(r.spent),
          String(r.tickets) + " 条",
        ]
      : [
          r.ref,
          (areas as Record<string, string>)[r.entry] || r.entry,
          time(r.stamp),
          money(r.amount),
          [stagesZh[r.status] || r.status, r.withdrawal ? "撤回申请 " + time(r.withdrawal) : "", r.partial ? "部分退款待核对" : ""].filter(Boolean).join(" · "),
          r.delivery === "failed"
            ? "发送失败"
            : r.opened
              ? "已打开"
              : r.accepted
                ? "邮件已受理"
                : r.ready
                  ? "已生成"
                  : r.status === "refunded"
                    ? "已退款"
                    : r.paid
                      ? "待处理"
                      : "—",
        ];
    cells.forEach((s, i) => {
      const cell = tag("div");
      cell.append(tag("small", "mobileKey", fields[i]));
      if (users && i === 5 && r.tickets)
        cell.append(action(s + " →", () => tickets(r.ref), "goldLink"));
      else cell.append(tag("span", i === 0 ? "recordRef" : "", s));
      if (!users && i === 0)
        cell.append(tag("small", "", r.member ? "会员" : "游客"));
      if (!users && i === 1 && r.size)
        cell.append(tag("small", "", r.size + " 张牌"));
      row.append(cell);
    });
    table.append(row);
  }
  if (d.count > 20) {
    const pager = tag("div", "bar pager");
    if (d.page > 1)
      pager.append(
        action("上一页", () => run({ ...scope, page: d.page - 1 }), ""),
      );
    pager.append(tag("small", "", d.page + " / " + Math.ceil(d.count / 20)));
    if (d.page * 20 < d.count)
      pager.append(
        action("下一页", () => run({ ...scope, page: d.page + 1 }), ""),
      );
    table.append(pager);
  }
  return el;
}
